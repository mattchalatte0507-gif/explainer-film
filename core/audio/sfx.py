"""
Stereo 48 kHz Procedural Foley & Motion-Graphics SFX Engine
Inspired by lemomo-ai/lemo-opuscar (core/audio/sfx.py) & Scorewright:
  - True stereo buffer (N, 2) with equal-power panning: add(buf, sound, at, gain, pan)
  - SciPy Butterworth filters + layered transients + phone-audible mid-punch
  - Precision sync rules:
      * Hard hits / UI land on exact frame t
      * whoosh PEAKS on t (pre-roll built in)
      * riser ENDS on t (pre-roll built in)
"""
import numpy as np
from scipy.signal import butter, sosfilt

SR = 48000


def _bp(x: np.ndarray, lo: float, hi: float, sr: int = SR, order: int = 3) -> np.ndarray:
    nyq = sr * 0.5
    sos = butter(order, [max(20.0, lo) / nyq, min(nyq - 100.0, hi) / nyq], btype="bandpass", output="sos")
    return sosfilt(sos, x).astype(np.float32)


def _lp(x: np.ndarray, cutoff: float, sr: int = SR, order: int = 3) -> np.ndarray:
    nyq = sr * 0.5
    sos = butter(order, min(nyq - 100.0, cutoff) / nyq, btype="lowpass", output="sos")
    return sosfilt(sos, x).astype(np.float32)


def _hp(x: np.ndarray, cutoff: float, sr: int = SR, order: int = 2) -> np.ndarray:
    nyq = sr * 0.5
    sos = butter(order, max(20.0, cutoff) / nyq, btype="highpass", output="sos")
    return sosfilt(sos, x).astype(np.float32)


def _to_stereo(sig: np.ndarray, spread_ms: float = 0.0, sr: int = SR) -> np.ndarray:
    if sig.ndim == 2:
        return sig.astype(np.float32)
    if spread_ms <= 0:
        return np.stack([sig, sig], axis=1).astype(np.float32)
    shift = max(1, int(spread_ms * 0.001 * sr))
    right = np.roll(sig, shift)
    right[:shift] = 0.0
    return np.stack([sig, right], axis=1).astype(np.float32)


def add(buf: np.ndarray, sound: np.ndarray, at_sec: float, gain: float = 1.0, pan: float = 0.0,
        align: str = "start", sr: int = SR) -> None:
    """
    Mix a mono or stereo sound into stereo buffer `buf` (N, 2) with equal-power pan (-1..+1).
      align='start': sound begins at at_sec (hard hits, clicks, pops)
      align='peak':  sound center/peak lands on at_sec (whooshes)
      align='end':   sound ends exactly on at_sec (risers, swells)
    """
    st = _to_stereo(sound)
    n = len(st)
    if align == "peak":
        start_idx = int(at_sec * sr) - n // 2
    elif align == "end":
        start_idx = int(at_sec * sr) - n
    else:
        start_idx = int(at_sec * sr)

    # Equal-power stereo panning
    p = float(np.clip(pan, -1.0, 1.0))
    angle = (p + 1.0) * (np.pi / 4.0)
    gl = float(np.cos(angle)) * gain
    gr = float(np.sin(angle)) * gain

    src0 = max(0, -start_idx)
    dst0 = max(0, start_idx)
    length = min(n - src0, len(buf) - dst0)
    if length <= 0:
        return
    buf[dst0:dst0 + length, 0] += st[src0:src0 + length, 0] * gl
    buf[dst0:dst0 + length, 1] += st[src0:src0 + length, 1] * gr


def synth_sfx(kind: str, sr: int = SR) -> tuple[np.ndarray, str]:
    """Return (stereo_waveform, default_align) for 12 sculpted studio SFX."""
    rng = np.random.default_rng(abs(hash(kind)) % 1000000)

    if kind == "swipe_whoosh":
        # Airy, silky filtered noise sweep that PEAKS right on t!
        dur = 0.28
        t = np.linspace(0, dur, int(sr * dur), endpoint=False)
        noise = rng.standard_normal(len(t))
        low_air = _bp(noise, 220, 1400, sr)
        hi_air = _bp(noise, 1800, 5200, sr)
        env = np.sin(np.pi * t / dur) ** 2.2
        sig = (0.65 * low_air + 0.35 * hi_air) * env
        return _to_stereo(sig * 0.65, spread_ms=1.8, sr=sr), "peak"

    elif kind == "riser":
        # Tension riser sweep that ENDS cleanly right on impact t!
        dur = 0.85
        t = np.linspace(0, dur, int(sr * dur), endpoint=False)
        prog = t / dur
        noise = _bp(rng.standard_normal(len(t)), 400, 4500, sr)
        tone = np.sin(2 * np.pi * np.cumsum(160 + 820 * (prog ** 2.2)) / sr)
        env = (prog ** 2.4) * np.minimum(1.0, (dur - t) / 0.015)
        sig = (0.55 * noise + 0.45 * tone) * env * 0.42
        return _to_stereo(sig, spread_ms=4.0, sr=sr), "end"

    elif kind == "ui_pop":
        # Crisp tactile marimba-bubble UI pop (no harsh digital click)
        dur = 0.11
        t = np.linspace(0, dur, int(sr * dur), endpoint=False)
        f = 420 + 580 * np.exp(-t * 48)
        body = np.sin(2 * np.pi * np.cumsum(f) / sr) * np.exp(-t * 36)
        click = _bp(rng.standard_normal(len(t)), 2400, 6000, sr) * np.exp(-t * 140) * 0.35
        sig = (body + click) * np.minimum(1.0, t / 0.003) * 0.55
        return _to_stereo(sig, spread_ms=0.8, sr=sr), "start"

    elif kind == "slot_lever":
        # Mechanical spring clunk + metallic ratchet pull!
        dur = 0.34
        t = np.linspace(0, dur, int(sr * dur), endpoint=False)
        clunk = np.sin(2 * np.pi * np.cumsum(210 * np.exp(-t * 18) + 75) / sr) * np.exp(-t * 14)
        ratchet = _bp(rng.standard_normal(len(t)), 1400, 4200, sr) * (0.5 + 0.5 * np.sin(2 * np.pi * 28 * t)) * np.exp(-t * 9)
        sig = (0.7 * clunk + 0.45 * ratchet) * np.minimum(1.0, t / 0.004) * 0.65
        return _to_stereo(sig, spread_ms=1.5, sr=sr), "start"

    elif kind == "reel_stop":
        # Snappy mechanical tumbler lock (woody click + resonant thump)
        dur = 0.09
        t = np.linspace(0, dur, int(sr * dur), endpoint=False)
        thump = np.sin(2 * np.pi * np.cumsum(310 * np.exp(-t * 45) + 110) / sr) * np.exp(-t * 42)
        snap = _bp(rng.standard_normal(len(t)), 1800, 5500, sr) * np.exp(-t * 120) * 0.55
        return _to_stereo((thump + snap) * 0.62, spread_ms=0.6, sr=sr), "start"

    elif kind == "coin_cascade":
        # Sparkling metallic chime-coins (3 staggered high-harmonic bells!)
        dur = 0.42
        t = np.linspace(0, dur, int(sr * dur), endpoint=False)
        sig = np.zeros_like(t)
        for off, freq in [(0.0, 1567.98), (0.045, 2093.00), (0.095, 2637.02)]:
            lt = np.maximum(0.0, t - off)
            mask = (t >= off).astype(np.float32)
            env = np.exp(-lt * 13.0) * np.minimum(1.0, lt / 0.003) * mask
            sig += env * (np.sin(2 * np.pi * freq * lt) + 0.35 * np.sin(2 * np.pi * freq * 2.75 * lt))
        return _to_stereo(sig * 0.24, spread_ms=3.2, sr=sr), "start"

    elif kind == "sub_hit" or kind == "alarm_slam":
        # Layered cinema impact: sub-bass + phone-audible 180Hz punch + crisp transient!
        dur = 0.48
        t = np.linspace(0, dur, int(sr * dur), endpoint=False)
        sub = np.sin(2 * np.pi * np.cumsum(130 * np.exp(-t * 9) + 44) / sr) * np.exp(-t * 6.5)
        punch = np.sin(2 * np.pi * np.cumsum(380 * np.exp(-t * 28) + 140) / sr) * np.exp(-t * 18) * 0.55
        crack = _bp(rng.standard_normal(len(t)), 900, 4200, sr) * np.exp(-t * 55) * 0.65
        if kind == "alarm_slam":
            # Add comedic buzzer overtone on alarm button slam!
            buzz = np.tanh(2.2 * np.sin(2 * np.pi * 240 * t)) * np.exp(-t * 10) * 0.28
            sig = sub + punch + crack + buzz
        else:
            sig = sub + punch + crack
        return _to_stereo(sig * 0.65, spread_ms=2.2, sr=sr), "start"

    elif kind == "electric_zap":
        # Short filtered neon arc spark (not harsh buzz)
        dur = 0.16
        t = np.linspace(0, dur, int(sr * dur), endpoint=False)
        crackle = _bp(rng.standard_normal(len(t)), 2200, 7500, sr)
        mod = np.sin(2 * np.pi * 95 * t)
        env = np.exp(-t * 18) * np.minimum(1.0, t / 0.003)
        sig = (crackle * 0.65 + np.tanh(2 * np.sin(2 * np.pi * (920 - 500 * t / dur) * t)) * 0.35) * (0.6 + 0.4 * mod) * env
        return _to_stereo(sig * 0.42, spread_ms=2.5, sr=sr), "start"

    elif kind == "bell_chime":
        # Warm glassy Rhodes/celesta harmonic bloom (C major 9 shimmer!)
        dur = 0.95
        t = np.linspace(0, dur, int(sr * dur), endpoint=False)
        env = np.exp(-t * 3.8) * np.minimum(1.0, t / 0.008)
        notes = [523.25, 659.25, 783.99, 987.77, 1174.66]
        sig = sum((0.85 ** i) * np.sin(2 * np.pi * f * t) for i, f in enumerate(notes))
        return _to_stereo(sig * env * 0.14, spread_ms=6.5, sr=sr), "start"

    elif kind == "room_tone":
        # Subtle warm studio air bed (-34 LU) so silences never feel digitally dead
        dur = 4.0
        noise = rng.standard_normal(int(sr * dur))
        air = _lp(_hp(noise, 90, sr), 650, sr)
        return _to_stereo(air * 0.006, spread_ms=11.0, sr=sr), "start"

    return _to_stereo(np.zeros(int(sr * 0.1), dtype=np.float32)), "start"
