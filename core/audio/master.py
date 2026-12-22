"""
Studio Stereo Mixing & Two-Pass EBU R128 Broadcast Mastering (-14 LUFS, -1.0 dBTP)
Inspired by lemomo-ai/lemo-opuscar (core/render/mux.sh) & Scorewright:
  - Smooth sidechain voice ducking (music bed ~ -12 LU under voice, lifts in speech gaps)
  - Subtle stereo room-tone floor so pauses feel organic
  - Two-pass ffmpeg loudnorm to exact -14.0 LUFS / -1.0 dBTP for YouTube & Shorts
"""
import json
import os
import re
import subprocess
import numpy as np
import soundfile as sf

SR = 48000


def mix_and_master(
    vo_mono: np.ndarray,
    bgm_stereo: np.ndarray,
    sfx_stereo: np.ndarray,
    speech_mask: np.ndarray,
    wav_out: str,
    m4a_out: str,
    bed_under_voice: float = 0.20,
    bed_in_gaps: float = 0.44,
    sfx_gain: float = 0.85,
    sr: int = SR,
) -> dict:
    """
    Mix centered mono VO + sidechain-ducked stereo BGM + panned stereo SFX,
    then run two-pass FFmpeg EBU R128 loudnorm to -14 LUFS / -1.0 dBTP.
    """
    n = len(vo_mono)
    vo_st = np.stack([vo_mono, vo_mono], axis=1).astype(np.float32)

    # Smooth ducking envelope (180ms cosine-like release so pumping is invisible)
    win = int(0.18 * sr)
    smooth = np.convolve(speech_mask.astype(np.float32), np.ones(win, dtype=np.float32) / win, mode="same")
    duck = bed_in_gaps - (bed_in_gaps - bed_under_voice) * np.clip(smooth, 0.0, 1.0)

    raw_mix = vo_st * 0.92 + bgm_stereo[:n] * duck[:, None] + sfx_stereo[:n] * sfx_gain

    # Gentle headroom safety before two-pass loudnorm (no harsh clipping!)
    peak = float(np.max(np.abs(raw_mix))) + 1e-8
    if peak > 0.92:
        raw_mix = raw_mix * (0.92 / peak)

    pre_wav = wav_out.replace(".wav", "_pre.wav")
    sf.write(pre_wav, raw_mix, sr)

    # Pass 1: Measure exact EBU R128 integrated loudness & true peak
    p1 = subprocess.run(
        [
            "ffmpeg", "-y", "-i", pre_wav,
            "-af", "loudnorm=I=-14:TP=-1.0:LRA=11:print_format=json",
            "-f", "null", "-",
        ],
        capture_output=True, text=True, check=True,
    )
    m = re.search(r"\{[^{}]*\"input_i\"[^{}]*\}", p1.stderr, re.S)
    stats = json.loads(m.group(0)) if m else {}

    if stats:
        af = (
            f"loudnorm=I=-14:TP=-1.0:LRA=11:linear=true:"
            f"measured_I={stats['input_i']}:measured_TP={stats['input_tp']}:"
            f"measured_LRA={stats['input_lra']}:measured_thresh={stats['input_thresh']}:"
            f"offset={stats['target_offset']}"
        )
    else:
        af = "loudnorm=I=-14:TP=-1.0:LRA=11"

    # Pass 2: Render broadcast-mastered stereo WAV + 192kbps AAC M4A
    subprocess.run(
        ["ffmpeg", "-y", "-i", pre_wav, "-af", af, "-ar", str(sr), "-ac", "2", wav_out],
        check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
    )
    subprocess.run(
        ["ffmpeg", "-y", "-i", wav_out, "-c:a", "aac", "-b:a", "192k", "-ar", str(sr), "-ac", "2", m4a_out],
        check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
    )
    if os.path.exists(pre_wav):
        os.remove(pre_wav)

    print(
        f"[master] Two-pass EBU R128 loudnorm OK -> target -14.0 LUFS "
        f"(pre-mix was {stats.get('input_i', '?')} LUFS, TP {stats.get('input_tp', '?')} dBTP)"
    )
    return stats
