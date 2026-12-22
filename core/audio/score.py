"""
Real-Instrument Multi-Track MIDI -> FluidSynth (FluidR3_GM.sf2) Score Engine
Applies Scorewright & lemo-opuscar studio scoring rules:
  - Uses real sampled GM SoundFont instruments (Rhodes Electric Piano, Marimba,
    Pizzicato Strings, Warm Synth Pad, Fingered Electric Bass, Soft Percussion)
  - Explainer BED mode: pulse + warm harmony + sub-bass under speech (NO busy melody
    fighting the narrator!), plus short musical motif ONLY in speech-free intro/outro
  - Smooth 3-Act Mood Shifts ('bright' -> 'tense' -> 'uplift') sharing one cohesive palette
  - Planned silence windows (e.g., before punchlines) for maximum comedic/dramatic contrast!
"""
import math
import os
import subprocess
import tempfile
import numpy as np
import soundfile as sf
from midiutil import MIDIFile

SR = 48000
DEFAULT_SF2 = "/usr/share/sounds/sf2/FluidR3_GM.sf2"

# GM Program numbers (0-indexed)
GM_RHODES = 4         # Electric Piano 1 (warm Rhodes)
GM_MARIMBA = 12       # Marimba (Kurzgesagt/Vox tactile pulse)
GM_FINGER_BASS = 33   # Electric Bass (finger)
GM_PIZZICATO = 45     # Pizzicato Strings (playful curiosity)
GM_WARM_PAD = 89      # Pad 2 (warm)
GM_CELESTA = 8        # Celesta (sparkling outro chime)


def render_multimood_bed(
    total_dur: float,
    mood_spans: list,
    bpm: float = 114.0,
    silence_windows: list = None,
    sf2_path: str = DEFAULT_SF2,
    sr: int = SR,
) -> np.ndarray:
    """
    Compose a cohesive multi-mood studio MIDI bed and render it to stereo 48kHz via FluidSynth.
      mood_spans: [(start_sec, end_sec, 'bright' | 'tense' | 'uplift'), ...]
      silence_windows: [(start_sec, end_sec), ...] where music ducks/drops cleanly for punchlines
    """
    silence_windows = silence_windows or []
    beat_dur = 60.0 / bpm
    bar_dur = beat_dur * 4.0
    n_bars = int(math.ceil(total_dur / bar_dur)) + 1

    def mood_at(sec: float) -> str:
        for s0, s1, m in mood_spans:
            if s0 <= sec < s1:
                return m
        return mood_spans[-1][2] if mood_spans else "bright"

    def in_silence(sec: float) -> bool:
        return any(s0 <= sec < s1 for s0, s1 in silence_windows)

    # 5 tracks: 0=Rhodes Pad, 1=Marimba/Pizz Pulse, 2=Warm Pad, 3=Finger Bass, 4=Percussion (ch 9)
    midi = MIDIFile(5, adjust_origin=False)
    for tr in range(5):
        midi.addTempo(tr, 0, bpm)

    midi.addProgramChange(0, 0, 0, GM_RHODES)
    midi.addProgramChange(1, 1, 0, GM_MARIMBA)
    midi.addProgramChange(2, 2, 0, GM_WARM_PAD)
    midi.addProgramChange(3, 3, 0, GM_FINGER_BASS)
    # Track 4 uses GM Drum Channel 9 (no program change needed)

    # Cohesive key center (C Major / A Minor relative) — changes mode & density, never random jump!
    chords = {
        "bright": [
            (48, [60, 64, 67, 71]),  # Cmaj7
            (43, [59, 62, 67, 71]),  # G6
            (45, [60, 64, 69, 72]),  # Am7
            (41, [57, 60, 65, 69]),  # Fmaj7
        ],
        "tense": [
            (45, [57, 60, 64, 68]),  # Am(maj7) dark tension
            (40, [56, 59, 64, 67]),  # Em/E tension
            (41, [57, 60, 64, 69]),  # Fmaj7(#11) suspense
            (38, [53, 57, 62, 65]),  # Dm
        ],
        "uplift": [
            (41, [57, 60, 65, 69]),  # Fmaj7 warm
            (43, [59, 62, 67, 71]),  # Gadd9
            (48, [60, 64, 67, 74]),  # Cadd9 open bright
            (48, [60, 64, 67, 72]),  # C resolve
        ],
    }

    for bar in range(n_bars):
        bar_beat = bar * 4.0
        bar_sec = bar_beat * beat_dur
        if in_silence(bar_sec + bar_dur * 0.4):
            continue

        m = mood_at(bar_sec + bar_dur * 0.5)
        bass_note, voicing = chords[m][bar % 4]

        # Track 0: Warm Rhodes sustained chord (never busy under narration!)
        rhodes_vel = 56 if m == "uplift" else (48 if m == "bright" else 44)
        for n in voicing[:3]:
            midi.addNote(0, 0, n, bar_beat, 3.85, rhodes_vel)

        # Track 2: Subtle Warm Synth Pad spine tying chapters smoothly together
        pad_vel = 48 if m == "tense" else (52 if m == "uplift" else 38)
        for n in voicing[:2]:
            midi.addNote(2, 2, n, bar_beat, 3.95, pad_vel)

        # Track 3: Clean Fingered Bass anchoring rhythm
        if m == "bright":
            midi.addNote(3, 3, bass_note, bar_beat, 1.8, 72)
            midi.addNote(3, 3, bass_note, bar_beat + 2.0, 1.6, 64)
        elif m == "tense":
            # Urgent low eighth-note pulse
            for st in range(4):
                midi.addNote(3, 3, bass_note, bar_beat + st * 1.0, 0.75, 76 if st % 2 == 0 else 58)
        else:
            midi.addNote(3, 3, bass_note, bar_beat, 3.7, 68)

        # Track 1: Tactile Marimba rhythmic pulse (sparse & rhythmic — NOT a competing tune!)
        if m == "bright":
            for st, idx in [(0.0, 0), (0.5, 2), (1.5, 1), (2.0, 3), (3.0, 2), (3.5, 1)]:
                midi.addNote(1, 1, voicing[idx] + 12, bar_beat + st, 0.35, 58 if st % 1 == 0 else 44)
        elif m == "tense":
            # Minimal ticking pulse on beats 1, 2, 3, 4
            for st in range(4):
                midi.addNote(1, 1, voicing[0] + 12, bar_beat + st, 0.25, 52 if st == 0 else 38)
        else:
            # Gentle open arpeggio shimmer in uplifting outro
            for st, idx in [(0.0, 0), (1.0, 1), (2.0, 2), (3.0, 3)]:
                midi.addNote(1, 1, voicing[idx] + 12, bar_beat + st, 0.85, 54)

        # Track 4: Subtle Studio Percussion (GM Drum Channel 9: 36=Kick, 42=Closed HH, 37=Rim, 70=Shaker)
        if m == "bright":
            midi.addNote(4, 9, 36, bar_beat + 0.0, 0.2, 54)
            midi.addNote(4, 9, 37, bar_beat + 1.0, 0.2, 42)
            midi.addNote(4, 9, 36, bar_beat + 2.0, 0.2, 48)
            midi.addNote(4, 9, 37, bar_beat + 3.0, 0.2, 42)
            for h in range(8):
                midi.addNote(4, 9, 70, bar_beat + h * 0.5, 0.15, 34 if h % 2 == 0 else 22)
        elif m == "tense":
            for b in range(4):
                midi.addNote(4, 9, 36, bar_beat + b, 0.2, 62 if b % 2 == 0 else 40)
                midi.addNote(4, 9, 42, bar_beat + b + 0.5, 0.15, 28)

    with tempfile.TemporaryDirectory() as tmp:
        mid_path = os.path.join(tmp, "score.mid")
        raw_wav = os.path.join(tmp, "score_raw.wav")
        with open(mid_path, "wb") as f:
            midi.writeFile(f)

        subprocess.run(
            [
                "fluidsynth", "-ni", "-g", "0.85", "-r", str(sr),
                "-o", "synth.reverb.active=1",
                "-o", "synth.reverb.room-size=0.45",
                "-o", "synth.reverb.level=0.35",
                "-o", "synth.chorus.active=1",
                "-F", raw_wav,
                sf2_path, mid_path,
            ],
            check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
        )
        audio, file_sr = sf.read(raw_wav, dtype="float32")
        if audio.ndim == 1:
            audio = np.stack([audio, audio], axis=1)

    n_samples = int(math.ceil(total_dur * sr))
    if len(audio) < n_samples:
        pad = np.zeros((n_samples - len(audio), 2), dtype=np.float32)
        audio = np.vstack([audio, pad])
    else:
        audio = audio[:n_samples]

    # Smooth fade in/out
    fi = min(n_samples, int(0.5 * sr))
    fo = min(n_samples, int(1.2 * sr))
    audio[:fi] *= np.linspace(0, 1, fi, dtype=np.float32)[:, None]
    audio[-fo:] *= np.linspace(1, 0, fo, dtype=np.float32)[:, None]

    # Peak normalize bed cleanly before relative LU mixing
    peak = float(np.max(np.abs(audio))) + 1e-8
    audio = audio * (0.75 / peak)
    return audio.astype(np.float32)
