#!/usr/bin/env python3
"""
Step 2 & 3:
  --qa     Run automated WCAG 2.1 Contrast Gate + 100%-cut Playwright visual QA contact sheet
  --render Render Full HD 1080x1920 @ 30fps MP4 via seek2mp4 with direct AAC muxing
"""
import argparse
import http.server
import json
import os
import socketserver
import subprocess
import threading
import time
from PIL import Image, ImageDraw
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.dirname(ROOT)
BUILD = os.path.join(ROOT, "build")
OUT_DIR = os.path.join(REPO, "output")
os.makedirs(OUT_DIR, exist_ok=True)


def hex_lum(h: str) -> float:
    h = h.lstrip("#")
    rgb = []
    for i in (0, 2, 4):
        v = int(h[i:i + 2], 16) / 255.0
        rgb.append(v / 12.92 if v <= 0.03928 else ((v + 0.055) / 1.055) ** 2.4)
    return 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2]


def contrast_ratio(c1: str, c2: str) -> float:
    l1, l2 = hex_lum(c1), hex_lum(c2)
    return (max(l1, l2) + 0.05) / (min(l1, l2) + 0.05)


def run_wcag_gate():
    pairs = [
        ("Headline White on Cosmic Navy", "#F8FAFC", "#0B122B", 7.0),
        ("Gold Accent on Cosmic Navy", "#FFD166", "#0B122B", 7.0),
        ("Muted Slate on Cosmic Navy", "#CBD5E1", "#0B122B", 7.0),
        ("Soft Coral on Alert Plum", "#FF8FA3", "#240A1E", 7.0),
        ("Mint Accent on Morning Calm", "#34D399", "#072E2B", 7.0),
        ("White Text on Morning Calm", "#F8FAFC", "#072E2B", 7.0),
        ("Dark Text on Gold Slot Banner", "#0B122B", "#38BDF8", 7.0),
    ]
    print("[wcag] Running automated WCAG 2.1 Contrast Gate...")
    ok = True
    for name, fg, bg, min_r in pairs:
        r = contrast_ratio(fg, bg)
        status = "PASS AAA" if r >= 7.0 else ("PASS AA+" if r >= 4.5 else "FAIL")
        print(f"  [{status}] {name:34s} {fg} on {bg} -> {r:.2f}:1 (min {min_r:.1f}:1)")
        if r < min_r:
            ok = False
    assert ok, "WCAG 2.1 Contrast Gate FAILED!"


def run_qa():
    run_wcag_gate()
    tl_path = os.path.join(BUILD, "timeline_focus_9x16.json")
    with open(tl_path, encoding="utf-8") as f:
        tl = json.load(f)

    # Serve REPO root so ../node_modules/@fontsource/* and gsap resolve cleanly!
    class QuietHandler(http.server.SimpleHTTPRequestHandler):
        def __init__(self, *a, **kw):
            super().__init__(*a, directory=REPO, **kw)
        def log_message(self, *a): pass

    httpd = socketserver.TCPServer(("127.0.0.1", 0), QuietHandler)
    port = httpd.server_address[1]
    threading.Thread(target=httpd.serve_forever, daemon=True).start()

    imgs = []
    t0 = time.time()
    try:
        with sync_playwright() as p:
            browser = p.chromium.launch()
            page = browser.new_page(viewport={"width": 1080, "height": 1920})
            page.on("pageerror", lambda e: print("PAGEERROR:", e))
            page.goto(f"http://127.0.0.1:{port}/v9x16_focus/index.html", wait_until="networkidle")
            page.evaluate("window.ready")

            for i, cut in enumerate(tl["cuts"]):
                t_mid = round(cut["start"] + (cut["end"] - cut["start"]) * 0.55, 3)
                page.evaluate(f"window.seek({t_mid})")
                png = os.path.join(BUILD, f"qa_{i:02d}.png")
                page.screenshot(path=png)
                imgs.append((f"{cut['id']} · {cut['scene']}[{cut['sub']}] @ {t_mid:.1f}s", Image.open(png).convert("RGB")))
            browser.close()
    finally:
        httpd.shutdown()

    # 5x2 vertical contact sheet (100% of all 10 cuts!)
    cols, rows = 5, 2
    cw, ch, pad = 360, 640, 10
    grid = Image.new("RGB", (cols * cw + (cols + 1) * pad, rows * ch + (rows + 1) * pad), (8, 12, 26))
    draw = ImageDraw.Draw(grid)
    for i, (lbl, im) in enumerate(imgs):
        r, c = divmod(i, cols)
        x0, y0 = pad + c * (cw + pad), pad + r * (ch + pad)
        grid.paste(im.resize((cw, ch), Image.Resampling.LANCZOS), (x0, y0))
        draw.rectangle([x0 + 6, y0 + 6, x0 + 300, y0 + 28], fill=(8, 12, 26))
        draw.text((x0 + 12, y0 + 11), lbl, fill=(255, 209, 102))

    qa_path = os.path.join(BUILD, "qa_focus_all_10_cuts.jpg")
    grid.save(qa_path, quality=93)
    print(f"[qa] Rendered 100%-cut QA grid ({len(imgs)} cuts) in {time.time()-t0:.2f}s -> {qa_path}")


def run_render():
    tl_path = os.path.join(BUILD, "timeline_focus_9x16.json")
    audio_m4a = os.path.join(BUILD, "audio_focus_9x16.m4a")
    out_mp4 = os.path.join(OUT_DIR, "mat_tap_trung_noi_dung_ngan_30s.mp4")

    with open(tl_path, encoding="utf-8") as f:
        tl = json.load(f)
    dur = tl["duration"]

    seek2mp4_bin = os.path.join(REPO, "node_modules", ".bin", "seek2mp4")
    cmd = [
        seek2mp4_bin, "render",
        os.path.join(ROOT, "index.html"),
        "-o", out_mp4,
        "--width", "1080",
        "--height", "1920",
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
    print(f"[render] DONE! {dur:.2f}s ({frames} frames) in {dt:.1f}s ({frames/dt:.1f} eff. fps) -> {out_mp4}")


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--qa", action="store_true")
    ap.add_argument("--render", action="store_true")
    args = ap.parse_args()
    if args.qa:
        run_qa()
    if args.render:
        run_render()
