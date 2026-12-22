#!/usr/bin/env python3
"""
Step 2 & 3:
  --qa     Render a 100%-scene visual QA contact sheet covering every unique scene/chapter
  --render Render Full HD 1920x1080 @ 30fps MP4 via seek2mp4 with direct AAC audio muxing
"""
import argparse
import json
import os
import subprocess
import time
from PIL import Image, ImageDraw
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.dirname(ROOT)
BUILD = os.path.join(ROOT, "build")
OUT_DIR = os.path.join(REPO, "output")
os.makedirs(OUT_DIR, exist_ok=True)


def run_qa():
    tl_path = os.path.join(BUILD, "timeline_ai_16x9.json")
    with open(tl_path, encoding="utf-8") as f:
        tl = json.load(f)

    # Pick representative midpoint for EVERY unique (scene, highlight sub) + every chapter card
    seen = set()
    picks = []
    for c in tl["cuts"]:
        key = (c["scene"], c["sub"] if c["scene"] == "chapter_card" else 0)
        # Prefer exciting highlight sub-beats (cameo bubbles / full reveals)
        if c["scene"] in ("feed_core", "bigtech_race", "apollo_scale", "split_question", "nuclear_wakeup", "tsunami_boat", "rail_vs_gpu", "agents_future", "orbit_finale"):
            # We'll overwrite with the best sub-beat if seen
            picks_map = {p[0]: i for i, p in enumerate(picks)}
            t_mid = round((c["start"] + c["end"]) * 0.5, 2)
            label = f"{c['id']} · Ch{c['chapter']} · {c['scene']}[{c['sub']}] @ {t_mid}s"
            if key in picks_map:
                # Prefer sub 1 for feed_core/bigtech/apollo/split, sub 3 for nuclear/tsunami/agents/orbit
                if (c["scene"] in ("feed_core", "bigtech_race", "apollo_scale", "split_question") and c["sub"] == 1) or \
                   (c["scene"] in ("nuclear_wakeup", "tsunami_boat", "agents_future", "orbit_finale") and c["sub"] == 3) or \
                   (c["scene"] == "rail_vs_gpu" and c["sub"] == 2):
                    picks[picks_map[key]] = (key, t_mid, label)
            else:
                picks.append((key, t_mid, label))
        else:
            if key not in seen:
                seen.add(key)
                t_mid = round((c["start"] + c["end"]) * 0.5, 2)
                label = f"{c['id']} · Ch{c['chapter']} · {c['scene']}[{c['sub']}] @ {t_mid}s"
                picks.append((key, t_mid, label))

    print(f"[qa] Inspecting {len(picks)} representative scenes across {tl['duration']}s...")
    t0 = time.time()

    # Serve locally via python http.server on ephemeral port so fetch('build/timeline_ai_16x9.json') works cleanly
    import http.server, socketserver, threading
    class QuietHandler(http.server.SimpleHTTPRequestHandler):
        def __init__(self, *a, **kw):
            super().__init__(*a, directory=ROOT, **kw)
        def log_message(self, *a): pass

    httpd = socketserver.TCPServer(("127.0.0.1", 0), QuietHandler)
    port = httpd.server_address[1]
    th = threading.Thread(target=httpd.serve_forever, daemon=True)
    th.start()

    imgs = []
    try:
        with sync_playwright() as p:
            browser = p.chromium.launch()
            page = browser.new_page(viewport={"width": 1920, "height": 1080})
            page.on("pageerror", lambda e: print("PAGEERROR:", e))
            page.goto(f"http://127.0.0.1:{port}/index_film.html", wait_until="load")
            page.evaluate("window.ready")

            for idx, (_, t_mid, label) in enumerate(picks):
                page.evaluate(f"window.seek({t_mid})")
                png = os.path.join(BUILD, f"qa_{idx:02d}.png")
                page.screenshot(path=png)
                imgs.append((label, Image.open(png).convert("RGB")))
            browser.close()
    finally:
        httpd.shutdown()

    cols = 3
    rows = (len(imgs) + cols - 1) // cols
    cw, ch, pad = 640, 360, 10
    grid = Image.new("RGB", (cols * cw + (cols + 1) * pad, rows * ch + (rows + 1) * pad), (10, 12, 24))
    draw = ImageDraw.Draw(grid)
    for i, (label, im) in enumerate(imgs):
        r, c = divmod(i, cols)
        x0, y0 = pad + c * (cw + pad), pad + r * (ch + pad)
        grid.paste(im.resize((cw, ch), Image.Resampling.LANCZOS), (x0, y0))
        draw.rectangle([x0 + 6, y0 + 6, x0 + 360, y0 + 28], fill=(10, 14, 30))
        draw.text((x0 + 12, y0 + 11), label, fill=(255, 224, 125))

    qa_path = os.path.join(BUILD, "qa_film_all_scenes.jpg")
    grid.save(qa_path, quality=92)
    print(f"[qa] Saved {len(imgs)}-scene QA grid in {time.time()-t0:.2f}s -> {qa_path}")


def run_render():
    tl_path = os.path.join(BUILD, "timeline_ai_16x9.json")
    audio_m4a = os.path.join(BUILD, "audio_ai_16x9.m4a")
    out_mp4 = os.path.join(OUT_DIR, "bong_bong_ai_1000ty_16x9.mp4")

    with open(tl_path, encoding="utf-8") as f:
        tl = json.load(f)
    dur = tl["duration"]

    seek2mp4_bin = os.path.join(REPO, "node_modules", ".bin", "seek2mp4")
    cmd = [
        seek2mp4_bin,
        "render",
        os.path.join(ROOT, "index_film.html"),
        "-o", out_mp4,
        "--width", "1920",
        "--height", "1080",
        "--fps", "30",
        "--duration", f"{dur:.3f}",
        "--workers", "4",
        "--segment-seconds", "auto",
        "--crf", "18",
        "--audio", audio_m4a,
    ]
    print("[render] Running:", " ".join(cmd))
    t0 = time.time()
    subprocess.run(cmd, cwd=REPO, check=True)
    dt = time.time() - t0
    frames = int(dur * 30)
    print(f"[render] DONE! {dur:.2f}s ({frames} frames) rendered in {dt:.1f}s ({frames/dt:.1f} eff. fps) -> {out_mp4}")


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--qa", action="store_true")
    ap.add_argument("--render", action="store_true")
    args = ap.parse_args()
    if args.qa:
        run_qa()
    if args.render:
        run_render()
