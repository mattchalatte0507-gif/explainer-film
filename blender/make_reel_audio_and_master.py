#!/usr/bin/env python3
"""
Generate synced 6.0s Vietnamese VO + editorial pizzicato BGM + mechanical foley SFX,
and master the 144 Cycles frames (with 5-frame temporal denoising + compact karaoke captions)
into output/mixue_cycles_6s_demo.mp4.
"""
import argparse
import asyncio
import json
import subprocess
from pathlib import Path

import cv2
import edge_tts
import numpy as np
from PIL import Image, ImageDraw, ImageFont
from scipy.io import wavfile
from scipy.signal import butter, filtfilt, lfilter

ROOT = Path(__file__).resolve().parent.parent
ANIM_DIR = ROOT / "blender/anim"
OUT_DIR = ROOT / "output"
OUT_DIR.mkdir(parents=True, exist_ok=True)
FONT_BOLD = str(ROOT / "assets/fonts/BeVietnamPro-ExtraBold.ttf")

SR = 48000
DUR = 6.0
FPS = 20
VOICE = "vi-VN-NamMinhNeural"

LINES = [
    {
        "shot": "A",
        "start": 0.12,
        "max_end": 1.92,
        "text": "Kem mười nghìn, mà lãi mười nghìn tỷ mỗi năm?",
        "words": ["KEM", "10.000Đ,", "MÀ", "LÃI", "10.000", "TỶ", "MỖI", "NĂM?"],
        "emph": {"10.000Đ,": "gold", "10.000": "gold", "TỶ": "gold"},
    },
    {
        "shot": "B",
        "start": 2.10,
        "max_end": 3.92,
        "text": "Bí mật nằm ở chuỗi cung ứng tự chủ,",
        "words": ["BÍ", "MẬT", "NẰM", "Ở", "CHUỖI", "CUNG", "ỨNG", "TỰ", "CHỦ,"],
        "emph": {"CHUỖI": "gold", "CUNG": "gold", "ỨNG": "gold"},
    },
    {
        "shot": "C",
        "start": 4.10,
        "max_end": 5.88,
        "text": "chiếm chín mươi tám phần trăm doanh thu.",
        "words": ["CHIẾM", "98%", "DOANH", "THU", "CỦA", "MIXUE."],
        "emph": {"98%": "gold", "MIXUE.": "red"},
    },
]


def midi_to_hz(m):
    return 440.0 * (2.0 ** ((m - 69.0) / 12.0))


def karplus_pluck(freq, dur, bright=0.5, rng=None):
    n = int(dur * SR)
    period = max(2, int(round(SR / freq)))
    exc = rng.uniform(-1.0, 1.0, period)
    b, a = butter(2, min(0.45, (freq * (2.2 + 3.0 * bright)) / (SR / 2)), btype="low")
    exc = filtfilt(b, a, exc) if len(exc) > 12 else exc
    buf = exc.copy()
    out = np.zeros(n)
    decay = 0.992 if freq < 200 else 0.988
    alpha = 0.35 + 0.35 * bright
    prev = 0.0
    for i in range(n):
        idx = i % period
        val = buf[idx]
        out[i] = val
        buf[idx] = decay * (alpha * val + (1.0 - alpha) * prev)
        prev = val
    att = min(int(0.004 * SR), n)
    out[:att] *= np.linspace(0, 1, att)
    return (out * np.exp(-np.linspace(0, 4.5, n))).astype(np.float32)


def flap_click(rng, pitch=1.0):
    t = np.arange(int(0.055 * SR)) / SR
    noise = rng.normal(0, 1, len(t))
    b, a = butter(2, [900 * pitch / (SR / 2), 4500 * pitch / (SR / 2)], btype="band")
    sig = lfilter(b, a, noise) * np.exp(-t * 95.0) + 0.4 * np.sin(2 * np.pi * 420 * pitch * t) * np.exp(-t * 110.0)
    return sig.astype(np.float32)


def bell_chime(freq=1318.5, dur=1.25):
    t = np.arange(int(dur * SR)) / SR
    sig = (
        0.85 * np.sin(2 * np.pi * freq * t) * np.exp(-t * 3.6)
        + 0.30 * np.sin(2 * np.pi * freq * 2.003 * t) * np.exp(-t * 6.5)
        + 0.12 * np.sin(2 * np.pi * freq * 3.01 * t) * np.exp(-t * 10.0)
    )
    sig[: int(0.003 * SR)] *= np.linspace(0, 1, int(0.003 * SR))
    return sig.astype(np.float32)


def whoosh(rng, dur=0.28, lo=180, hi=2000):
    n = int(dur * SR)
    noise = rng.normal(0, 1, n)
    b, a = butter(2, [lo / (SR / 2), hi / (SR / 2)], btype="band")
    return (lfilter(b, a, noise) * (np.sin(np.pi * np.linspace(0, 1, n)) ** 1.6)).astype(np.float32)


def soft_boom(dur=0.45):
    t = np.arange(int(dur * SR)) / SR
    f = 115.0 * np.exp(-t * 18.0) + 42.0
    return (np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 8.0)).astype(np.float32)


def add_st(buf, sig, t_sec, gain=1.0, pan=0.0):
    idx = int(t_sec * SR)
    if idx < 0 or idx >= len(buf):
        return
    end = min(len(buf), idx + len(sig))
    seg = sig[: end - idx] * gain
    buf[idx:end, 0] += seg * np.sqrt(0.5 * (1 - pan))
    buf[idx:end, 1] += seg * np.sqrt(0.5 * (1 + pan))


async def build_audio():
    ANIM_DIR.mkdir(parents=True, exist_ok=True)
    n_samples = int(DUR * SR)
    voice = np.zeros(n_samples, dtype=np.float32)
    captions = []

    for idx, line in enumerate(LINES):
        mp3 = ANIM_DIR / f"vo_{line['shot']}.mp3"
        wav = ANIM_DIR / f"vo_{line['shot']}.wav"
        for attempt in range(5):
            try:
                comm = edge_tts.Communicate(line["text"], VOICE, rate="+22%", pitch="-2Hz")
                await comm.save(str(mp3))
                if mp3.stat().st_size > 1000:
                    break
            except Exception as e:
                print(f"Retry VO {line['shot']}: {e}")
                await asyncio.sleep(1.5)
        await asyncio.sleep(0.35)

        subprocess.run(
            [
                "ffmpeg", "-y", "-i", str(mp3),
                "-af", "silenceremove=start_periods=1:start_silence=0.02:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_silence=0.04:start_threshold=-45dB,areverse",
                "-ar", str(SR), "-ac", "1", str(wav),
            ],
            check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
        )
        sr_w, raw = wavfile.read(wav)
        arr = raw.astype(np.float32) / 32768.0
        # Fit cleanly inside shot window if slightly longer
        max_dur = line["max_end"] - line["start"]
        actual_dur = len(arr) / SR
        if actual_dur > max_dur:
            tempo = min(1.35, actual_dur / max_dur)
            wav_fit = ANIM_DIR / f"vo_{line['shot']}_fit.wav"
            subprocess.run(
                ["ffmpeg", "-y", "-i", str(wav), "-af", f"atempo={tempo:.3f}", "-ar", str(SR), "-ac", "1", str(wav_fit)],
                check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
            )
            _, raw = wavfile.read(wav_fit)
            arr = raw.astype(np.float32) / 32768.0
            actual_dur = len(arr) / SR

        start_i = int(line["start"] * SR)
        end_i = min(n_samples, start_i + len(arr))
        voice[start_i:end_i] += arr[: end_i - start_i]
        print(f"VO {line['shot']}: {line['start']:.2f}s -> {line['start'] + actual_dur:.2f}s ({actual_dur:.2f}s)")

        # Word timings split into 2 compact lines per shot
        ws = line["words"]
        tot_c = sum(max(2, len(w)) for w in ws)
        cur = line["start"]
        w_entries = []
        for w in ws:
            wd = actual_dur * (max(2, len(w)) / tot_c)
            w_entries.append({"word": w, "start": round(cur, 3), "end": round(cur + wd, 3), "emph": line["emph"].get(w, "white")})
            cur += wd
        mid = len(w_entries) // 2 if len(w_entries) > 5 else len(w_entries)
        for chunk in ([w_entries[:mid], w_entries[mid:]] if mid < len(w_entries) else [w_entries]):
            captions.append({"start": chunk[0]["start"], "end": chunk[-1]["end"] + 0.12, "words": chunk})

    peak = np.max(np.abs(voice)) + 1e-9
    voice *= 0.78 / peak
    b_hp, a_hp = butter(2, 85 / (SR / 2), btype="high")
    voice = lfilter(b_hp, a_hp, voice).astype(np.float32)

    # Editorial pizzicato BGM (124 BPM, A minor)
    rng = np.random.default_rng(77)
    bgm = np.zeros((n_samples, 2), dtype=np.float32)
    eighth = (60.0 / 124.0) / 2.0
    chords = [(45, [57, 60, 64, 69]), (41, [53, 57, 60, 65]), (50, [57, 62, 65, 69]), (40, [56, 59, 64, 68])]
    step = 0
    while step * eighth < DUR - 0.35:
        t = step * eighth
        bar = (step // 8) % 4
        sub = step % 8
        bm, triad = chords[bar]
        if sub in (0, 3, 4):
            add_st(bgm, karplus_pluck(midi_to_hz(bm if sub != 4 else bm + 7), 0.5, 0.38, rng), t, 0.22, -0.1)
        if sub in (0, 2, 3, 5, 6):
            nm = triad[(sub + bar) % len(triad)] + (12 if sub in (3, 6) else 0)
            add_st(bgm, karplus_pluck(midi_to_hz(nm), 0.36, 0.62, rng), t, 0.11, 0.28 if sub % 2 == 0 else -0.25)
        step += 1

    # Final warm Am9 chord at 5.05s
    for idx, nm in enumerate([45, 57, 60, 64, 71]):
        add_st(bgm, karplus_pluck(midi_to_hz(nm), 1.0, 0.55, rng), 5.05 + idx * 0.03, 0.14, (idx - 2) * 0.2)

    # Frame-accurate Mechanical Foley SFX
    sfx = np.zeros((n_samples, 2), dtype=np.float32)
    # Shot A: rapid Solari split-flap clacking (0.10s -> 1.48s)
    for k in range(15):
        add_st(sfx, flap_click(rng, rng.uniform(0.90, 1.15)), 0.10 + k * 0.092, 0.30, rng.uniform(-0.25, 0.25))
    add_st(sfx, bell_chime(1046.5, 0.55), 1.54, 0.12, 0.0)

    # Shot B (2.0s): deep cut whoosh + heavy brass clockwork ticks
    add_st(sfx, whoosh(rng, 0.30, 120, 1400), 1.94, 0.32, 0.0)
    for k in range(8):
        add_st(sfx, flap_click(rng, 0.60), 2.15 + k * 0.22, 0.18, -0.1)

    # Shot C (4.0s): cut whoosh + crystal glass bell chime & warm boom EXACTLY at cloche landing (frame 18 = 4.75s)!
    add_st(sfx, whoosh(rng, 0.28, 160, 2000), 3.94, 0.28, 0.1)
    add_st(sfx, bell_chime(1318.5, 1.3), 4.75, 0.26, 0.0)
    add_st(sfx, soft_boom(0.45), 4.75, 0.34, 0.0)

    # Duck BGM smoothly under voice
    env_w = int(0.14 * SR)
    v_env = np.convolve(np.abs(voice), np.ones(env_w) / env_w, mode="same")
    duck = np.clip(1.0 - np.clip(v_env * 8.0, 0, 1) * 0.55, 0.45, 1.0)[:, None]

    master = np.zeros((n_samples, 2), dtype=np.float32)
    master[:, 0] = voice * 0.94 + bgm[:, 0] * duck[:, 0] * 0.60 + sfx[:, 0] * 0.78
    master[:, 1] = voice * 0.94 + bgm[:, 1] * duck[:, 0] * 0.60 + sfx[:, 1] * 0.78
    # Smooth 0.35s fade out at very end
    fo = int(0.35 * SR)
    master[-fo:] *= np.linspace(1, 0, fo)[:, None]
    master = np.tanh(master * 1.15) * 0.92

    wavfile.write(ANIM_DIR / "reel_audio.wav", SR, (master * 32767).astype(np.int16))
    (ANIM_DIR / "captions.json").write_text(json.dumps(captions, ensure_ascii=False, indent=2), encoding="utf-8")
    print("Saved blender/anim/reel_audio.wav and captions.json")


def draw_captions_on_pil(img: Image.Image, t: float, captions: list, font):
    line = next((c for c in captions if c["start"] - 0.03 <= t <= c["end"]), None)
    if not line:
        return img
    draw = ImageDraw.Draw(img, "RGBA")
    W, H = img.size
    words = line["words"]
    pad_x, gap = 7, 7
    ws = []
    for w in words:
        bbox = draw.textbbox((0, 0), w["word"], font=font)
        ws.append((w, bbox[2] - bbox[0]))
    total_w = sum(tw + pad_x * 2 for _, tw in ws) + gap * (len(ws) - 1)
    cx = (W - total_w) / 2.0
    cy = int(H * 0.875)
    bh = 30

    for w, tw in ws:
        bw = tw + pad_x * 2
        active = w["start"] <= t < w["end"]
        past = t >= w["end"]
        if active:
            if w["emph"] == "gold":
                bg, fg = (234, 184, 90, 255), (20, 14, 6, 255)
            elif w["emph"] == "red":
                bg, fg = (220, 68, 54, 255), (255, 255, 255, 255)
            else:
                bg, fg = (255, 255, 255, 255), (18, 14, 11, 255)
            draw.rounded_rectangle([cx, cy - bh // 2, cx + bw, cy + bh // 2], radius=6, fill=bg)
            draw.text((cx + bw / 2, cy), w["word"], font=font, fill=fg, anchor="mm")
        else:
            if w["emph"] == "gold":
                col = (240, 196, 105, 240 if past else 185)
            elif w["emph"] == "red":
                col = (240, 108, 96, 245 if past else 190)
            else:
                col = (255, 255, 255, 245 if past else 175)
            draw.text((cx + bw / 2 + 1, cy + 2), w["word"], font=font, fill=(0, 0, 0, 210), anchor="mm")
            draw.text((cx + bw / 2, cy), w["word"], font=font, fill=col, anchor="mm")
        cx += bw + gap
    return img


def master_video():
    captions = json.loads((ANIM_DIR / "captions.json").read_text(encoding="utf-8"))
    font = ImageFont.truetype(FONT_BOLD, 19)

    # Load each shot separately so temporal denoiser NEVER bleeds across hard cuts!
    all_out_frames = []
    for shot_key in ["shotA", "shotB", "shotC"]:
        shot_dir = ANIM_DIR / shot_key
        paths = sorted(shot_dir.glob("frame_*.png"))
        assert len(paths) == 40, f"Expected 48 frames in {shot_dir}, got {len(paths)}"
        raw_bgrs = [cv2.imread(str(p)) for p in paths]
        print(f"Temporal-denoising {shot_key} (40 frames, 5-frame window)...", flush=True)
        for i in range(len(raw_bgrs)):
            # Clamp 5-frame window safely inside shot
            win = [raw_bgrs[max(0, min(len(raw_bgrs) - 1, i + d))] for d in (-2, -1, 0, 1, 2)]
            den = cv2.fastNlMeansDenoisingColoredMulti(win, 2, 5, None, 4.5, 4.5, 7, 15)
            # Crisp upscale 432x768 -> 576x1024 (Lanczos) + subtle filmic warm contrast
            up = cv2.resize(den, (576, 1024), interpolation=cv2.INTER_LANCZOS4)
            rgb = cv2.cvtColor(up, cv2.COLOR_BGR2RGB)
            all_out_frames.append(Image.fromarray(rgb))

    mp4_path = OUT_DIR / "mixue_cycles_6s_demo.mp4"
    cmd = [
        "ffmpeg", "-y", "-loglevel", "error",
        "-f", "image2pipe", "-vcodec", "png", "-r", str(FPS), "-i", "-",
        "-i", str(ANIM_DIR / "reel_audio.wav"),
        "-c:v", "libx264", "-preset", "slow", "-crf", "17", "-pix_fmt", "yuv420p",
        "-c:a", "aac", "-b:a", "192k", "-shortest", "-movflags", "+faststart",
        str(mp4_path),
    ]
    proc = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    import io
    for idx, pil_im in enumerate(all_out_frames):
        t = idx / FPS
        pil_im = draw_captions_on_pil(pil_im, t, captions, font)
        buf = io.BytesIO()
        pil_im.save(buf, format="PNG")
        proc.stdin.write(buf.getvalue())
    proc.stdin.close()
    rc = proc.wait()
    if rc != 0:
        raise RuntimeError(f"ffmpeg failed with {rc}")

    # Also save 6-frame storyboard preview of the final denoised video
    strip = Image.new("RGB", (576 * 3, 1024), (10, 8, 6))
    for k, fi in enumerate([24, 60, 102]):
        strip.paste(all_out_frames[fi], (k * 576, 0))
    strip.save(ANIM_DIR / "cycles_6s_strip.jpg", quality=94)
    print(f"MASTER CYCLES 6S MP4 READY -> {mp4_path} ({mp4_path.stat().st_size / 1e6:.2f} MB)")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--audio", action="store_true")
    ap.add_argument("--master", action="store_true")
    args = ap.parse_args()
    if args.audio:
        asyncio.run(build_audio())
    if args.master:
        master_video()


if __name__ == "__main__":
    main()
