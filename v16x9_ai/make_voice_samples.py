#!/usr/bin/env python3
"""Generate playable audio showcase of 6 top VieNeu-TTS v3 Turbo voices."""
import os
import subprocess
import time
import numpy as np
import soundfile as sf
from vieneu import Vieneu

ROOT = os.path.dirname(os.path.abspath(__file__))
BUILD = os.path.join(ROOT, "build")
os.makedirs(BUILD, exist_ok=True)

SAMPLE_LINE = (
    "Năm 2026, các ông lớn Big Tech đang chi hẳn một nghìn tỷ đô "
    "để nuôi một bé AI siêu tham ăn điện, gấp ba phẩy năm lần chi phí đưa người lên Mặt Trăng!"
)

VOICES = [
    ("Thiện Minh", f"Số 1, giọng Thiện Minh. {SAMPLE_LINE}"),
    ("Adam bựa", f"Số 2, giọng Adam bựa. {SAMPLE_LINE}"),
    ("Hải Đăng", f"Số 3, giọng Hải Đăng. {SAMPLE_LINE}"),
    ("Thái Sơn", f"Số 4, giọng Thái Sơn, miền Nam. {SAMPLE_LINE}"),
    ("Quang Sơn", f"Số 5, giọng Quang Sơn, miền Trung. {SAMPLE_LINE}"),
    ("Trúc Ly", f"Số 6, giọng nữ Trúc Ly. {SAMPLE_LINE}"),
]

def make_chime(sr=48000, dur=0.28):
    t = np.linspace(0, dur, int(sr * dur), endpoint=False)
    env = np.exp(-t * 14.0) * np.minimum(1.0, t / 0.01)
    sig = 0.18 * env * (np.sin(2 * np.pi * 880 * t) + 0.5 * np.sin(2 * np.pi * 1320 * t))
    return sig.astype(np.float32)

def main():
    t0 = time.time()
    tts = Vieneu()
    sr = getattr(tts, "sample_rate", 48000)
    print(f"[samples] VieNeu loaded in {time.time() - t0:.2f}s (sr={sr})")

    chunks = []
    sil_short = np.zeros(int(sr * 0.35), dtype=np.float32)
    sil_gap = np.zeros(int(sr * 0.65), dtype=np.float32)
    chime = make_chime(sr)

    for idx, (vname, text) in enumerate(VOICES, 1):
        ts = time.time()
        wav = tts.infer(text, voice=vname)
        wav = np.asarray(wav, dtype=np.float32).flatten()
        peak = np.max(np.abs(wav)) + 1e-8
        wav = wav * (0.85 / peak)
        dur = len(wav) / sr
        print(f"  [{idx}/{len(VOICES)}] {vname}: {dur:.2f}s synthesized in {time.time() - ts:.2f}s")
        if idx > 1:
            chunks.append(sil_gap)
        chunks.append(chime)
        chunks.append(sil_short)
        chunks.append(wav)

    full = np.concatenate(chunks)
    wav_path = os.path.join(BUILD, "vieneu_voice_samples.wav")
    mp3_path = os.path.join(BUILD, "vieneu_voice_samples.mp3")
    sf.write(wav_path, full, sr)

    subprocess.run(
        ["ffmpeg", "-y", "-i", wav_path, "-codec:a", "libmp3lame", "-b:a", "192k", mp3_path],
        check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
    )
    print(f"[samples] Done in {time.time() - t0:.2f}s -> {mp3_path} ({len(full)/sr:.1f}s)")

if __name__ == "__main__":
    main()
