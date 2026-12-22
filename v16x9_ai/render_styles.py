#!/usr/bin/env python3
"""Render all 4 distinct 16:9 visual art directions + a 2x2 comparison grid."""
import os
import time
from PIL import Image, ImageDraw
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.abspath(__file__))
BUILD = os.path.join(ROOT, "build")
os.makedirs(BUILD, exist_ok=True)

STYLES = [
    ("s1_papercut", "1. Editorial Paper-Cut & Risograph (Vox x New Yorker)"),
    ("s2_isometric", "2. Isometric Diorama 2.5D (Monument Valley / SimCity)"),
    ("s3_tactical", "3. Tactical Map & Documentary (Johnny Harris)"),
    ("s4_vintage", "4. Vintage 1960s NASA / Atomic Age Poster"),
]

def main():
    t0 = time.time()
    html_url = f"file://{os.path.join(ROOT, 'styles_demo.html')}"
    imgs = []

    with sync_playwright() as p:
        browser = p.chromium.launch()
        page = browser.new_page(viewport={"width": 1920, "height": 1080})
        page.on("pageerror", lambda err: print("PAGEERROR:", err))
        page.goto(html_url, wait_until="load")

        for sid, label in STYLES:
            page.evaluate(f"window.renderStyle('{sid}')")
            out_png = os.path.join(BUILD, f"style_{sid}_1920x1080.png")
            page.screenshot(path=out_png)
            imgs.append((sid, label, Image.open(out_png).convert("RGB")))
            print(f"[styles] Rendered {out_png}")

        browser.close()

    # Compose crisp 2x2 comparison grid (2400x1360)
    cw, ch = 1180, 664
    pad = 16
    grid = Image.new("RGB", (cw * 2 + pad * 3, ch * 2 + pad * 3), (12, 14, 20))
    for i, (sid, label, im) in enumerate(imgs):
        r, c = divmod(i, 2)
        thumb = im.resize((cw, ch), Image.Resampling.LANCZOS)
        grid.paste(thumb, (pad + c * (cw + pad), pad + r * (ch + pad)))

    grid_path = os.path.join(BUILD, "styles_4_comparison_grid.jpg")
    grid.save(grid_path, quality=93)
    print(f"[styles] Saved 2x2 grid in {time.time() - t0:.2f}s -> {grid_path}")

if __name__ == "__main__":
    main()
