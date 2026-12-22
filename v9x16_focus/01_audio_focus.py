#!/usr/bin/env python3
"""
Step 1: 30s Vertical (9:16) Studio Audio Pipeline
  - VieNeu-TTS v3 Turbo (48 kHz, voice: Hải Đăng)
  - Multi-Mood 30s Kurzgesagt BGM Arc: Bright Major -> Tense Minor -> Calm Uplifting
  - Frame-Accurate SFX synced to exact animation timestamps
"""
import json
import math
import os
import subprocess
import time
import numpy as np
import soundfile as sf
from vieneu import Vieneu

ROOT = os.path.dirname(os.path.abspath(__file__))
BUILD = os.path.join(ROOT, "build")
VO_DIR = os.path.join(BUILD, "vo_clips")
os.makedirs(VO_DIR, exist_ok=True)

SR = 48000

# 10 ultra-tight beats (~30s total) passing the Mute Test (~2.8s/beat)
# (id, scene, sub, mood, pause_after, text)
SCRIPT = [
    ("f01", "phone_hook",    0, "bright",  0.12, "Bạn định lướt năm phút thôi, sao ngoảnh đi ngoảnh lại đã mất cả tiếng?"),
    ("f02", "slot_brain",    0, "bright",  0.10, "Vì mỗi cú vuốt video ngắn thực chất là một lần giật cần máy đánh bạc trong não bạn!"),
    ("f03", "slot_brain",    1, "bright",  0.12, "Cứ ba giây lại có một cú kích thích mới, não bạn ngập trong đô-pa-min siêu rẻ."),
    ("f04", "neural_rush",   0, "tense",   0.12, "Nghe thì sướng, nhưng cái giá phải trả là ngưỡng chán của não bị đẩy lên cực cao."),
    ("f05", "overload",      0, "tense",   0.15, "Ngưỡng kích thích bật vọt gấp mười lần bình thường!"),
    ("f06", "boring_book",   0, "tense",   0.12, "Đến lúc bạn mở sách hay ngồi làm việc, não chờ ba mươi giây không thấy gì nổ..."),
    ("f07", "boring_book",   1, "tense",   0.18, "...là nó bấm nút báo động đòi bỏ cuộc ngay lập tức!"),
    ("f08", "kinetic_truth", 0, "uplift",  0.18, "Bạn không hề lười. Não bạn chỉ đang bị nghiện tốc độ thôi."),
    ("f09", "morning_reset", 0, "uplift",  0.12, "Thử cất điện thoại hai mươi phút mỗi sáng để ri-sét não lại..."),
    ("f10", "morning_reset", 1, "uplift",  0.45, "...bạn sẽ bất ngờ khi thấy sự tập trung quay trở lại đấy!"),
]

# Exact frame-synced SFX offsets (seconds after cut.start) matching engine_focus.js
SFX_EVENTS = {
    "f01": [("whoosh", 0.35), ("whoosh", 1.10), ("whoosh", 2.15)],
    "f02": [("boing", 0.25), ("pop", 0.90), ("pop", 1.15), ("ding", 1.40)],
    "f03": [("coin", 0.15), ("coin", 0.65), ("coin", 1.15)],
    "f04": [("whoosh", 0.05), ("zap", 0.85)],
    "f05": [("boom", 0.15), ("zap", 0.70)],
    "f06": [("whoosh", 0.05)],
    "f07": [("boom", 0.35), ("boing", 0.42)],
    "f08": [("chime", 0.10)],
    "f09": [("pop", 0.20)],
    "f10": [("chime", 0.25)],
}


def make_sfx(kind: str, sr: int = SR) -> np.ndarray:
    rng = np.random.default_rng(abs(hash(kind)) % 100000)
    if kind == "whoosh":
        dur = 0.22
        t = np.linspace(0, dur, int(sr * dur), endpoint=False)
        noise = rng.standard_normal(len(t))
        k = np.hanning(27); k /= k.sum()
        smooth = np.convolve(noise, k, mode="same")
        env = np.sin(np.pi * t / dur) ** 1.5
        return (0.14 * env * smooth * 2.0).astype(np.float32)
    elif kind == "pop":
        dur = 0.10
        t = np.linspace(0, dur, int(sr * dur), endpoint=False)
        f = 340 + 720 * np.exp(-t * 42)
        env = np.exp(-t * 36) * np.minimum(1.0, t / 0.004)
        return (0.20 * env * np.sin(2 * np.pi * np.cumsum(f) / sr)).astype(np.float32)
    elif kind in ("coin", "ding"):
        dur = 0.30
        t = np.linspace(0, dur, int(sr * dur), endpoint=False)
        env = np.exp(-t * 11.0) * np.minimum(1.0, t / 0.005)
        f1 = 1046.5 if kind == "coin" else 880.0
        f2 = 1318.5 if kind == "coin" else 1320.0
        sig = np.where(t < 0.06, np.sin(2 * np.pi * f1 * t), np.sin(2 * np.pi * f2 * t))
        return (0.16 * env * (sig + 0.3 * np.sin(4 * np.pi * f2 * t))).astype(np.float32)
    elif kind == "chime":
        dur = 0.65
        t = np.linspace(0, dur, int(sr * dur), endpoint=False)
        env = np.exp(-t * 4.5) * np.minimum(1.0, t / 0.01)
        sig = (np.sin(2 * np.pi * 523.25 * t)
               + 0.7 * np.sin(2 * np.pi * 659.25 * t)
               + 0.55 * np.sin(2 * np.pi * 783.99 * t)
               + 0.35 * np.sin(2 * np.pi * 1046.5 * t))
        return (0.12 * env * sig).astype(np.float32)
    elif kind == "boom":
        dur = 0.42
        t = np.linspace(0, dur, int(sr * dur), endpoint=False)
        f = 135 * np.exp(-t * 7.5) + 38
        env = np.exp(-t * 6.8) * np.minimum(1.0, t / 0.006)
        return (0.28 * env * np.sin(2 * np.pi * np.cumsum(f) / sr)).astype(np.float32)
    elif kind == "zap":
        dur = 0.18
        t = np.linspace(0, dur, int(sr * dur), endpoint=False)
        f = 1150 - 800 * (t / dur) + 180 * np.sin(2 * np.pi * 60 * t)
        env = np.exp(-t * 13) * np.minimum(1.0, t / 0.004)
        return (0.14 * env * np.tanh(2.4 * np.sin(2 * np.pi * np.cumsum(f) / sr))).astype(np.float32)
    elif kind == "boing":
        dur = 0.28
        t = np.linspace(0, dur, int(sr * dur), endpoint=False)
        f = 240 + 280 * np.sin(2 * np.pi * 14 * t) * np.exp(-t * 6) + 140 * (t / dur)
        env = np.exp(-t * 8.0) * np.minimum(1.0, t / 0.006)
        return (0.19 * env * np.sin(2 * np.pi * np.cumsum(f) / sr)).astype(np.float32)
    return np.zeros(int(sr * 0.1), dtype=np.float32)


def compose_multimood_bgm(total_dur: float, mood_spans: list, sr: int = SR) -> np.ndarray:
    """
    Kurzgesagt-style 3-Act Multi-Mood BGM (NEVER a monotonous loop!):
      - 'bright': Playful C Major marimba groove (118 BPM)
      - 'tense':  Dramatic A Minor low sub-bass pulse + staccato minor tension
      - 'uplift': Warm peaceful F -> G -> C Major swelling synth chords
    """
    n_samples = int(math.ceil(total_dur * sr))
    bgm = np.zeros(n_samples, dtype=np.float32)

    def mood_at(sec: float) -> str:
        for s0, s1, m in mood_spans:
            if s0 <= sec < s1:
                return m
        return mood_spans[-1][2]

    bpm = 118.0
    beat_dur = 60.0 / bpm
    step_dur = beat_dur / 2.0

    # Chords by mood
    mood_chords = {
        "bright": [
            [261.63, 329.63, 392.00, 523.25],  # C
            [196.00, 246.94, 293.66, 392.00],  # G
            [220.00, 261.63, 329.63, 440.00],  # Am
            [174.61, 220.00, 261.63, 349.23],  # F
        ],
        "tense": [
            [220.00, 261.63, 329.63, 415.30],  # Am(maj7) tension
            [164.81, 207.65, 246.94, 329.63],  # E7 tension
            [174.61, 220.00, 261.63, 329.63],  # Fmaj7 dark
            [146.83, 174.61, 220.00, 293.66],  # Dm
        ],
        "uplift": [
            [174.61, 220.00, 261.63, 349.23],  # F
            [196.00, 246.94, 293.66, 392.00],  # G
            [261.63, 329.63, 392.00, 523.25],  # C
            [261.63, 329.63, 392.00, 523.25],  # C resolve
        ],
    }

    bar_dur = beat_dur * 4.0
    n_bars = int(math.ceil(total_dur / bar_dur))
    for b in range(n_bars):
        t_mid = (b + 0.5) * bar_dur
        m = mood_at(t_mid)
        freqs = mood_chords[m][b % 4]
        s0 = int(b * bar_dur * sr)
        s1 = min(n_samples, int((b + 1) * bar_dur * sr))
        if s1 <= s0:
            break
        lt = np.arange(s1 - s0, dtype=np.float32) / sr
        env = np.minimum(1.0, lt / 0.20) * np.minimum(1.0, (bar_dur - lt) / 0.20)
        pad = np.zeros(s1 - s0, dtype=np.float32)
        for f in freqs[:3]:
            pad += np.sin(2 * np.pi * f * lt)
        bass_gain = 1.45 if m == "tense" else 0.85
        pad += bass_gain * np.sin(2 * np.pi * (freqs[0] * 0.5) * lt)
        gain = 0.042 if m == "uplift" else (0.036 if m == "tense" else 0.030)
        bgm[s0:s1] += gain * env * pad

    # Eighth-note rhythmic layer adapts to mood!
    n_steps = int(math.ceil(total_dur / step_dur))
    pl_len = int(0.24 * sr)
    pl_t = np.arange(pl_len, dtype=np.float32) / sr
    pl_env = np.exp(-pl_t * 13.0) * np.minimum(1.0, pl_t / 0.004)
    arp = [0, 1, 2, 3, 2, 1, 3, 2]
    for st in range(n_steps):
        sec = st * step_dur
        m = mood_at(sec)
        freqs = mood_chords[m][(st // 8) % 4]
        s0 = int(sec * sr)
        s1 = min(n_samples, s0 + pl_len)
        ln = s1 - s0
        if ln <= 0:
            break
        if m == "bright":
            nf = freqs[arp[st % 8]] * 2.0
            pluck = (np.sin(2 * np.pi * nf * pl_t[:ln]) + 0.25 * np.sin(4 * np.pi * nf * pl_t[:ln])) * pl_env[:ln]
            bgm[s0:s1] += 0.046 * pluck
        elif m == "tense":
            # Urgent low ticking pulse
            nf = freqs[0] * (1.0 if st % 2 == 0 else 1.5)
            tick = np.sin(2 * np.pi * nf * pl_t[:ln]) * np.exp(-pl_t[:ln] * 22.0)
            bgm[s0:s1] += 0.042 * tick
        else:
            # Gentle sparkling bell arpeggio on beats
            if st % 2 == 0:
                nf = freqs[arp[(st // 2) % 8]] * 2.0
                bell = np.sin(2 * np.pi * nf * pl_t[:ln]) * np.exp(-pl_t[:ln] * 8.0)
                bgm[s0:s1] += 0.035 * bell

    fi = min(n_samples, int(0.6 * sr))
    fo = min(n_samples, int(1.2 * sr))
    bgm[:fi] *= np.linspace(0, 1, fi, dtype=np.float32)
    bgm[-fo:] *= np.linspace(1, 0, fo, dtype=np.float32)
    return bgm


def main():
    t0 = time.time()
    tts = None
    sr = SR

    clips = []
    timeline = []
    mood_spans = []
    cursor = 0.20

    for i, (cid, scene, sub, mood, pause_after, text) in enumerate(SCRIPT, 1):
        clip_path = os.path.join(VO_DIR, f"{cid}.wav")
        if os.path.exists(clip_path):
            wav, _ = sf.read(clip_path, dtype="float32")
            if wav.ndim > 1:
                wav = wav.mean(axis=1)
        else:
            if tts is None:
                print("[audio] Loading VieNeu-TTS v3 Turbo (48 kHz, Hải Đăng)...")
                tts = Vieneu()
                sr = getattr(tts, "sample_rate", SR)
            ts = time.time()
            wav = tts.infer(text, voice="Hải Đăng")
            wav = np.asarray(wav, dtype=np.float32).flatten()
            amp = np.abs(wav)
            nz = np.where(amp > 0.008)[0]
            if len(nz) > 0:
                wav = wav[max(0, nz[0] - int(0.025 * sr)):min(len(wav), nz[-1] + int(0.04 * sr))]
            wav = wav * (0.86 / (np.max(np.abs(wav)) + 1e-8))
            sf.write(clip_path, wav, sr)
            print(f"  [{i:02d}/{len(SCRIPT)}] {cid}: {len(wav)/sr:.2f}s in {time.time()-ts:.2f}s")

        dur = len(wav) / sr
        start = cursor
        end = start + dur + pause_after
        timeline.append({
            "id": cid, "scene": scene, "sub": sub, "mood": mood,
            "start": round(start, 3), "vo_end": round(start + dur, 3), "end": round(end, 3),
            "text": text,
        })
        mood_spans.append((start, end, mood))
        clips.append((cid, start, wav))
        cursor = end

    total_dur = cursor + 0.35
    print(f"[audio] Total duration: {total_dur:.2f}s across {len(timeline)} beats")

    n_samples = int(math.ceil(total_dur * sr))
    vo_track = np.zeros(n_samples, dtype=np.float32)
    sfx_track = np.zeros(n_samples, dtype=np.float32)
    duck_mask = np.zeros(n_samples, dtype=np.float32)

    sfx_cache = {}
    for cid, start, wav in clips:
        s0 = int(start * sr)
        s1 = min(n_samples, s0 + len(wav))
        vo_track[s0:s1] += wav[:s1 - s0]
        duck_mask[max(0, s0 - int(0.06 * sr)):min(n_samples, s1 + int(0.10 * sr))] = 1.0
        for sfx_name, offset in SFX_EVENTS.get(cid, []):
            if sfx_name not in sfx_cache:
                sfx_cache[sfx_name] = make_sfx(sfx_name, sr)
            sfx = sfx_cache[sfx_name]
            fx0 = max(0, int((start + offset) * sr))
            fx1 = min(n_samples, fx0 + len(sfx))
            if fx1 > fx0:
                sfx_track[fx0:fx1] += sfx[:fx1 - fx0] * 0.92

    win = int(0.16 * sr)
    smooth_speech = np.convolve(duck_mask, np.ones(win, dtype=np.float32) / win, mode="same")
    bgm_gain = 0.92 - 0.56 * np.clip(smooth_speech, 0.0, 1.0)
    bgm_track = compose_multimood_bgm(total_dur, mood_spans, sr) * bgm_gain

    mix = np.tanh((vo_track * 0.96 + bgm_track + sfx_track * 0.82) * 1.05) * 0.94

    wav_out = os.path.join(BUILD, "audio_focus_9x16.wav")
    m4a_out = os.path.join(BUILD, "audio_focus_9x16.m4a")
    tl_out = os.path.join(BUILD, "timeline_focus_9x16.json")

    sf.write(wav_out, mix, sr)
    subprocess.run(
        ["ffmpeg", "-y", "-i", wav_out, "-c:a", "aac", "-b:a", "192k", "-ar", "48000", m4a_out],
        check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
    )
    with open(tl_out, "w", encoding="utf-8") as f:
        json.dump({"duration": round(total_dur, 3), "fps": 30, "cuts": timeline}, f, ensure_ascii=False, indent=2)
    print(f"[audio] DONE in {time.time()-t0:.1f}s -> {m4a_out}")


if __name__ == "__main__":
    main()
