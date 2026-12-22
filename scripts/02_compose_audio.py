#!/usr/bin/env python3
"""Synthesize editorial pizzicato BGM (124 BPM, A minor) + mechanical foley SFX and mix with VO."""
import json
from pathlib import Path
import numpy as np
from scipy.io import wavfile
from scipy.signal import butter, filtfilt, lfilter

ROOT = Path(__file__).resolve().parent.parent
BUILD = ROOT / "build"
SR = 48000


def midi_to_hz(m: float) -> float:
    return 440.0 * (2.0 ** ((m - 69.0) / 12.0))


def karplus_pluck(freq: float, dur: float, brightness: float = 0.5, rng=None) -> np.ndarray:
    """Warm acoustic plucked string (pizzicato / upright bass) via Karplus-Strong."""
    if rng is None:
        rng = np.random.default_rng(42)
    n = int(dur * SR)
    period = max(2, int(round(SR / freq)))
    # Filtered noise burst for soft finger pluck (not harsh wire)
    exc = rng.uniform(-1.0, 1.0, period).astype(np.float64)
    b, a = butter(2, min(0.45, (freq * (2.2 + 3.0 * brightness)) / (SR / 2)), btype="low")
    exc = filtfilt(b, a, exc) if len(exc) > 12 else exc
    buf = exc.copy()
    out = np.zeros(n, dtype=np.float64)
    decay = 0.992 if freq < 200 else 0.988
    alpha = 0.35 + 0.35 * brightness
    prev = 0.0
    for i in range(n):
        idx = i % period
        val = buf[idx]
        out[i] = val
        nxt = decay * (alpha * val + (1.0 - alpha) * prev)
        prev = val
        buf[idx] = nxt
    # Fast gentle attack + smooth tail
    att = min(int(0.004 * SR), n)
    if att > 1:
        out[:att] *= np.linspace(0, 1, att)
    env = np.exp(-np.linspace(0, 4.5, n))
    return (out * env).astype(np.float32)


def marimba_hit(freq: float, dur: float = 0.45) -> np.ndarray:
    t = np.arange(int(dur * SR), dtype=np.float64) / SR
    sig = (
        1.0 * np.sin(2 * np.pi * freq * t) * np.exp(-t * 9.5)
        + 0.28 * np.sin(2 * np.pi * (freq * 3.98) * t) * np.exp(-t * 28.0)
        + 0.08 * np.sin(2 * np.pi * (freq * 9.2) * t) * np.exp(-t * 55.0)
    )
    att = int(0.002 * SR)
    sig[:att] *= np.linspace(0, 1, att)
    return sig.astype(np.float32)


def soft_kick(dur: float = 0.18) -> np.ndarray:
    t = np.arange(int(dur * SR), dtype=np.float64) / SR
    f = 135.0 * np.exp(-t * 36.0) + 46.0
    phase = 2 * np.pi * np.cumsum(f) / SR
    sig = np.sin(phase) * np.exp(-t * 16.0)
    return sig.astype(np.float32)


def rim_tick(rng, dur: float = 0.045) -> np.ndarray:
    t = np.arange(int(dur * SR), dtype=np.float64) / SR
    noise = rng.normal(0, 1, len(t))
    b, a = butter(2, [1400 / (SR / 2), 4800 / (SR / 2)], btype="band")
    sig = lfilter(b, a, noise) * np.exp(-t * 85.0)
    sig += 0.35 * np.sin(2 * np.pi * 1850 * t) * np.exp(-t * 120.0)
    return sig.astype(np.float32)


def sfx_whoosh(rng, dur: float = 0.35, low_hz: float = 180, high_hz: float = 1900) -> np.ndarray:
    n = int(dur * SR)
    t = np.linspace(0, 1, n)
    noise = rng.normal(0, 1, n)
    b, a = butter(2, [low_hz / (SR / 2), high_hz / (SR / 2)], btype="band")
    sig = lfilter(b, a, noise)
    env = np.sin(np.pi * t) ** 1.6
    return (sig * env).astype(np.float32)


def sfx_flap_click(rng, pitch_jitter: float = 1.0) -> np.ndarray:
    """Crisp Solari split-flap mechanical clack."""
    dur = 0.055
    t = np.arange(int(dur * SR), dtype=np.float64) / SR
    noise = rng.normal(0, 1, len(t))
    b, a = butter(2, [900 * pitch_jitter / (SR / 2), 4500 * pitch_jitter / (SR / 2)], btype="band")
    click = lfilter(b, a, noise) * np.exp(-t * 95.0)
    body = 0.4 * np.sin(2 * np.pi * (420 * pitch_jitter) * t) * np.exp(-t * 110.0)
    return (click + body).astype(np.float32)


def sfx_coin(rng, pitch_mult: float = 1.0) -> np.ndarray:
    dur = 0.28
    t = np.arange(int(dur * SR), dtype=np.float64) / SR
    modes = [2850, 4120, 5690, 7310]
    sig = np.zeros_like(t)
    for idx, f in enumerate(modes):
        sig += (0.55 / (idx + 1)) * np.sin(2 * np.pi * f * pitch_mult * t) * np.exp(-t * (14 + idx * 7))
    # Tiny metallic transient
    click = rng.normal(0, 0.25, len(t)) * np.exp(-t * 220.0)
    return (sig + click).astype(np.float32)


def sfx_hydraulic_stamp(rng) -> np.ndarray:
    dur = 0.55
    t = np.arange(int(dur * SR), dtype=np.float64) / SR
    # Sub impact
    f = 120.0 * np.exp(-t * 24.0) + 42.0
    sub = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 9.5)
    # Metallic clang
    clang = (
        0.32 * np.sin(2 * np.pi * 640 * t) * np.exp(-t * 22.0)
        + 0.22 * np.sin(2 * np.pi * 1380 * t) * np.exp(-t * 32.0)
        + 0.14 * np.sin(2 * np.pi * 2410 * t) * np.exp(-t * 45.0)
    )
    # Pneumatic air hiss slightly after slam
    hiss = rng.normal(0, 1, len(t))
    b, a = butter(2, [2800 / (SR / 2), 9000 / (SR / 2)], btype="band")
    hiss = lfilter(b, a, hiss) * np.clip((t - 0.04) / 0.08, 0, 1) * np.exp(-np.maximum(0, t - 0.04) * 11.0) * 0.25
    return (sub * 0.9 + clang + hiss).astype(np.float32)


def sfx_bell_chime(freq: float = 1318.5, dur: float = 1.1) -> np.ndarray:
    """Warm crystal/brass bell chime (E6 / A5)."""
    t = np.arange(int(dur * SR), dtype=np.float64) / SR
    sig = (
        0.85 * np.sin(2 * np.pi * freq * t) * np.exp(-t * 3.8)
        + 0.30 * np.sin(2 * np.pi * (freq * 2.003) * t) * np.exp(-t * 6.5)
        + 0.12 * np.sin(2 * np.pi * (freq * 3.01) * t) * np.exp(-t * 10.0)
    )
    att = int(0.003 * SR)
    sig[:att] *= np.linspace(0, 1, att)
    return sig.astype(np.float32)


def add_stereo(buf: np.ndarray, sig: np.ndarray, t_sec: float, gain: float = 1.0, pan: float = 0.0):
    idx = int(t_sec * SR)
    if idx < 0 or idx >= len(buf):
        return
    end = min(len(buf), idx + len(sig))
    seg = sig[: end - idx] * gain
    gl = np.sqrt(0.5 * (1.0 - pan))
    gr = np.sqrt(0.5 * (1.0 + pan))
    buf[idx:end, 0] += seg * gl
    buf[idx:end, 1] += seg * gr


def simple_reverb(stereo: np.ndarray, wet: float = 0.22) -> np.ndarray:
    """Clean multi-tap warm room reverb."""
    out = stereo.copy()
    taps_ms = [(23, 0.32), (37, 0.25), (53, 0.19), (79, 0.14), (113, 0.09)]
    rev = np.zeros_like(stereo)
    for i, (ms, g) in enumerate(taps_ms):
        d = int(ms * SR / 1000)
        if d < len(stereo):
            if i % 2 == 0:
                rev[d:, 0] += stereo[:-d, 0] * g
                rev[d:, 1] += stereo[:-d, 1] * (g * 0.85)
            else:
                rev[d:, 0] += stereo[:-d, 1] * (g * 0.85)
                rev[d:, 1] += stereo[:-d, 0] * g
    # Warm low-pass on reverb tail
    b, a = butter(2, 4200 / (SR / 2), btype="low")
    rev[:, 0] = lfilter(b, a, rev[:, 0])
    rev[:, 1] = lfilter(b, a, rev[:, 1])
    return out * (1.0 - wet * 0.3) + rev * wet


def main():
    tl = json.loads((BUILD / "timeline.json").read_text(encoding="utf-8"))
    dur = tl["duration"]
    n_samples = int(dur * SR)
    rng = np.random.default_rng(2026)

    # 1. Compose editorial pizzicato BGM (124 BPM, A minor: Am - F - Dm - E7)
    bgm = np.zeros((n_samples, 2), dtype=np.float32)
    bpm = 124.0
    beat = 60.0 / bpm  # ~0.4839s
    eighth = beat / 2.0

    # 4-bar chord progression (16 beats = 7.74s per cycle)
    chords = [
        # (bass_midi, triad_midis)
        (45, [57, 60, 64, 69]),  # Am
        (41, [53, 57, 60, 65]),  # F
        (50, [57, 62, 65, 69]),  # Dm
        (40, [56, 59, 64, 68]),  # E7
    ]

    step = 0
    t = 0.0
    while t < dur - 0.6:
        bar = (step // 8) % 4
        sub = step % 8
        bass_m, triad = chords[bar]
        intensity = 0.72 if t < 7.5 else (1.0 if t < dur - 3.0 else 0.75)

        # Walking pizzicato upright bass on beats 1, 2.5, 3
        if sub in (0, 3, 4):
            bm = bass_m if sub != 4 else bass_m + 7
            pl = karplus_pluck(midi_to_hz(bm), 0.55, brightness=0.35, rng=rng)
            add_stereo(bgm, pl, t, gain=0.22 * intensity, pan=-0.12)

        # Playful pizzicato violin/viola staccato motif
        if sub in (0, 2, 3, 5, 6):
            note_idx = (sub + bar) % len(triad)
            nm = triad[note_idx] + (12 if sub in (3, 6) else 0)
            pl = karplus_pluck(midi_to_hz(nm), 0.38, brightness=0.62, rng=rng)
            add_stereo(bgm, pl, t, gain=0.11 * intensity, pan=0.28 if sub % 2 == 0 else -0.25)

        # Felt marimba rhythmic sparkle on off-beats
        if sub in (1, 3, 5, 7) and t >= 2.0:
            nm = triad[(sub // 2) % len(triad)] + 12
            mb = marimba_hit(midi_to_hz(nm), 0.35)
            add_stereo(bgm, mb, t, gain=0.075 * intensity, pan=0.35 if sub in (1, 5) else -0.32)

        # Light editorial percussion (soft kick on 1 & 3, rim tick on 2 & 4)
        if t >= 3.8 and t < dur - 1.5:
            if sub in (0, 4):
                add_stereo(bgm, soft_kick(), t, gain=0.17 * intensity, pan=0.0)
            if sub in (2, 6):
                add_stereo(bgm, rim_tick(rng), t, gain=0.11 * intensity, pan=0.15)

        step += 1
        t = step * eighth

    # Warm final resolution chord (Am9) near the end
    end_chord_t = max(0.0, dur - 1.35)
    for idx, nm in enumerate([45, 57, 60, 64, 71]):
        pl = karplus_pluck(midi_to_hz(nm), 1.3, brightness=0.55, rng=rng)
        add_stereo(bgm, pl, end_chord_t + idx * 0.035, gain=0.14, pan=(idx - 2) * 0.2)

    bgm = simple_reverb(bgm, wet=0.26)
    # Fade in 0.2s, fade out 0.9s
    fi = int(0.2 * SR)
    fo = int(0.9 * SR)
    bgm[:fi] *= np.linspace(0, 1, fi)[:, None]
    bgm[-fo:] *= np.linspace(1, 0, fo)[:, None]

    # 2. Layer shot-synced mechanical Foley SFX
    sfx = np.zeros((n_samples, 2), dtype=np.float32)
    shots = {s["key"]: s for s in tl["shots"]}

    # Shot 1: Whip-pan + rolling counter clicks + ding
    s1 = shots["hook"]
    add_stereo(sfx, sfx_whoosh(rng, 0.38, 160, 2200), 0.02, gain=0.35, pan=-0.2)
    for k in range(10):
        add_stereo(sfx, sfx_flap_click(rng, 1.15 + k * 0.03), 0.28 + k * 0.11, gain=0.16, pan=0.1)
    add_stereo(sfx, sfx_bell_chime(1318.5, 0.7), 1.48, gain=0.16, pan=0.15)

    # Shot 2: Cut whoosh + spotlight switch
    s2 = shots["intro"]
    add_stereo(sfx, sfx_whoosh(rng, 0.28, 220, 2400), s2["start"], gain=0.28, pan=0.2)
    add_stereo(sfx, sfx_flap_click(rng, 0.75), s2["start"] + 0.12, gain=0.22, pan=0.0)

    # Shot 3: Split-flap airport board rapid mechanical clacking!
    s3 = shots["splitflap"]
    add_stereo(sfx, sfx_whoosh(rng, 0.26, 200, 1800), s3["start"], gain=0.25, pan=-0.15)
    for k in range(18):
        ft = s3["start"] + 0.22 + k * 0.095 + rng.uniform(-0.01, 0.01)
        if ft < s3["end"] - 0.3:
            add_stereo(sfx, sfx_flap_click(rng, rng.uniform(0.88, 1.18)), ft, gain=0.28, pan=rng.uniform(-0.25, 0.25))
    add_stereo(sfx, sfx_bell_chime(1046.5, 0.65), s3["start"] + 2.05, gain=0.14, pan=0.0)

    # Shot 4: Brass coin cascade!
    s4 = shots["coins"]
    add_stereo(sfx, sfx_whoosh(rng, 0.28, 180, 2200), s4["start"], gain=0.24, pan=0.15)
    for k in range(28):
        ct = s4["start"] + 0.30 + k * 0.11 + rng.uniform(-0.02, 0.02)
        if ct < s4["end"] - 0.25:
            add_stereo(sfx, sfx_coin(rng, rng.uniform(0.92, 1.14)), ct, gain=0.14, pan=rng.uniform(-0.1, 0.45))

    # Shot 5: Conveyor tick + 3 hydraulic brass stamp slams!
    s5 = shots["stamp"]
    add_stereo(sfx, sfx_whoosh(rng, 0.26, 150, 1600), s5["start"], gain=0.24, pan=-0.2)
    span5 = s5["end"] - s5["start"]
    for j in range(3):
        st = s5["start"] + 0.45 + j * (span5 * 0.28)
        if st < s5["end"] - 0.35:
            add_stereo(sfx, sfx_hydraulic_stamp(rng), st, gain=0.38, pan=0.0)

    # Shot 6: Interlocking brass clockwork gears
    s6 = shots["gears"]
    add_stereo(sfx, sfx_whoosh(rng, 0.35, 110, 1200), s6["start"], gain=0.30, pan=0.0)
    t_g = s6["start"] + 0.25
    while t_g < s6["end"] - 0.2:
        add_stereo(sfx, sfx_flap_click(rng, 0.62), t_g, gain=0.16, pan=-0.1)
        t_g += 0.24

    # Shot 7: Glass cloche chime + soft dramatic boom
    s7 = shots["cloche"]
    add_stereo(sfx, sfx_whoosh(rng, 0.30, 180, 2200), s7["start"], gain=0.24, pan=0.15)
    add_stereo(sfx, sfx_bell_chime(1318.5, 1.3), s7["start"] + 0.55, gain=0.24, pan=0.0)
    add_stereo(sfx, soft_kick(0.35), s7["start"] + 0.55, gain=0.28, pan=0.0)

    # Shot 8: Wide crane gallery reveal whoosh
    s8 = shots["outro"]
    add_stereo(sfx, sfx_whoosh(rng, 0.55, 120, 1600), s8["start"], gain=0.30, pan=0.0)

    sfx = simple_reverb(sfx, wet=0.16)

    # 3. Load voiceover and apply smooth broadcast sidechain ducking to BGM
    v_sr, v_raw = wavfile.read(BUILD / "voice.wav")
    assert v_sr == SR
    voice = v_raw.astype(np.float32) / 32768.0
    if len(voice) < n_samples:
        voice = np.pad(voice, (0, n_samples - len(voice)))
    else:
        voice = voice[:n_samples]

    # Clean high-pass at 85Hz on voice
    b_hp, a_hp = butter(2, 85 / (SR / 2), btype="high")
    voice = lfilter(b_hp, a_hp, voice).astype(np.float32)

    # Smooth voice activity envelope for BGM ducking
    env_win = int(0.18 * SR)
    v_abs = np.abs(voice)
    kernel = np.ones(env_win, dtype=np.float32) / env_win
    v_env = np.convolve(v_abs, kernel, mode="same")
    duck = np.clip(1.0 - np.clip(v_env * 8.5, 0.0, 1.0) * 0.58, 0.42, 1.0)[:, None]

    # Mix stereo master
    master = np.zeros((n_samples, 2), dtype=np.float32)
    master[:, 0] = voice * 0.92 + bgm[:, 0] * duck[:, 0] * 0.62 + sfx[:, 0] * 0.72
    master[:, 1] = voice * 0.92 + bgm[:, 1] * duck[:, 0] * 0.62 + sfx[:, 1] * 0.72

    # Gentle soft limiter
    master = np.tanh(master * 1.15) * 0.92

    wavfile.write(BUILD / "master_audio.wav", SR, (master * 32767).astype(np.int16))
    wavfile.write(BUILD / "bgm.wav", SR, (np.clip(bgm, -1, 1) * 32767).astype(np.int16))
    print(f"Saved build/master_audio.wav ({dur:.2f}s, 48kHz stereo)")


if __name__ == "__main__":
    main()
