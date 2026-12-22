#!/usr/bin/env python3
"""
Render all 12 widescreen 16:9 (1920x1080) Hero Keyframes for
"Bong bóng AI 1.000 tỷ USD?" into a high-res 3x4 storyboard sheet
plus 4 native Full HD 1920x1080 PNG hero stills for director review.
"""
import base64
import functools
import http.server
import io
import socketserver
import sys
import threading
import time
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
from playwright.sync_api import sync_playwright

REPO_ROOT = Path("/home/antigravity/mattchalatte0507-gif/explainer-film")
BUILD_DIR = REPO_ROOT / "v16x9_ai" / "build"
BUILD_DIR.mkdir(parents=True, exist_ok=True)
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


def main():
    handler = functools.partial(QuietHandler, directory=str(REPO_ROOT))
    srv = ReusableTCPServer(("127.0.0.1", 0), handler)
    port = srv.server_address[1]
    threading.Thread(target=srv.serve_forever, daemon=True).start()

    t0 = time.time()
    tiles = []
    hero_picks = {
        "c01_monolith": BUILD_DIR / "c01_monolith_1920x1080.png",
        "c05_nuclear": BUILD_DIR / "c05_nuclear_1920x1080.png",
        "c06_tsunami": BUILD_DIR / "c06_tsunami_1920x1080.png",
        "c09_orbit_cta": BUILD_DIR / "c09_orbit_cta_1920x1080.png",
    }

    try:
        with sync_playwright() as pw:
            browser = pw.chromium.launch(
                executable_path=CHROME_PATH,
                headless=True,
                args=["--no-sandbox", "--disable-dev-shm-usage", "--disable-gpu", "--font-render-hinting=none"],
            )
            page = browser.new_page(viewport={"width": 1920, "height": 1080}, device_scale_factor=1)
            errors = []
            page.on("pageerror", lambda exc: errors.append(f"PAGEERROR: {exc}"))
            page.on("console", lambda msg: errors.append(f"CONSOLE_ERROR: {msg.text}") if msg.type == "error" else None)

            page.goto(f"http://127.0.0.1:{port}/v16x9_ai/index.html", wait_until="networkidle")
            page.wait_for_function("() => window.__READY__ === true", timeout=20000)
            kfs = page.evaluate("() => window.__KEYFRAMES__")

            for idx, kf in enumerate(kfs):
                b64 = page.evaluate(
                    """(id) => {
                        window.__renderKeyframe(id, 0.85);
                        return document.getElementById('c').toDataURL('image/png').split(',')[1];
                    }""",
                    kf["id"],
                )
                img = Image.open(io.BytesIO(base64.b64decode(b64))).convert("RGB")
                if kf["id"] in hero_picks:
                    img.save(hero_picks[kf["id"]], format="PNG", optimize=True)
                tiles.append((idx + 1, kf["ch"], kf["title"], img))
            browser.close()
    finally:
        srv.shutdown()

    if errors:
        print("JS ERRORS:", errors, file=sys.stderr)
        sys.exit(1)

    # Assemble crisp 3x3 16:9 contact sheet (each tile 800x450 -> 2448x1406)
    cols, rows = 3, 3
    tw, th, pad = 800, 450, 14
    sheet = Image.new("RGB", (cols * tw + (cols + 1) * pad, rows * th + (rows + 1) * pad), (8, 12, 28))
    draw = ImageDraw.Draw(sheet)
    try:
        font = ImageFont.truetype(str(REPO_ROOT / "assets/fonts/BeVietnamPro-Bold.ttf"), 20)
    except Exception:
        font = ImageFont.load_default()

    for idx, (num, ch, title, img) in enumerate(tiles[: cols * rows]):
        r, col = divmod(idx, cols)
        x = pad + col * (tw + pad)
        y = pad + r * (th + pad)
        sheet.paste(img.resize((tw, th), Image.Resampling.LANCZOS), (x, y))
        label = f"KF{num:02d} [{ch}] {title}"
        bbox = draw.textbbox((0, 0), label, font=font)
        lw, lh = bbox[2] - bbox[0], bbox[3] - bbox[1]
        draw.rounded_rectangle([x + 10, y + 10, x + 28 + lw, y + 22 + lh], radius=6, fill=(13, 27, 62), outline=(255, 183, 3), width=2)
        draw.text((x + 19, y + 14), label, fill=(255, 224, 125), font=font)

    grid_path = BUILD_DIR / "keyframes_16x9_grid.jpg"
    sheet.save(grid_path, format="JPEG", quality=93, optimize=True)
    print(f"[keyframes] Rendered {len(tiles)} 16:9 keyframes in {time.time() - t0:.2f}s -> {grid_path}")
    for p in hero_picks.values():
        print(f"[keyframes] Full HD 1920x1080 still -> {p} ({p.stat().st_size / 1024:.0f} KB)")


if __name__ == "__main__":
    main()
