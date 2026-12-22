#!/usr/bin/env python3
"""
Step 1 (v2 Studio Audio Upgrade):
  - VieNeu-TTS v3 Turbo (48 kHz, Hải Đăng — cached clips)
  - Real-Instrument FluidSynth MIDI Multi-Mood BED (Rhodes, Marimba, Bass, Pad, Drums)
    with planned silence before punchline (`core/audio/score.py`)
  - True Stereo Panned Foley & Motion SFX with peak/end alignment (`core/audio/sfx.py`)
  - Two-Pass EBU R128 Broadcast Mastering to -14.0 LUFS / -1.0 dBTP (`core/audio/master.py`)
"""
import json
import math
import os
import sys
import time
import numpy as np
import soundfile as sf

ROOT = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.dirname(ROOT)
sys.path.insert(0, REPO)

from core.audio.sfx import SR, add as add_sfx_event, synth_sfx
from core.audio.score import render_multimood_bed
from core.audio.master import mix_and_master

BUILD = os.path.join(ROOT, "build")
VO_DIR = os.path.join(BUILD, "vo_clips")
os.makedirs(VO_DIR, exist_ok=True)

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

# Precision Stereo SFX Map: (sfx_kind, offset_sec, gain, pan)
# Alignments ('start' / 'peak' / 'end') are handled natively by core/audio/sfx.py!
SFX_EVENTS = {
    "f01": [
        ("swipe_whoosh", 0.35, 0.55, 0.0),
        ("swipe_whoosh", 1.10, 0.55, 0.0),
        ("swipe_whoosh", 2.15, 0.60, 0.0),
    ],
    "f02": [
        ("slot_lever",   0.25, 0.72,  0.45),  # Physical lever on right side!
        ("reel_stop",    0.90, 0.72, -0.35),  # Left reel locks
        ("reel_stop",    1.15, 0.72,  0.00),  # Center reel locks
        ("reel_stop",    1.40, 0.78,  0.35),  # Right reel locks
    ],
    "f03": [
        ("coin_cascade", 0.15, 0.72, -0.15),
        ("coin_cascade", 0.85, 0.68,  0.20),
    ],
    "f04": [
        ("electric_zap", 0.85, 0.48,  0.15),
    ],
    "f05": [
        ("riser",        0.15, 0.55,  0.00),  # Ends right on 10x overload slam!
        ("sub_hit",      0.15, 0.78,  0.00),
        ("electric_zap", 0.70, 0.52, -0.25),
    ],
    "f07": [
        ("alarm_slam",   0.35, 0.82,  0.00),  # Big red button slam!
    ],
    "f08": [
        ("bell_chime",   0.12, 0.65,  0.00),  # Warm truth reframe chime
    ],
    "f09": [
        ("ui_pop",       0.20, 0.58,  0.00),
    ],
    "f10": [
        ("bell_chime",   0.22, 0.80,  0.00),  # Golden lightbulb pop!
    ],
}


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
                from vieneu import Vieneu
                print("[audio] Loading VieNeu-TTS v3 Turbo (48 kHz, Hải Đăng)...")
                tts = Vieneu()
                sr = getattr(tts, "sample_rate", SR)
            wav = np.asarray(tts.infer(text, voice="Hải Đăng"), dtype=np.float32).flatten()
            nz = np.where(np.abs(wav) > 0.008)[0]
            if len(nz) > 0:
                wav = wav[max(0, nz[0] - int(0.025 * sr)):min(len(wav), nz[-1] + int(0.04 * sr))]
            wav = wav * (0.86 / (np.max(np.abs(wav)) + 1e-8))
            sf.write(clip_path, wav, sr)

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
    n_samples = int(math.ceil(total_dur * sr))
    vo_mono = np.zeros(n_samples, dtype=np.float32)
    sfx_stereo = np.zeros((n_samples, 2), dtype=np.float32)
    speech_mask = np.zeros(n_samples, dtype=np.float32)

    # Subtle continuous room-tone air bed (-34 LU)
    rt, _ = synth_sfx("room_tone", sr)
    for pos in range(0, n_samples, len(rt)):
        ln = min(len(rt), n_samples - pos)
        sfx_stereo[pos:pos + ln] += rt[:ln]

    sfx_cache = {}
    by_id = {c["id"]: c for c in timeline}
    for cid, start, wav in clips:
        s0 = int(start * sr)
        s1 = min(n_samples, s0 + len(wav))
        vo_mono[s0:s1] += wav[:s1 - s0]
        speech_mask[max(0, s0 - int(0.06 * sr)):min(n_samples, s1 + int(0.10 * sr))] = 1.0

        for kind, offset, gain, pan in SFX_EVENTS.get(cid, []):
            if kind not in sfx_cache:
                sfx_cache[kind] = synth_sfx(kind, sr)
            sound, align = sfx_cache[kind]
            add_sfx_event(sfx_stereo, sound, start + offset, gain=gain, pan=pan, align=align, sr=sr)

    # Render real-instrument FluidSynth multi-mood BED with planned brief silence on f08 punchline!
    silence_windows = []
    if "f08" in by_id:
        silence_windows.append((by_id["f08"]["start"] - 0.15, by_id["f08"]["start"] + 1.15))

    print("[score] Rendering real-instrument FluidSynth multi-mood BED (Rhodes + Marimba + Bass + Drums)...")
    bgm_stereo = render_multimood_bed(total_dur, mood_spans, bpm=116.0, silence_windows=silence_windows, sr=sr)

    wav_out = os.path.join(BUILD, "audio_focus_9x16.wav")
    m4a_out = os.path.join(BUILD, "audio_focus_9x16.m4a")
    tl_out = os.path.join(BUILD, "timeline_focus_9x16.json")

    mix_and_master(
        vo_mono, bgm_stereo, sfx_stereo, speech_mask,
        wav_out=wav_out, m4a_out=m4a_out,
        bed_under_voice=0.22, bed_in_gaps=0.46, sfx_gain=0.88, sr=sr,
    )

    with open(tl_out, "w", encoding="utf-8") as f:
        json.dump({"duration": round(total_dur, 3), "fps": 30, "cuts": timeline}, f, ensure_ascii=False, indent=2)

    print(f"[audio] Studio Audio Upgrade DONE in {time.time()-t0:.2f}s -> {m4a_out}")


if __name__ == "__main__":
    main()
