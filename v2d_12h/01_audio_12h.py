#!/usr/bin/env python3
"""
Generate ~45s Vietnamese everyday-comedy narration + 28-cut fast timeline (~1.4s/cut)
+ bouncy upbeat F-major comedy BGM (132 BPM) + bespoke comedy foley SFX
for: "Nếu 1 ngày chỉ còn 12 tiếng?" (Góc nhìn hài đời thường Việt Nam).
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
DIR = ROOT / "v2d_12h"
BUILD = DIR / "build"
BUILD.mkdir(parents=True, exist_ok=True)

SR = 48000
FPS = 30
VOICE = "vi-VN-NamMinhNeural"
RATE = "+18%"
PITCH = "+0Hz"

# 9 comedy beats -> 28 ultra-snappy visual cuts (~1.4s/cut, ~42 cuts/min!)
SENTENCES = [
    {
        "id": 1,
        "text": "Nếu một ngày chỉ còn mười hai tiếng, bạn chỉ cần bấm ngủ thêm năm phút là coi như bay luôn buổi sáng!",
        "words": ["NẾU", "1", "NGÀY", "CÒN", "12", "TIẾNG,", "NGỦ", "THÊM", "5", "PHÚT", "LÀ", "BAY", "LUÔN", "BUỔI", "SÁNG!"],
        "emph": {"12": "gold", "TIẾNG,": "gold", "5": "gold", "BAY": "red", "SÁNG!": "red"},
        "pause": 0.16,
        "cuts": [
            {"frac": (0.00, 0.34), "scene": "alarm_snooze", "trans": "cut", "sfx": "alarm"},
            {"frac": (0.34, 0.68), "scene": "clock_12h_warp", "trans": "whip_left", "sfx": "tick_burst"},
            {"frac": (0.68, 1.00), "scene": "bed_shock_jump", "trans": "zoom_in", "sfx": "boing_hit"},
        ],
    },
    {
        "id": 2,
        "text": "Dậy đánh răng, chạy ra đường kẹt xe bốn mươi lăm phút. Tới công ty vừa kịp mở láp tốp lên, đồng hồ đã báo giờ nghỉ trưa!",
        "words": ["KẸT", "XE", "45", "PHÚT.", "TỚI", "CÔNG", "TY", "VỪA", "MỞ", "LAPTOP,", "ĐÃ", "GIỜ", "NGHỈ", "TRƯA!"],
        "emph": {"KẸT": "red", "45": "gold", "LAPTOP,": "gold", "NGHỈ": "red", "TRƯA!": "red"},
        "pause": 0.16,
        "cuts": [
            {"frac": (0.00, 0.35), "scene": "traffic_jam_vn", "trans": "whip_left", "sfx": "honk"},
            {"frac": (0.35, 0.68), "scene": "laptop_loading", "trans": "cut", "sfx": "pop_double"},
            {"frac": (0.68, 1.00), "scene": "lunch_bell_ring", "trans": "zoom_in", "sfx": "ding"},
        ],
    },
    {
        "id": 3,
        "text": "Mới ăn xong tô phở sáng chưa kịp tiêu, đã tới giờ cơm trưa. Hút ly cà phê sữa đá chưa kịp tan đá, trời đã tối thui!",
        "words": ["ĂN", "TÔ", "PHỞ", "CHƯA", "TIÊU,", "ĐÃ", "CƠM", "TRƯA.", "CÀ", "PHÊ", "CHƯA", "TAN", "ĐÁ,", "TRỜI", "TỐI", "THUI!"],
        "emph": {"PHỞ": "gold", "CƠM": "gold", "CÀ": "gold", "TỐI": "red", "THUI!": "red"},
        "pause": 0.16,
        "cuts": [
            {"frac": (0.00, 0.33), "scene": "pho_bowl_steam", "trans": "whip_up", "sfx": "pop_double"},
            {"frac": (0.33, 0.66), "scene": "lunchbox_push", "trans": "whip_left", "sfx": "whoosh_fast"},
            {"frac": (0.66, 1.00), "scene": "iced_coffee_night", "trans": "cut", "sfx": "hit"},
        ],
    },
    {
        "id": 4,
        "text": "Sếp nhắn: chiều nay nộp báo cáo nhé em! Nhưng chiều nay chỉ cách sáng nay đúng ba tiếng đồng hồ!",
        "words": ["SẾP", "NHẮN:", "CHIỀU", "NAY", "NỘP", "BÁO", "CÁO!", "NHƯNG", "CÁCH", "SÁNG", "NAY", "ĐÚNG", "3", "TIẾNG!"],
        "emph": {"SẾP": "red", "BÁO": "gold", "CÁO!": "gold", "3": "red", "TIẾNG!": "red"},
        "pause": 0.16,
        "cuts": [
            {"frac": (0.00, 0.35), "scene": "boss_chat_ping", "trans": "whip_left", "sfx": "chat_ping"},
            {"frac": (0.35, 0.68), "scene": "countdown_3h", "trans": "zoom_in", "sfx": "alarm"},
            {"frac": (0.68, 1.00), "scene": "keyboard_fire", "trans": "cut", "sfx": "type_fast"},
        ],
    },
    {
        "id": 5,
        "text": "Đau nhất là ví tiền: một tháng trôi qua nhanh gấp đôi. Mới nhận lương hôm kia, hôm nay chủ trọ đã gõ cửa đòi tiền nhà!",
        "words": ["1", "THÁNG", "NHANH", "GẤP", "ĐÔI.", "MỚI", "NHẬN", "LƯƠNG", "HÔM", "KIA,", "CHỦ", "TRỌ", "ĐÃ", "ĐÒI", "TIỀN", "NHÀ!"],
        "emph": {"GẤP": "gold", "LƯƠNG": "gold", "CHỦ": "red", "TRỌ": "red", "NHÀ!": "red"},
        "pause": 0.16,
        "cuts": [
            {"frac": (0.00, 0.32), "scene": "calendar_month_flip", "trans": "whip_up", "sfx": "flip_fast"},
            {"frac": (0.32, 0.66), "scene": "wallet_empty_fly", "trans": "cut", "sfx": "whoosh_fast"},
            {"frac": (0.66, 1.00), "scene": "landlord_knock", "trans": "zoom_in", "sfx": "knock"},
        ],
    },
    {
        "id": 6,
        "text": "Đi hẹn hò cũng phải chạy đua: mới mua hộp bắp rang bơ vào rạp, ăn chưa hết nửa hộp đã tới nửa đêm, ai về nhà nấy!",
        "words": ["HẸN", "HÒ", "CHẠY", "ĐUA:", "ĂN", "CHƯA", "HẾT", "NỬA", "HỘP", "BẮP", "ĐÃ", "NỬA", "ĐÊM,", "AI", "VỀ", "NHÀ", "NẤY!"],
        "emph": {"HẸN": "gold", "BẮP": "gold", "NỬA": "red", "ĐÊM,": "red"},
        "pause": 0.16,
        "cuts": [
            {"frac": (0.00, 0.35), "scene": "popcorn_date", "trans": "whip_left", "sfx": "pop_double"},
            {"frac": (0.35, 0.68), "scene": "midnight_chime", "trans": "flash", "sfx": "bell_boom"},
            {"frac": (0.68, 1.00), "scene": "couple_run_home", "trans": "whip_left", "sfx": "whoosh_fast"},
        ],
    },
    {
        "id": 7,
        "text": "Còn hội cú đêm thì bó tay luôn: nằm lướt điện thoại tí thôi rồi ngủ, ngẩng đầu lên đã thấy Mặt Trời mọc ngoài cửa sổ!",
        "words": ["HỘI", "CÚ", "ĐÊM", "BÓ", "TAY:", "LƯỚT", "TÍ", "THÔI", "RỒI", "NGỦ,", "NGẨNG", "LÊN", "ĐÃ", "SÁNG", "TRƯNG!"],
        "emph": {"CÚ": "gold", "ĐÊM": "gold", "NGỦ,": "gold", "SÁNG": "red", "TRƯNG!": "red"},
        "pause": 0.18,
        "cuts": [
            {"frac": (0.00, 0.34), "scene": "tiktok_bed_glow", "trans": "cut", "sfx": "pop_double"},
            {"frac": (0.34, 0.66), "scene": "scroll_one_more", "trans": "zoom_in", "sfx": "tick_burst"},
            {"frac": (0.66, 1.00), "scene": "sunrise_rooster", "trans": "flash", "sfx": "rooster"},
        ],
    },
    {
        "id": 8,
        "text": "Nhưng nghĩ kỹ cũng có điểm hay: một năm giờ có tới bảy trăm ba mươi ngày, tức là cuối tuần cũng quay lại nhanh gấp đôi!",
        "words": ["NHƯNG", "1", "NĂM", "CÓ", "TỚI", "730", "NGÀY,", "CUỐI", "TUẦN", "QUAY", "LẠI", "NHANH", "GẤP", "ĐÔI!"],
        "emph": {"730": "gold", "NGÀY,": "gold", "CUỐI": "gold", "TUẦN": "gold", "ĐÔI!": "red"},
        "pause": 0.18,
        "cuts": [
            {"frac": (0.00, 0.36), "scene": "calendar_730_days", "trans": "whip_up", "sfx": "flip_fast"},
            {"frac": (0.36, 0.70), "scene": "weekend_2x_party", "trans": "zoom_in", "sfx": "pop_burst"},
            {"frac": (0.70, 1.00), "scene": "confetti_dance", "trans": "cut", "sfx": "ding"},
        ],
    },
    {
        "id": 9,
        "text": "Thôi, hai mươi bốn tiếng còn chẳng đủ sống! Gửi ngay cho đứa bạn hay kêu ước gì ngày có bốn mươi tám tiếng xem nhé!",
        "words": ["24", "TIẾNG", "CÒN", "CHẲNG", "ĐỦ!", "GỬI", "NGAY", "ĐỨA", "BẠN", "HAY", "KÊU", "THIẾU", "48", "TIẾNG", "NHÉ!"],
        "emph": {"24": "gold", "48": "red", "TIẾNG": "red"},
        "pause": 0.80,
        "cuts": [
            {"frac": (0.00, 0.44), "scene": "hug_clock_24h", "trans": "whip_left", "sfx": "boing_hit"},
            {"frac": (0.44, 1.00), "scene": "collage_cta_12h", "trans": "zoom_out", "sfx": "whoosh_wide"},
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


def karplus(freq, dur, bright=0.65, rng=None):
    n = int(dur * SR)
    period = max(2, int(round(SR / freq)))
    exc = rng.uniform(-1.0, 1.0, period)
    b, a = butter(2, min(0.45, (freq * (2.4 + 3.0 * bright)) / (SR / 2)), btype="low")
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
    return (out * np.exp(-np.linspace(0, 4.4, n))).astype(np.float32)


def marimba(freq, dur=0.35):
    t = np.arange(int(dur * SR)) / SR
    sig = (
        np.sin(2 * np.pi * freq * t) * np.exp(-t * 9.5)
        + 0.30 * np.sin(2 * np.pi * freq * 3.98 * t) * np.exp(-t * 28.0)
    )
    sig[: int(0.002 * SR)] *= np.linspace(0, 1, int(0.002 * SR))
    return sig.astype(np.float32)


def kick(dur=0.18):
    t = np.arange(int(dur * SR)) / SR
    f = 145.0 * np.exp(-t * 36.0) + 50.0
    return (np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 16.0)).astype(np.float32)


def rim(rng):
    t = np.arange(int(0.045 * SR)) / SR
    b, a = butter(2, [1400 / (SR / 2), 4800 / (SR / 2)], btype="band")
    return (lfilter(b, a, rng.normal(0, 1, len(t))) * np.exp(-t * 85.0) + 0.35 * np.sin(2 * np.pi * 1950 * t) * np.exp(-t * 120.0)).astype(np.float32)


def whoosh(rng, dur=0.22, lo=240, hi=2800):
    n = int(dur * SR)
    b, a = butter(2, [lo / (SR / 2), hi / (SR / 2)], btype="band")
    return (lfilter(b, a, rng.normal(0, 1, n)) * (np.sin(np.pi * np.linspace(0, 1, n)) ** 1.5)).astype(np.float32)


def click(rng, pitch=1.0):
    t = np.arange(int(0.042 * SR)) / SR
    b, a = butter(2, [950 * pitch / (SR / 2), 4600 * pitch / (SR / 2)], btype="band")
    return (lfilter(b, a, rng.normal(0, 1, len(t))) * np.exp(-t * 95.0) + 0.42 * np.sin(2 * np.pi * 480 * pitch * t) * np.exp(-t * 115.0)).astype(np.float32)


def bell(freq=1480.0, dur=0.80):
    t = np.arange(int(dur * SR)) / SR
    sig = 0.85 * np.sin(2 * np.pi * freq * t) * np.exp(-t * 4.2) + 0.28 * np.sin(2 * np.pi * freq * 2.003 * t) * np.exp(-t * 7.0)
    sig[: int(0.003 * SR)] *= np.linspace(0, 1, int(0.003 * SR))
    return sig.astype(np.float32)


def pop_sfx(freq=660):
    t = np.arange(int(0.08 * SR)) / SR
    f = freq * np.exp(-t * 28.0) + 190.0
    return (np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 38.0)).astype(np.float32)


def alarm_ring(dur=0.42):
    t = np.arange(int(dur * SR)) / SR
    mod = (np.sin(2 * np.pi * 16.0 * t) > 0).astype(np.float32)
    sig = (np.sin(2 * np.pi * 1760 * t) + 0.5 * np.sin(2 * np.pi * 2640 * t)) * mod * np.exp(-t * 2.2)
    return (sig * 0.45).astype(np.float32)


def scooter_honk(dur=0.22):
    t = np.arange(int(dur * SR)) / SR
    sig = np.tanh((np.sin(2 * np.pi * 430 * t) + 0.6 * np.sin(2 * np.pi * 860 * t) + 0.4 * np.sin(2 * np.pi * 1290 * t)) * 1.8)
    env = np.sin(np.pi * np.linspace(0, 1, len(t))) ** 0.4
    return (sig * env * 0.35).astype(np.float32)


def door_knock(rng):
    t = np.arange(int(0.09 * SR)) / SR
    f = 220.0 * np.exp(-t * 32.0) + 95.0
    sig = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 28.0)
    b, a = butter(2, [350 / (SR / 2), 1600 / (SR / 2)], btype="band")
    sig += 0.35 * lfilter(b, a, rng.normal(0, 1, len(t))) * np.exp(-t * 45.0)
    return sig.astype(np.float32)


def rooster_chirp(dur=0.55):
    t = np.arange(int(dur * SR)) / SR
    # Playful rising-falling cartoon morning chime/crow
    f = 780 + 520 * np.sin(np.pi * t / dur) + 120 * np.sin(2 * np.pi * 14 * t)
    sig = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * t / dur) ** 0.5
    return (sig * 0.35).astype(np.float32)


def add_st(buf, sig, t_sec, gain=1.0, pan=0.0):
    idx = int(t_sec * SR)
    if idx < 0 or idx >= len(buf):
        return
    end = min(len(buf), idx + len(sig))
    seg = sig[: end - idx] * gain
    buf[idx:end, 0] += seg * np.sqrt(0.5 * (1 - pan))
    buf[idx:end, 1] += seg * np.sqrt(0.5 * (1 + pan))


def reverb(st, wet=0.20):
    rev = np.zeros_like(st)
    for i, (ms, g) in enumerate([(23, 0.28), (39, 0.20), (57, 0.14), (83, 0.10)]):
        d = int(ms * SR / 1000)
        if d < len(st):
            if i % 2 == 0:
                rev[d:, 0] += st[:-d, 0] * g
                rev[d:, 1] += st[:-d, 1] * (g * 0.85)
            else:
                rev[d:, 0] += st[:-d, 1] * (g * 0.85)
                rev[d:, 1] += st[:-d, 0] * g
    b, a = butter(2, 4400 / (SR / 2), btype="low")
    rev[:, 0] = lfilter(b, a, rev[:, 0])
    rev[:, 1] = lfilter(b, a, rev[:, 1])
    return st * (1 - wet * 0.3) + rev * wet


async def main():
    seg_wavs = []
    for seg in SENTENCES:
        wav_path = BUILD / f"hai_seg_{seg['id']:02d}.wav"
        if not (wav_path.exists() and wav_path.stat().st_size > 8000):
            mp3_path = BUILD / f"hai_seg_{seg['id']:02d}.mp3"
            for att in range(5):
                try:
                    comm = edge_tts.Communicate(seg["text"], VOICE, rate=RATE, pitch=PITCH)
                    await comm.save(str(mp3_path))
                    if mp3_path.stat().st_size > 1000:
                        break
                except Exception as e:
                    print(f"Retry seg {seg['id']} (attempt {att+1}): {e}")
                    await asyncio.sleep(1.5)
            subprocess.run(
                [
                    "ffmpeg", "-y", "-i", str(mp3_path),
                    "-af", "silenceremove=start_periods=1:start_silence=0.03:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_silence=0.05:start_threshold=-45dB,areverse",
                    "-ar", str(SR), "-ac", "1", str(wav_path),
                ],
                check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
            )
            await asyncio.sleep(0.35)
        fast_path = BUILD / f"hai_fast_{seg['id']:02d}.wav"
        subprocess.run(
            ["ffmpeg", "-y", "-i", str(wav_path), "-af", "atempo=1.15", "-ar", str(SR), "-ac", "1", str(fast_path)],
            check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
        )
        seg_wavs.append((seg, fast_path, probe_dur(fast_path)))

    cursor = 0.16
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
    print(f"12H Comedy Timeline: {len(cuts)} cuts in {total_dur:.2f}s (avg {total_dur/len(cuts):.2f}s/cut, {len(cuts)/(total_dur/60):.1f} cuts/min)")

    n_samples = int(total_dur * SR)
    voice = np.zeros(n_samples, dtype=np.float32)
    for st, wp in voice_parts:
        _, raw = wavfile.read(wp)
        arr = raw.astype(np.float32) / 32768.0
        idx = int(st * SR)
        end = min(n_samples, idx + len(arr))
        voice[idx:end] += arr[: end - idx]
    voice *= 0.78 / (np.max(np.abs(voice)) + 1e-9)
    b_hp, a_hp = butter(2, 85 / (SR / 2), btype="high")
    voice = lfilter(b_hp, a_hp, voice).astype(np.float32)

    # Bouncy F-major comedy-editorial BGM (132 BPM: F - C - Dm - Bb)
    rng = np.random.default_rng(4512)
    bgm = np.zeros((n_samples, 2), dtype=np.float32)
    eighth = (60.0 / 132.0) / 2.0
    chords = [
        (41, [57, 60, 65, 69]),  # F
        (48, [60, 64, 67, 72]),  # C
        (50, [57, 62, 65, 69]),  # Dm
        (46, [58, 62, 65, 70]),  # Bb
    ]
    step = 0
    while step * eighth < total_dur - 0.5:
        t = step * eighth
        bar = (step // 8) % 4
        sub = step % 8
        bm, triad = chords[bar]
        inten = 0.80 if t < 4.0 else (1.0 if t < total_dur - 2.2 else 0.78)
        if sub in (0, 3, 4):
            add_st(bgm, karplus(midi_to_hz(bm if sub != 4 else bm + 7), 0.45, 0.50, rng), t, 0.21 * inten, -0.1)
        if sub in (0, 2, 3, 5, 6):
            nm = triad[(sub + bar) % len(triad)] + (12 if sub in (3, 6) else 0)
            add_st(bgm, karplus(midi_to_hz(nm), 0.32, 0.75, rng), t, 0.12 * inten, 0.28 if sub % 2 == 0 else -0.25)
        if sub in (1, 3, 5, 7) and t >= 0.7:
            add_st(bgm, marimba(midi_to_hz(triad[(sub // 2) % len(triad)] + 12), 0.32), t, 0.095 * inten, 0.32 if sub in (1, 5) else -0.32)
        if 1.6 <= t < total_dur - 1.0:
            if sub in (0, 4):
                add_st(bgm, kick(), t, 0.17 * inten, 0.0)
            if sub in (2, 6):
                add_st(bgm, rim(rng), t, 0.11 * inten, 0.15)
        step += 1
    for i, nm in enumerate([41, 57, 60, 65, 72]):
        add_st(bgm, karplus(midi_to_hz(nm), 1.2, 0.65, rng), max(0.0, total_dur - 1.2) + i * 0.03, 0.15, (i - 2) * 0.2)
    bgm = reverb(bgm, 0.22)
    bgm[: int(0.18 * SR)] *= np.linspace(0, 1, int(0.18 * SR))[:, None]
    bgm[-int(0.8 * SR) :] *= np.linspace(1, 0, int(0.8 * SR))[:, None]

    # Comedy foley SFX synced to every single cut!
    sfx = np.zeros((n_samples, 2), dtype=np.float32)
    for c in cuts:
        t0, dur = c["start"], c["end"] - c["start"]
        kind = c["sfx"]
        if c["trans"].startswith("whip"):
            add_st(sfx, whoosh(rng, 0.20, 240, 2800), max(0.0, t0 - 0.05), 0.28, 0.15)
        elif c["trans"] == "zoom_in":
            add_st(sfx, whoosh(rng, 0.16, 320, 2600), max(0.0, t0 - 0.04), 0.20, 0.0)

        if kind == "alarm":
            add_st(sfx, alarm_ring(0.45), t0 + 0.08, 0.35, 0.0)
        elif kind == "tick_burst":
            for k in range(8):
                add_st(sfx, click(rng, 1.1 + k * 0.06), t0 + k * (dur / 9), 0.20, 0.0)
        elif kind == "boing_hit":
            add_st(sfx, pop_sfx(520), t0 + 0.06, 0.32, 0.0)
            add_st(sfx, kick(0.20), t0 + 0.06, 0.30, 0.0)
        elif kind == "honk":
            add_st(sfx, scooter_honk(0.20), t0 + 0.14, 0.28, -0.25)
            add_st(sfx, scooter_honk(0.18), t0 + 0.44, 0.26, 0.25)
        elif kind == "chat_ping":
            add_st(sfx, bell(1568.0, 0.35), t0 + 0.10, 0.24, -0.15)
            add_st(sfx, bell(1975.0, 0.35), t0 + 0.32, 0.24, 0.15)
        elif kind == "type_fast":
            for k in range(12):
                add_st(sfx, click(rng, rng.uniform(1.1, 1.45)), t0 + 0.04 + k * (dur / 13), 0.22, rng.uniform(-0.2, 0.2))
        elif kind == "knock":
            for k in range(3):
                add_st(sfx, door_knock(rng), t0 + 0.12 + k * 0.18, 0.45, 0.0)
        elif kind == "rooster":
            add_st(sfx, rooster_chirp(0.55), t0 + 0.12, 0.34, 0.0)
        elif kind == "flip_fast":
            for k in range(10):
                add_st(sfx, click(rng, rng.uniform(0.95, 1.3)), t0 + 0.05 + k * (dur / 11), 0.22, rng.uniform(-0.2, 0.2))
        elif kind == "whoosh_fast":
            add_st(sfx, whoosh(rng, 0.28, 300, 3200), t0 + 0.04, 0.25, 0.0)
        elif kind == "ding":
            add_st(sfx, bell(1480.0, 0.60), t0 + 0.08, 0.18, 0.1)
        elif kind == "hit":
            add_st(sfx, kick(0.24), t0 + 0.06, 0.34, 0.0)
            add_st(sfx, click(rng, 0.8), t0 + 0.06, 0.22, 0.0)
        elif kind == "pop_double":
            add_st(sfx, pop_sfx(600), t0 + 0.10, 0.26, -0.2)
            add_st(sfx, pop_sfx(780), t0 + 0.42, 0.26, 0.2)
        elif kind == "pop_burst":
            for k in range(6):
                add_st(sfx, pop_sfx(540 + k * 80), t0 + 0.06 + k * 0.09, 0.22, rng.uniform(-0.35, 0.35))
        elif kind == "bell_boom":
            add_st(sfx, bell(1318.5, 1.0), t0 + 0.18, 0.26, 0.0)
            add_st(sfx, kick(0.30), t0 + 0.18, 0.32, 0.0)
        elif kind == "whoosh_wide":
            add_st(sfx, whoosh(rng, 0.42, 140, 1600), t0, 0.28, 0.0)

    sfx = reverb(sfx, 0.14)

    env_w = int(0.16 * SR)
    v_env = np.convolve(np.abs(voice), np.ones(env_w) / env_w, mode="same")
    duck = np.clip(1.0 - np.clip(v_env * 8.5, 0, 1) * 0.56, 0.44, 1.0)[:, None]

    master = np.zeros((n_samples, 2), dtype=np.float32)
    master[:, 0] = voice * 0.94 + bgm[:, 0] * duck[:, 0] * 0.62 + sfx[:, 0] * 0.74
    master[:, 1] = voice * 0.94 + bgm[:, 1] * duck[:, 0] * 0.62 + sfx[:, 1] * 0.74
    master = np.tanh(master * 1.15) * 0.92

    wavfile.write(BUILD / "audio_12h_hai.wav", SR, (master * 32767).astype(np.int16))
    tl = {
        "fps": FPS,
        "width": 1080,
        "height": 1920,
        "duration": total_dur,
        "total_frames": total_frames,
        "cuts": cuts,
        "captions": captions,
    }
    (BUILD / "timeline_12h_hai.json").write_text(json.dumps(tl, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"Saved v2d_12h/build/audio_12h_hai.wav & timeline_12h_hai.json ({total_frames} frames @ 1080x1920)")


if __name__ == "__main__":
    asyncio.run(main())
