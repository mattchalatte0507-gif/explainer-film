#!/usr/bin/env python3
"""Deterministic 30fps Three.js multi-worker frame renderer + FFmpeg MP4 masterer."""
import argparse
import concurrent.futures
import functools
import http.server
import json
import socketserver
import subprocess
import sys
import threading
import time
from pathlib import Path
from PIL import Image
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
BUILD = ROOT / "build"
OUT = ROOT / "output"
OUT.mkdir(parents=True, exist_ok=True)


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, format, *args):
        pass


def start_server():
    handler = functools.partial(QuietHandler, directory=str(ROOT))
    httpd = socketserver.ThreadingTCPServer(("127.0.0.1", 0), handler)
    port = httpd.server_address[1]
    t = threading.Thread(target=httpd.serve_forever, daemon=True)
    t.start()
    return httpd, port


def render_chunk(worker_id: int, start_f: int, end_f: int, url: str, w: int, h: int, fps: int, part_path: Path):
    """Render frames [start_f, end_f) into an intermediate H.264 chunk via JPEG pipe."""
    cmd = [
        "ffmpeg",
        "-y",
        "-loglevel", "error",
        "-f", "image2pipe",
        "-vcodec", "mjpeg",
        "-r", str(fps),
        "-i", "-",
        "-c:v", "libx264",
        "-preset", "fast",
        "-crf", "16",
        "-pix_fmt", "yuv420p",
        str(part_path),
    ]
    proc = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    t0 = time.time()
    count = end_f - start_f

    with sync_playwright() as p:
        browser = p.chromium.launch(
            headless=True,
            executable_path="/usr/bin/google-chrome",
            args=[
                "--use-gl=angle",
                "--use-angle=swiftshader",
                "--enable-webgl",
                "--ignore-gpu-blocklist",
                "--no-sandbox",
            ],
        )
        page = browser.new_page(viewport={"width": w, "height": h}, device_scale_factor=1)
        page.goto(url, wait_until="networkidle")
        page.wait_for_function("window.__READY__ === true", timeout=45000)

        for idx, f_idx in enumerate(range(start_f, end_f)):
            page.evaluate(f"window.__renderFrame({f_idx})")
            raw_jpg = page.screenshot(type="jpeg", quality=95)
            proc.stdin.write(raw_jpg)
            if (idx + 1) % 50 == 0 or idx == count - 1:
                el = time.time() - t0
                rate = (idx + 1) / max(0.01, el)
                print(f"[W{worker_id}] {idx + 1}/{count} frames ({rate:.2f} fps)", flush=True)

        browser.close()

    proc.stdin.close()
    rc = proc.wait()
    if rc != 0:
        raise RuntimeError(f"Worker {worker_id} ffmpeg exited with {rc}")
    return str(part_path)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--preview", action="store_true", help="Render 8 shot keyframes + contact sheet only")
    ap.add_argument("--workers", type=int, default=4, help="Parallel headless browser workers")
    args = ap.parse_args()

    tl = json.loads((BUILD / "timeline.json").read_text(encoding="utf-8"))
    fps = tl["fps"]
    total_frames = tl["total_frames"]
    w, h = tl["width"], tl["height"]

    httpd, port = start_server()
    url = f"http://127.0.0.1:{port}/scene/index.html"

    try:
        if args.preview:
            with sync_playwright() as p:
                browser = p.chromium.launch(
                    headless=True,
                    executable_path="/usr/bin/google-chrome",
                    args=[
                        "--use-gl=angle",
                        "--use-angle=swiftshader",
                        "--enable-webgl",
                        "--ignore-gpu-blocklist",
                        "--no-sandbox",
                    ],
                )
                page = browser.new_page(viewport={"width": w, "height": h}, device_scale_factor=1)
                page.goto(url, wait_until="networkidle")
                page.wait_for_function("window.__READY__ === true", timeout=30000)

                preview_dir = BUILD / "preview"
                preview_dir.mkdir(parents=True, exist_ok=True)
                thumbs = []
                for sh in tl["shots"]:
                    mid_t = sh["start"] + (sh["end"] - sh["start"]) * 0.58
                    if sh["key"] == "outro":
                        mid_t = sh["start"] + (sh["end"] - sh["start"]) * 0.72
                    f_idx = min(total_frames - 1, max(0, int(round(mid_t * fps))))
                    page.evaluate(f"window.__renderFrame({f_idx})")
                    png_path = preview_dir / f"shot_{sh['id']:02d}_{sh['key']}.png"
                    page.screenshot(path=str(png_path), type="png")
                    thumbs.append(Image.open(png_path))
                    print(f"Preview shot {sh['id']:02d} ({sh['key']}) @ frame {f_idx} ({mid_t:.2f}s)")

                tw, th = 360, 640
                grid = Image.new("RGB", (tw * 4, th * 2), (12, 9, 7))
                for i, im in enumerate(thumbs):
                    r, c = divmod(i, 4)
                    grid.paste(im.resize((tw, th), Image.LANCZOS), (c * tw, r * th))
                grid_path = BUILD / "preview_grid.jpg"
                grid.save(grid_path, quality=92)
                print(f"Saved preview contact sheet -> {grid_path}")
                browser.close()
        else:
            t0 = time.time()
            n_workers = max(1, min(args.workers, 4))
            parts_dir = BUILD / "parts"
            parts_dir.mkdir(parents=True, exist_ok=True)
            chunk = (total_frames + n_workers - 1) // n_workers

            jobs = []
            for wid in range(n_workers):
                sf = wid * chunk
                ef = min(total_frames, sf + chunk)
                if sf < ef:
                    jobs.append((wid, sf, ef, parts_dir / f"part_{wid:02d}.mp4"))

            print(f"Rendering {total_frames} frames across {len(jobs)} parallel Chrome workers...", flush=True)
            with concurrent.futures.ProcessPoolExecutor(max_workers=len(jobs)) as ex:
                futs = [
                    ex.submit(render_chunk, wid, sf, ef, url, w, h, fps, ppath)
                    for wid, sf, ef, ppath in jobs
                ]
                part_paths = [f.result() for f in futs]

            # Concat video chunks and mux with mastered 48kHz stereo audio
            concat_txt = parts_dir / "concat.txt"
            concat_txt.write_text("\n".join(f"file '{p}'" for p in part_paths) + "\n", encoding="utf-8")

            mp4_path = OUT / "mixue_explainer_30s.mp4"
            audio_path = BUILD / "master_audio.wav"
            subprocess.run(
                [
                    "ffmpeg",
                    "-y",
                    "-loglevel", "error",
                    "-f", "concat",
                    "-safe", "0",
                    "-i", str(concat_txt),
                    "-i", str(audio_path),
                    "-c:v", "libx264",
                    "-preset", "medium",
                    "-crf", "18",
                    "-pix_fmt", "yuv420p",
                    "-c:a", "aac",
                    "-b:a", "192k",
                    "-shortest",
                    "-movflags", "+faststart",
                    str(mp4_path),
                ],
                check=True,
            )
            el = time.time() - t0
            print(f"DONE in {el:.1f}s -> {mp4_path} ({mp4_path.stat().st_size / 1e6:.2f} MB)")
    finally:
        httpd.shutdown()


if __name__ == "__main__":
    main()
