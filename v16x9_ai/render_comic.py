#!/usr/bin/env python3
"""Render the 4 comic character explainer panels + 2x2 contact sheet."""
import os
import time
from PIL import Image
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.abspath(__file__))
BUILD = os.path.join(ROOT, "build")
os.makedirs(BUILD, exist_ok=True)

PANELS = ["p1", "p2", "p3", "p4"]

def main():
    t0 = time.time()
    html_url = f"file://{os.path.join(ROOT, 'comic_demo.html')}"
    imgs = []

    with sync_playwright() as p:
        browser = p.chromium.launch()
        page = browser.new_page(viewport={"width": 1920, "height": 1080})
        page.on("pageerror", lambda err: print("PAGEERROR:", err))
        page.goto(html_url, wait_until="load")

        for pid in PANELS:
            page.evaluate(f"window.renderPanel('{pid}')")
            out_png = os.path.join(BUILD, f"comic_{pid}_1920x1080.png")
            page.screenshot(path=out_png)
            imgs.append(Image.open(out_png).convert("RGB"))
            print(f"[comic] Rendered {out_png}")

        browser.close()

    cw, ch, pad = 1180, 664, 16
    grid = Image.new("RGB", (cw * 2 + pad * 3, ch * 2 + pad * 3), (18, 18, 22))
    for i, im in enumerate(imgs):
        r, c = divmod(i, 2)
        grid.paste(im.resize((cw, ch), Image.Resampling.LANCZOS), (pad + c * (cw + pad), pad + r * (ch + pad)))

    grid_path = os.path.join(BUILD, "comic_4_panels_grid.jpg")
    grid.save(grid_path, quality=93)
    print(f"[comic] Saved 2x2 grid in {time.time() - t0:.2f}s -> {grid_path}")

if __name__ == "__main__":
    main()
