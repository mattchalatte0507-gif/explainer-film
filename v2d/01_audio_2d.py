#!/usr/bin/env python3
"""
Generate 30s Vietnamese narration + 22-cut fast-paced (@chiendatinhtrai ~1.3s/cut) timeline
+ editorial pizzicato BGM (124 BPM, A minor) + frame-accurate foley SFX for the Full HD 2D explainer.
"""
import asyncio
import json
import subprocess
from pathlib import Path

import edge_tts
import numpy as np
from scipy.io import wavfile
from scipy.signal import butter, filtfilt, lfilter

ROOT = Path(__file__).resolve().parent.parent
V2D = ROOT / "v2d"
BUILD = V2D / "build"
BUILD.mkdir(parents=True, exist_ok=True)

SR = 48000
FPS = 30
VOICE = "vi-VN-NamMinhNeural"
RATE = "+18%"
PITCH = "-2Hz"

# 8 spoken sentences broken down into 22 snappy visual cuts (~1.3s/cut, matching M Village's 42.6 cuts/min!)
SENTENCES = [
    {
        "id": 1,
        "text": "Bán kem mười nghìn, mà có bốn mươi lăm nghìn cửa hàng, vượt cả McDonald's.",
        "words": ["BÁN", "KEM", "10.000Đ,", "MÀ", "CÓ", "45.000", "CỬA", "HÀNG,", "VƯỢT", "CẢ", "MCDONALD'S."],
        "emph": {"10.000Đ,": "gold", "45.000": "gold", "MCDONALD'S.": "red"},
        "pause": 0.18,
        # 4 ultra-fast opening hook cuts!
        "cuts": [
            {"frac": (0.00, 0.28), "scene": "cone_macro", "trans": "cut", "sfx": "whoosh_in"},
            {"frac": (0.28, 0.56), "scene": "counter_45k", "trans": "whip_left", "sfx": "counter"},
            {"frac": (0.56, 0.78), "scene": "storefront_wide", "trans": "zoom_in", "sfx": "ding"},
            {"frac": (0.78, 1.00), "scene": "vs_mcdonalds", "trans": "whip_left", "sfx": "hit"},
        ],
    },
    {
        "id": 2,
        "text": "Đó là Mi xuê, đế chế đồ uống giá rẻ nhất hành tinh.",
        "words": ["ĐÓ", "LÀ", "MIXUE,", "ĐẾ", "CHẾ", "ĐỒ", "UỐNG", "GIÁ", "RẺ", "NHẤT", "HÀNH", "TINH."],
        "emph": {"MIXUE,": "red", "GIÁ": "gold", "RẺ": "gold"},
        "pause": 0.18,
        "cuts": [
            {"frac": (0.00, 0.48), "scene": "mixue_plaque", "trans": "cut", "sfx": "whoosh_soft"},
            {"frac": (0.48, 1.00), "scene": "price_tags", "trans": "whip_up", "sfx": "pop_double"},
        ],
    },
    {
        "id": 3,
        "text": "Bán rẻ vậy, họ lấy đâu ra mười nghìn tỷ lợi nhuận mỗi năm?",
        "words": ["BÁN", "RẺ", "VẬY,", "HỌ", "LẤY", "ĐÂU", "RA", "10.000", "TỶ", "LỢI", "NHUẬN", "MỖI", "NĂM?"],
        "emph": {"10.000": "gold", "TỶ": "gold"},
        "pause": 0.24,
        "cuts": [
            {"frac": (0.00, 0.52), "scene": "splitflap_wide", "trans": "cut", "sfx": "splitflap"},
            {"frac": (0.52, 1.00), "scene": "splitflap_macro", "trans": "zoom_in", "sfx": "ding"},
        ],
    },
    {
        "id": 4,
        "text": "Chín mươi tám phần trăm doanh thu đến từ bán nguyên liệu cho chủ quán, không phải bán kem.",
        "words": ["98%", "DOANH", "THU", "ĐẾN", "TỪ", "BÁN", "NGUYÊN", "LIỆU", "CHO", "CHỦ", "QUÁN,", "KHÔNG", "PHẢI", "BÁN", "KEM."],
        "emph": {"98%": "gold", "NGUYÊN": "gold", "LIỆU": "gold", "KHÔNG": "red"},
        "pause": 0.22,
        "cuts": [
            {"frac": (0.00, 0.34), "scene": "chute_top", "trans": "whip_left", "sfx": "coins"},
            {"frac": (0.34, 0.72), "scene": "chute_split_98", "trans": "cut", "sfx": "coins2"},
            {"frac": (0.72, 1.00), "scene": "chute_2pct_cross", "trans": "zoom_in", "sfx": "hit"},
        ],
    },
    {
        "id": 5,
        "text": "Tự xây nhà máy trà, sữa, ly nhựa, rồi dập khuôn đưa thẳng tới từng quán.",
        "words": ["TỰ", "XÂY", "NHÀ", "MÁY", "TRÀ,", "SỮA,", "LY", "NHỰA,", "RỒI", "DẬP", "KHUÔN", "ĐƯA", "THẲNG", "TỚI", "TỪNG", "QUÁN."],
        "emph": {"NHÀ": "gold", "MÁY": "gold", "DẬP": "red", "KHUÔN": "red"},
        "pause": 0.20,
        "cuts": [
            {"frac": (0.00, 0.36), "scene": "factory_elev", "trans": "whip_left", "sfx": "whoosh_soft"},
            {"frac": (0.36, 0.74), "scene": "stamp_conveyor", "trans": "cut", "sfx": "stamps"},
            {"frac": (0.74, 1.00), "scene": "map_network", "trans": "zoom_in", "sfx": "pop_burst"},
        ],
    },
    {
        "id": 6,
        "text": "Càng nhiều quán mở, giá vốn càng rẻ. Đối thủ không bao giờ đuổi kịp.",
        "words": ["CÀNG", "NHIỀU", "QUÁN", "MỞ,", "GIÁ", "VỐN", "CÀNG", "RẺ.", "ĐỐI", "THỦ", "KHÔNG", "BAO", "GIỜ", "ĐUỔI", "KỊP."],
        "emph": {"GIÁ": "gold", "VỐN": "gold", "RẺ.": "gold", "KHÔNG": "red"},
        "pause": 0.22,
        "cuts": [
            {"frac": (0.00, 0.36), "scene": "gears_wide", "trans": "whip_up", "sfx": "gears"},
            {"frac": (0.36, 0.68), "scene": "gears_macro", "trans": "zoom_in", "sfx": "gears"},
            {"frac": (0.68, 1.00), "scene": "cost_curve", "trans": "whip_left", "sfx": "hit"},
        ],
    },
    {
        "id": 7,
        "text": "Khách tưởng là tiệm kem. Thực chất, họ bán xẻng cho người đào vàng.",
        "words": ["KHÁCH", "TƯỞNG", "LÀ", "TIỆM", "KEM.", "THỰC", "CHẤT,", "HỌ", "BÁN", "XẺNG", "CHO", "NGƯỜI", "ĐÀO", "VÀNG."],
        "emph": {"BÁN": "gold", "XẺNG": "gold", "ĐÀO": "gold", "VÀNG.": "gold"},
        "pause": 0.22,
        "cuts": [
            {"frac": (0.00, 0.36), "scene": "storefront_zoom", "trans": "cut", "sfx": "whoosh_soft"},
            {"frac": (0.36, 0.72), "scene": "cloche_drop", "trans": "flash", "sfx": "bell_boom"},
            {"frac": (0.72, 1.00), "scene": "cloche_tag_98", "trans": "zoom_in", "sfx": "ding"},
        ],
    },
    {
        "id": 8,
        "text": "Gửi ngay cho đứa bạn hay uống Mi xuê xem nhé.",
        "words": ["GỬI", "NGAY", "CHO", "ĐỨA", "BẠN", "HAY", "UỐNG", "MIXUE", "XEM", "NHÉ."],
        "emph": {"MIXUE": "red"},
        "pause": 0.90,
        "cuts": [
            {"frac": (0.00, 0.42), "scene": "cloche_pull", "trans": "cut", "sfx": "whoosh_soft"},
            {"frac": (0.42, 1.00), "scene": "gallery_mosaic", "trans": "zoom_out", "sfx": "whoosh_wide"},
        ],
    },
]


def probe_dur(path: Path) -> float:
    return float(
        subprocess.check_output(
            ["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "default=nw=1:nk=1", str(path)],
            text=True,
        ).strip()
    )


def midi_to_hz(m):
    return 440.0 * (2.0 ** ((m - 69.0) / 12.0))


def karplus(freq, dur, bright=0.5, rng=None):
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


def marimba(freq, dur=0.42):
    t = np.arange(int(dur * SR)) / SR
    sig = (
        np.sin(2 * np.pi * freq * t) * np.exp(-t * 9.5)
        + 0.28 * np.sin(2 * np.pi * freq * 3.98 * t) * np.exp(-t * 28.0)
    )
    sig[: int(0.002 * SR)] *= np.linspace(0, 1, int(0.002 * SR))
    return sig.astype(np.float32)


def kick(dur=0.18):
    t = np.arange(int(dur * SR)) / SR
    f = 135.0 * np.exp(-t * 36.0) + 46.0
    return (np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 16.0)).astype(np.float32)


def rim(rng):
    t = np.arange(int(0.045 * SR)) / SR
    b, a = butter(2, [1400 / (SR / 2), 4800 / (SR / 2)], btype="band")
    return (lfilter(b, a, rng.normal(0, 1, len(t))) * np.exp(-t * 85.0) + 0.35 * np.sin(2 * np.pi * 1850 * t) * np.exp(-t * 120.0)).astype(np.float32)


def whoosh(rng, dur=0.24, lo=200, hi=2200):
    n = int(dur * SR)
    b, a = butter(2, [lo / (SR / 2), hi / (SR / 2)], btype="band")
    return (lfilter(b, a, rng.normal(0, 1, n)) * (np.sin(np.pi * np.linspace(0, 1, n)) ** 1.6)).astype(np.float32)


def click(rng, pitch=1.0):
    t = np.arange(int(0.05 * SR)) / SR
    b, a = butter(2, [900 * pitch / (SR / 2), 4500 * pitch / (SR / 2)], btype="band")
    return (lfilter(b, a, rng.normal(0, 1, len(t))) * np.exp(-t * 95.0) + 0.4 * np.sin(2 * np.pi * 420 * pitch * t) * np.exp(-t * 110.0)).astype(np.float32)


def coin(rng, p=1.0):
    t = np.arange(int(0.24 * SR)) / SR
    sig = sum((0.55 / (i + 1)) * np.sin(2 * np.pi * f * p * t) * np.exp(-t * (14 + i * 7)) for i, f in enumerate([2850, 4120, 5690, 7310]))
    return (sig + rng.normal(0, 0.2, len(t)) * np.exp(-t * 220.0)).astype(np.float32)


def stamp_thud(rng):
    t = np.arange(int(0.48 * SR)) / SR
    f = 120.0 * np.exp(-t * 24.0) + 42.0
    sub = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 9.5)
    clang = 0.32 * np.sin(2 * np.pi * 640 * t) * np.exp(-t * 22.0) + 0.22 * np.sin(2 * np.pi * 1380 * t) * np.exp(-t * 32.0)
    return (sub * 0.9 + clang).astype(np.float32)


def bell(freq=1318.5, dur=0.95):
    t = np.arange(int(dur * SR)) / SR
    sig = 0.85 * np.sin(2 * np.pi * freq * t) * np.exp(-t * 4.0) + 0.28 * np.sin(2 * np.pi * freq * 2.003 * t) * np.exp(-t * 7.0)
    sig[: int(0.003 * SR)] *= np.linspace(0, 1, int(0.003 * SR))
    return sig.astype(np.float32)


def pop_sfx(freq=620):
    t = np.arange(int(0.08 * SR)) / SR
    f = freq * np.exp(-t * 28.0) + 180.0
    return (np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 38.0)).astype(np.float32)


def add_st(buf, sig, t_sec, gain=1.0, pan=0.0):
    idx = int(t_sec * SR)
    if idx < 0 or idx >= len(buf):
        return
    end = min(len(buf), idx + len(sig))
    seg = sig[: end - idx] * gain
    buf[idx:end, 0] += seg * np.sqrt(0.5 * (1 - pan))
    buf[idx:end, 1] += seg * np.sqrt(0.5 * (1 + pan))


def reverb(st, wet=0.22):
    rev = np.zeros_like(st)
    for i, (ms, g) in enumerate([(23, 0.30), (39, 0.22), (57, 0.16), (83, 0.11)]):
        d = int(ms * SR / 1000)
        if d < len(st):
            if i % 2 == 0:
                rev[d:, 0] += st[:-d, 0] * g
                rev[d:, 1] += st[:-d, 1] * (g * 0.85)
            else:
                rev[d:, 0] += st[:-d, 1] * (g * 0.85)
                rev[d:, 1] += st[:-d, 0] * g
    b, a = butter(2, 4200 / (SR / 2), btype="low")
    rev[:, 0] = lfilter(b, a, rev[:, 0])
    rev[:, 1] = lfilter(b, a, rev[:, 1])
    return st * (1 - wet * 0.3) + rev * wet


async def main():
    # Reuse cached wavs from root/build if available, else synthesize cleanly
    root_build = ROOT / "build"
    seg_wavs = []
    for seg in SENTENCES:
        cached = root_build / f"seg_{seg['id']:02d}.wav"
        wav_path = BUILD / f"seg_{seg['id']:02d}.wav"
        if cached.exists() and cached.stat().st_size > 8000:
            wav_path.write_bytes(cached.read_bytes())
        else:
            mp3_path = BUILD / f"seg_{seg['id']:02d}.mp3"
            for att in range(5):
                try:
                    comm = edge_tts.Communicate(seg["text"], VOICE, rate=RATE, pitch=PITCH)
                    await comm.save(str(mp3_path))
                    if mp3_path.stat().st_size > 1000:
                        break
                except Exception as e:
                    print(f"Retry seg {seg['id']}: {e}")
                    await asyncio.sleep(1.5)
            subprocess.run(
                [
                    "ffmpeg", "-y", "-i", str(mp3_path),
                    "-af", "silenceremove=start_periods=1:start_silence=0.03:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_silence=0.05:start_threshold=-45dB,areverse",
                    "-ar", str(SR), "-ac", "1", str(wav_path),
                ],
                check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
            )
        seg_wavs.append((seg, wav_path, probe_dur(wav_path)))

    cursor = 0.18
    cuts = []
    captions = []
    voice_parts = []
    cut_id = 1

    for seg, wav_path, sdur in seg_wavs:
        s_start = cursor
        s_end = s_start + sdur + seg["pause"]
        span = s_end - (0.0 if seg["id"] == 1 else s_start)
        base_t = 0.0 if seg["id"] == 1 else s_start

        for c in seg["cuts"]:
            a, b = c["frac"]
            c_start = round(base_t + a * span, 3)
            c_end = round(base_t + b * span, 3)
            cuts.append({
                "id": cut_id,
                "sentence": seg["id"],
                "scene": c["scene"],
                "trans": c["trans"],
                "sfx": c["sfx"],
                "start": c_start,
                "end": c_end,
            })
            cut_id += 1

        # Proportional word timestamps
        ws = seg["words"]
        tot_c = sum(max(2, len(w)) for w in ws)
        wc = s_start
        w_entries = []
        for w in ws:
            wd = sdur * (max(2, len(w)) / tot_c)
            w_entries.append({"word": w, "start": round(wc, 3), "end": round(wc + wd, 3), "emph": seg["emph"].get(w, "white")})
            wc += wd

        i = 0
        while i < len(w_entries):
            chunk = w_entries[i : i + 4]
            if len(w_entries) - (i + 4) == 1:
                chunk = w_entries[i : i + 5]
                i += 5
            else:
                i += 4
            captions.append({"start": chunk[0]["start"], "end": chunk[-1]["end"] + 0.10, "words": chunk})

        voice_parts.append((s_start, wav_path))
        cursor = s_end

    total_dur = round(cursor, 3)
    total_frames = int(round(total_dur * FPS))
    print(f"2D Fast-Paced Timeline: {len(cuts)} cuts in {total_dur:.2f}s (avg {total_dur/len(cuts):.2f}s/cut, {len(cuts)/(total_dur/60):.1f} cuts/min)")

    # Assemble voice track
    n_samples = int(total_dur * SR)
    voice = np.zeros(n_samples, dtype=np.float32)
    for st, wp in voice_parts:
        _, raw = wavfile.read(wp)
        arr = raw.astype(np.float32) / 32768.0
        idx = int(st * SR)
        end = min(n_samples, idx + len(arr))
        voice[idx:end] += arr[: end - idx]
    voice *= 0.76 / (np.max(np.abs(voice)) + 1e-9)
    b_hp, a_hp = butter(2, 85 / (SR / 2), btype="high")
    voice = lfilter(b_hp, a_hp, voice).astype(np.float32)

    # Compose editorial pizzicato BGM (128 BPM C-major when --bright, else 124 BPM A-minor)
    bright_mode = "--bright" in sys.argv
    rng = np.random.default_rng(2027 if bright_mode else 2026)
    bgm = np.zeros((n_samples, 2), dtype=np.float32)
    bpm = 128.0 if bright_mode else 124.0
    eighth = (60.0 / bpm) / 2.0
    if bright_mode:
        # Upbeat pop-editorial I - V - vi - IV progression in C major (C - G - Am - F)
        chords = [
            (48, [60, 64, 67, 72]),
            (43, [59, 62, 67, 71]),
            (45, [60, 64, 69, 72]),
            (41, [57, 60, 65, 69]),
        ]
    else:
        chords = [(45, [57, 60, 64, 69]), (41, [53, 57, 60, 65]), (50, [57, 62, 65, 69]), (40, [56, 59, 64, 68])]
    step = 0
    while step * eighth < total_dur - 0.5:
        t = step * eighth
        bar = (step // 8) % 4
        sub = step % 8
        bm, triad = chords[bar]
        inten = 0.80 if t < 5.0 else (1.0 if t < total_dur - 2.5 else 0.78)
        if sub in (0, 3, 4):
            add_st(bgm, karplus(midi_to_hz(bm if sub != 4 else bm + 7), 0.50, 0.45 if bright_mode else 0.35, rng), t, 0.21 * inten, -0.1)
        if sub in (0, 2, 3, 5, 6):
            nm = triad[(sub + bar) % len(triad)] + (12 if sub in (3, 6) else 0)
            add_st(bgm, karplus(midi_to_hz(nm), 0.34, 0.72 if bright_mode else 0.60, rng), t, 0.12 * inten, 0.28 if sub % 2 == 0 else -0.25)
        if sub in (1, 3, 5, 7) and t >= (0.8 if bright_mode else 1.8):
            add_st(bgm, marimba(midi_to_hz(triad[(sub // 2) % len(triad)] + 12), 0.34), t, (0.095 if bright_mode else 0.075) * inten, 0.32 if sub in (1, 5) else -0.32)
        if (2.0 if bright_mode else 3.2) <= t < total_dur - 1.2:
            if sub in (0, 4):
                add_st(bgm, kick(), t, 0.17 * inten, 0.0)
            if sub in (2, 6):
                add_st(bgm, rim(rng), t, 0.11 * inten, 0.15)
        step += 1
    end_chord = [48, 60, 64, 67, 72] if bright_mode else [45, 57, 60, 64, 71]
    for i, nm in enumerate(end_chord):
        add_st(bgm, karplus(midi_to_hz(nm), 1.2, 0.65 if bright_mode else 0.55, rng), max(0.0, total_dur - 1.2) + i * 0.03, 0.15, (i - 2) * 0.2)
    bgm = reverb(bgm, 0.24)
    bgm[: int(0.18 * SR)] *= np.linspace(0, 1, int(0.18 * SR))[:, None]
    bgm[-int(0.8 * SR) :] *= np.linspace(1, 0, int(0.8 * SR))[:, None]

    # Trigger foley SFX tightly on EVERY SINGLE CUT!
    sfx = np.zeros((n_samples, 2), dtype=np.float32)
    for c in cuts:
        t0, dur = c["start"], c["end"] - c["start"]
        kind = c["sfx"]
        if c["trans"].startswith("whip"):
            add_st(sfx, whoosh(rng, 0.22, 240, 2600), max(0.0, t0 - 0.06), 0.30, 0.15)
        elif c["trans"] == "zoom_in":
            add_st(sfx, whoosh(rng, 0.18, 300, 2400), max(0.0, t0 - 0.04), 0.22, 0.0)

        if kind == "counter":
            for k in range(8):
                add_st(sfx, click(rng, 1.15 + k * 0.04), t0 + k * (dur / 9), 0.18, 0.0)
        elif kind == "ding":
            add_st(sfx, bell(1318.5, 0.65), t0 + 0.08, 0.16, 0.1)
        elif kind == "hit":
            add_st(sfx, kick(0.24), t0 + 0.06, 0.34, 0.0)
            add_st(sfx, click(rng, 0.8), t0 + 0.06, 0.22, 0.0)
        elif kind == "pop_double":
            add_st(sfx, pop_sfx(580), t0 + 0.12, 0.26, -0.2)
            add_st(sfx, pop_sfx(740), t0 + 0.48, 0.26, 0.2)
        elif kind == "splitflap":
            for k in range(12):
                add_st(sfx, click(rng, rng.uniform(0.9, 1.18)), t0 + 0.08 + k * 0.095, 0.28, rng.uniform(-0.25, 0.25))
        elif kind in ("coins", "coins2"):
            for k in range(12):
                add_st(sfx, coin(rng, rng.uniform(0.92, 1.15)), t0 + 0.06 + k * (dur / 13), 0.14, rng.uniform(0.0, 0.4))
        elif kind == "stamps":
            for j in range(3):
                add_st(sfx, stamp_thud(rng), t0 + 0.18 + j * (dur * 0.30), 0.36, 0.0)
        elif kind == "pop_burst":
            for k in range(6):
                add_st(sfx, pop_sfx(520 + k * 75), t0 + 0.08 + k * 0.11, 0.20, rng.uniform(-0.35, 0.35))
        elif kind == "gears":
            for k in range(6):
                add_st(sfx, click(rng, 0.62), t0 + 0.1 + k * 0.20, 0.16, -0.1)
        elif kind == "bell_boom":
            add_st(sfx, bell(1318.5, 1.15), t0 + 0.28, 0.26, 0.0)
            add_st(sfx, kick(0.32), t0 + 0.28, 0.32, 0.0)
        elif kind == "whoosh_wide":
            add_st(sfx, whoosh(rng, 0.45, 120, 1500), t0, 0.28, 0.0)

    sfx = reverb(sfx, 0.14)

    env_w = int(0.16 * SR)
    v_env = np.convolve(np.abs(voice), np.ones(env_w) / env_w, mode="same")
    duck = np.clip(1.0 - np.clip(v_env * 8.5, 0, 1) * 0.56, 0.44, 1.0)[:, None]

    master = np.zeros((n_samples, 2), dtype=np.float32)
    master[:, 0] = voice * 0.94 + bgm[:, 0] * duck[:, 0] * 0.62 + sfx[:, 0] * 0.74
    master[:, 1] = voice * 0.94 + bgm[:, 1] * duck[:, 0] * 0.62 + sfx[:, 1] * 0.74
    master = np.tanh(master * 1.15) * 0.92

    out_wav = BUILD / ("audio_2d_bright.wav" if bright_mode else "audio_2d.wav")
    wavfile.write(out_wav, SR, (master * 32767).astype(np.int16))
    tl = {
        "fps": FPS,
        "width": 1080,
        "height": 1920,
        "duration": total_dur,
        "total_frames": total_frames,
        "cuts": cuts,
        "captions": captions,
    }
    (BUILD / "timeline_2d.json").write_text(json.dumps(tl, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"Saved {out_wav.name} & timeline_2d.json ({total_frames} frames @ 1080x1920)")


if __name__ == "__main__":
    import sys
    asyncio.run(main())
