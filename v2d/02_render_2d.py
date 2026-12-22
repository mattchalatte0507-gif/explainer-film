#!/usr/bin/env python3
"""
Full HD 1080x1920 @ 30fps Pure-Code 2D Renderer (Playwright + Canvas2D + FFmpeg).

Modes:
  python3 v2d/02_render_2d.py --preview
      Renders 12 representative cuts into v2d/build/preview_2d_grid.jpg (2160x2880)
      plus 3 native 1080x1920 PNG hero stills for visual QA.

  python3 v2d/02_render_2d.py --workers 4
      Renders all 864 Full HD frames in parallel across 4 headless Chrome workers,
      concatenates, and muxes v2d/build/audio_2d.wav into output/mixue_2d_fhd_30s.mp4.
"""

import argparse
import base64
import functools
import http.server
import io
import json
import os
import socketserver
import subprocess
import sys
import threading
import time
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

REPO_ROOT = Path("/home/antigravity/mattchalatte0507-gif/explainer-film")
V2D_DIR = REPO_ROOT / "v2d"
BUILD_DIR = V2D_DIR / "build"
OUT_DIR = REPO_ROOT / "output"
TIMELINE_PATH = BUILD_DIR / "timeline_2d.json"
AUDIO_PATH = BUILD_DIR / "audio_2d.wav"
OUT_MP4 = OUT_DIR / "mixue_2d_fhd_30s.mp4"
CHROME_PATH = "/usr/bin/google-chrome"


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, format, *args):
        pass

    def do_GET(self):
        if self.path == "/favicon.ico":
            self.send_response(204)
            self.end_headers()
            return
        super().do_GET()


class ReusableTCPServer(socketserver.ThreadingTCPServer):
    allow_reuse_address = True
    daemon_threads = True


def start_static_server(root: Path):
    handler = functools.partial(QuietHandler, directory=str(root))
    srv = ReusableTCPServer(("127.0.0.1", 0), handler)
    port = srv.server_address[1]
    t = threading.Thread(target=srv.serve_forever, daemon=True)
    t.start()
    return srv, port


def open_stage(pw, port: int, theme: str = "dark"):
    browser = pw.chromium.launch(
        executable_path=CHROME_PATH,
        headless=True,
        args=[
            "--no-sandbox",
            "--disable-dev-shm-usage",
            "--disable-gpu",
            "--font-render-hinting=none",
        ],
    )
    context = browser.new_context(
        viewport={"width": 1080, "height": 1920},
        device_scale_factor=1,
    )
    page = context.new_page()
    errors = []
    page.on("pageerror", lambda exc: errors.append(f"PAGEERROR: {exc}"))
    page.on(
        "console",
        lambda msg: errors.append(f"CONSOLE_{msg.type.upper()}: {msg.text}")
        if msg.type == "error"
        else None,
    )
    url = f"http://127.0.0.1:{port}/v2d/index.html"
    if theme != "dark":
        url += f"?theme={theme}"
    page.goto(url, wait_until="networkidle")
    page.wait_for_function("() => window.__READY__ === true", timeout=20000)
    return browser, context, page, errors


def run_preview(tl: dict, port: int, theme: str = "dark"):
    from playwright.sync_api import sync_playwright

    cuts = tl["cuts"]
    fps = tl["fps"]
    total_frames = tl["total_frames"]
    suffix = "" if theme == "dark" else f"_{theme}"

    # Pick 12 representative cuts across the entire 22-cut film
    pick_indices = [0, 1, 2, 3, 4, 5, 6, 9, 12, 14, 18, 21]
    pick_indices = [i for i in pick_indices if i < len(cuts)]

    tiles = []
    hero_stills = {
        0: BUILD_DIR / f"fhd_2d{suffix}_00_cone.png",
        2: BUILD_DIR / f"fhd_2d{suffix}_01_storefront.png",
        6: BUILD_DIR / f"fhd_2d{suffix}_02_splitflap.png",
        18: BUILD_DIR / f"fhd_2d{suffix}_03_cloche.png",
    }

    t0 = time.time()
    with sync_playwright() as pw:
        browser, context, page, errors = open_stage(pw, port, theme)
        for ci in pick_indices:
            c = cuts[ci]
            # Sample at 65% into the cut so animations & captions are clearly visible
            sample_t = c["start"] + (c["end"] - c["start"]) * 0.65
            f_idx = min(total_frames - 1, max(0, int(round(sample_t * fps))))
            b64 = page.evaluate(
                """(f) => {
                    window.__renderFrame(f);
                    return document.getElementById('c').toDataURL('image/png').split(',')[1];
                }""",
                f_idx,
            )
            raw = base64.b64decode(b64)
            img = Image.open(io.BytesIO(raw)).convert("RGB")
            if ci in hero_stills:
                img.save(hero_stills[ci], format="PNG", optimize=True)
            tiles.append((ci + 1, c["scene"], f_idx, sample_t, img))

        browser.close()

    if errors:
        print("JS ERRORS DETECTED:", file=sys.stderr)
        for e in errors:
            print("  ", e, file=sys.stderr)
        sys.exit(1)

    # Assemble 4x3 high-res contact sheet (each tile 540x960 -> 2160x2880)
    cols, rows = 4, 3
    tw, th = 540, 960
    pad = 12
    sheet_bg = (35, 24, 21) if theme == "bright" else (14, 10, 8)
    sheet = Image.new("RGB", (cols * tw + (cols + 1) * pad, rows * th + (rows + 1) * pad), sheet_bg)
    draw = ImageDraw.Draw(sheet)
    try:
        font = ImageFont.truetype(str(REPO_ROOT / "assets/fonts/BeVietnamPro-Bold.ttf"), 22)
    except Exception:
        font = ImageFont.load_default()

    for idx, (cid, scene, f_idx, st, img) in enumerate(tiles[: cols * rows]):
        r, col = divmod(idx, cols)
        x = pad + col * (tw + pad)
        y = pad + r * (th + pad)
        thumb = img.resize((tw, th), Image.Resampling.LANCZOS)
        sheet.paste(thumb, (x, y))
        label = f"#{cid:02d} {scene} ({st:.1f}s)"
        bbox = draw.textbbox((0, 0), label, font=font)
        lw, lh = bbox[2] - bbox[0], bbox[3] - bbox[1]
        draw.rounded_rectangle(
            [x + 12, y + 12, x + 28 + lw, y + 24 + lh],
            radius=6,
            fill=(35, 24, 21),
            outline=(249, 191, 44),
            width=2,
        )
        draw.text((x + 20, y + 16), label, fill=(255, 243, 184), font=font)

    grid_path = BUILD_DIR / f"preview_2d{suffix}_grid.jpg"
    sheet.save(grid_path, format="JPEG", quality=92, optimize=True)
    print(f"[preview] Rendered {len(tiles)} cuts ({theme}) in {time.time() - t0:.2f}s -> {grid_path}")
    for p in hero_stills.values():
        print(f"[preview] Full HD still -> {p} ({p.stat().st_size / 1024:.0f} KB)")


def render_worker(args):
    worker_id, start_f, end_f, fps, port, chunk_path, theme = args
    from playwright.sync_api import sync_playwright

    t0 = time.time()
    ff_cmd = [
        "ffmpeg",
        "-y",
        "-loglevel",
        "error",
        "-f",
        "image2pipe",
        "-vcodec",
        "mjpeg",
        "-r",
        str(fps),
        "-i",
        "-",
        "-c:v",
        "libx264",
        "-preset",
        "medium",
        "-crf",
        "17",
        "-pix_fmt",
        "yuv420p",
        str(chunk_path),
    ]
    proc = subprocess.Popen(ff_cmd, stdin=subprocess.PIPE)

    with sync_playwright() as pw:
        browser, context, page, errors = open_stage(pw, port, theme)
        for f_idx in range(start_f, end_f):
            b64 = page.evaluate(
                """(f) => {
                    window.__renderFrame(f);
                    return document.getElementById('c').toDataURL('image/jpeg', 0.95).split(',')[1];
                }""",
                f_idx,
            )
            proc.stdin.write(base64.b64decode(b64))
            if (f_idx - start_f + 1) % 60 == 0 or f_idx == end_f - 1:
                done = f_idx - start_f + 1
                tot = end_f - start_f
                el = time.time() - t0
                print(
                    f"[worker {worker_id}] {done}/{tot} frames ({done/el:.1f} fps)",
                    flush=True,
                )
        browser.close()

    proc.stdin.close()
    rc = proc.wait()
    if errors:
        raise RuntimeError(f"Worker {worker_id} JS errors: {errors}")
    if rc != 0:
        raise RuntimeError(f"Worker {worker_id} ffmpeg exited {rc}")
    return str(chunk_path)


def run_full_render(tl: dict, port: int, workers: int, theme: str = "dark"):
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    fps = tl["fps"]
    total_frames = tl["total_frames"]
    suffix = "" if theme == "dark" else f"_{theme}"
    out_names = {
        "dark": "mixue_2d_fhd_30s.mp4",
        "bright": "mixue_2d_brand_30s.mp4",
        "mixue": "mixue_2d_original_30s.mp4",
    }
    out_mp4 = OUT_DIR / out_names.get(theme, f"mixue_2d_{theme}_30s.mp4")
    audio_path = BUILD_DIR / ("audio_2d_bright.wav" if theme in ("bright", "mixue") and (BUILD_DIR / "audio_2d_bright.wav").exists() else "audio_2d.wav")

    # Partition contiguous frame ranges across workers
    workers = max(1, min(workers, total_frames))
    chunk_size = (total_frames + workers - 1) // workers
    jobs = []
    chunk_paths = []
    for wi in range(workers):
        s = wi * chunk_size
        e = min(total_frames, s + chunk_size)
        if s >= e:
            break
        cp = BUILD_DIR / f"chunk_2d{suffix}_{wi:02d}.mp4"
        chunk_paths.append(cp)
        jobs.append((wi, s, e, fps, port, cp, theme))

    t0 = time.time()
    print(f"[render] Starting {total_frames} Full HD frames ({tl['width']}x{tl['height']} @ {fps}fps, theme={theme}) on {len(jobs)} workers...")
    with ProcessPoolExecutor(max_workers=len(jobs)) as ex:
        list(ex.map(render_worker, jobs))

    # Concatenate chunks & mux stereo 48kHz audio
    concat_file = BUILD_DIR / f"chunks_2d{suffix}.txt"
    concat_file.write_text("\n".join(f"file '{p.resolve()}'" for p in chunk_paths) + "\n")

    mux_cmd = [
        "ffmpeg",
        "-y",
        "-loglevel",
        "error",
        "-f",
        "concat",
        "-safe",
        "0",
        "-i",
        str(concat_file),
        "-i",
        str(audio_path),
        "-c:v",
        "copy",
        "-c:a",
        "aac",
        "-b:a",
        "192k",
        "-ar",
        "48000",
        "-movflags",
        "+faststart",
        "-shortest",
        str(out_mp4),
    ]
    subprocess.run(mux_cmd, check=True)
    elapsed = time.time() - t0
    size_mb = out_mp4.stat().st_size / (1024 * 1024)
    print(f"[render] DONE in {elapsed:.1f}s ({total_frames / elapsed:.1f} eff. fps) -> {out_mp4} ({size_mb:.2f} MB)")

    # Print ffprobe summary
    probe = subprocess.run(
        [
            "ffprobe",
            "-v",
            "error",
            "-show_entries",
            "format=duration,size:stream=codec_type,codec_name,width,height,r_frame_rate,sample_rate,channels",
            "-of",
            "default=noprint_wrappers=1",
            str(out_mp4),
        ],
        capture_output=True,
        text=True,
        check=True,
    )
    print(probe.stdout.strip())


def run_seek2mp4_render(tl: dict, port: int, workers: int, theme: str = "dark", subframes: int = 1):
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    seek_bin = REPO_ROOT / "node_modules/.bin/seek2mp4"
    if not seek_bin.exists():
        raise FileNotFoundError(f"seek2mp4 not found at {seek_bin}.")

    out_names = {
        "dark": "mixue_2d_fhd_30s.mp4",
        "bright": "mixue_2d_brand_30s.mp4",
        "mixue": "mixue_2d_original_30s.mp4",
    }
    out_mp4 = OUT_DIR / out_names.get(theme, f"mixue_2d_{theme}_30s.mp4")
    audio_wav = BUILD_DIR / ("audio_2d_bright.wav" if theme in ("bright", "mixue") and (BUILD_DIR / "audio_2d_bright.wav").exists() else "audio_2d.wav")
    m4a_path = audio_wav.with_suffix(".m4a")
    subprocess.run(
        ["ffmpeg", "-y", "-loglevel", "error", "-i", str(audio_wav), "-c:a", "aac", "-b:a", "192k", "-ar", "48000", str(m4a_path)],
        check=True,
    )

    url = f"http://127.0.0.1:{port}/v2d/index.html"
    if theme != "dark":
        url += f"?theme={theme}"
    cmd = [
        str(seek_bin),
        "render",
        url,
        "-o",
        str(out_mp4),
        "--width",
        str(tl["width"]),
        "--height",
        str(tl["height"]),
        "--fps",
        str(tl["fps"]),
        "--duration",
        str(tl["duration"]),
        "--audio",
        str(m4a_path),
        "--workers",
        str(workers),
        "--segment-seconds",
        "auto",
    ]
    if subframes > 1:
        cmd.extend(["--subframes", str(subframes)])

    t0 = time.time()
    print(f"[seek2mp4] Rendering {tl['total_frames']} Full HD frames ({tl['width']}x{tl['height']} @ {tl['fps']}fps, theme={theme}, workers={workers})...")
    subprocess.run(cmd, check=True)
    elapsed = time.time() - t0
    size_mb = out_mp4.stat().st_size / (1024 * 1024)
    print(f"[seek2mp4] DONE in {elapsed:.1f}s ({tl['total_frames'] / elapsed:.1f} eff. fps) -> {out_mp4} ({size_mb:.2f} MB)")


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--preview", action="store_true", help="Render 12-cut preview contact sheet & Full HD stills")
    parser.add_argument("--workers", type=int, default=4, help="Parallel worker count for full render")
    parser.add_argument("--theme", type=str, default="dark", choices=["dark", "bright", "mixue"], help="Visual color theme")
    parser.add_argument("--backend", type=str, default="auto", choices=["auto", "seek2mp4", "playwright"])
    parser.add_argument("--subframes", type=int, default=1, help="Real motion blur subframes for seek2mp4")
    args = parser.parse_args()

    tl = json.loads(TIMELINE_PATH.read_text())
    srv, port = start_static_server(REPO_ROOT)
    try:
        if args.preview:
            run_preview(tl, port, args.theme)
        else:
            use_seek = args.backend == "seek2mp4" or (args.backend == "auto" and (REPO_ROOT / "node_modules/.bin/seek2mp4").exists())
            if use_seek:
                run_seek2mp4_render(tl, port, args.workers, args.theme, args.subframes)
            else:
                run_full_render(tl, port, args.workers, args.theme)
    finally:
        srv.shutdown()


if __name__ == "__main__":
    main()
