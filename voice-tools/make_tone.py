"""Composes one of the built-in background tones (tones.json) to an exact length. Offline, original, no samples.

Usage (from voice-tools/):
  .venv-clone/Scripts/python make_tone.py <tone id> <seconds> <out.wav>

The tempo is nudged a few percent so a whole number of bars fills the length exactly: the music starts with a short
intro, plays the chord progression, and ends on the tonic chord in the last bar, fading out as the video ends.
Output: 44.1 kHz stereo 16-bit WAV, peak about -6 dBFS. The video render levels it to -18 LUFS like any other song.
"""
import json
import sys
import wave
from pathlib import Path

import numpy as np
from scipy.signal import lfilter, oaconvolve

SR = 44100
HERE = Path(__file__).resolve().parent
CHORDS = {"maj": [0, 4, 7], "min": [0, 3, 7], "maj7": [0, 4, 7, 11], "min7": [0, 3, 7, 10], "dom7": [0, 4, 7, 10], "sus2": [0, 2, 7]}
# 16 steps per bar. k = kick, s = snare/clap, h = hi-hat.
DRUMS = {
    "none": {},
    "brush": {"h": [2, 6, 10, 14]},
    "soft": {"k": [0, 8], "h": [4, 12]},
    "lofi": {"k": [0, 7, 10], "s": [4, 12], "h": [0, 2, 4, 6, 8, 10, 12, 14]},
    "four": {"k": [0, 4, 8, 12], "s": [4, 12], "h": [2, 6, 10, 14]},
    "pop": {"k": [0, 4, 8, 12], "s": [4, 12], "h": [0, 2, 4, 6, 8, 10, 12, 14]},
    "punch": {"k": [0, 3, 8, 11], "s": [4, 12], "h": [2, 6, 10, 14]},
    "drive": {"k": [0, 4, 8, 12], "s": [4, 12], "h": [1, 3, 5, 7, 9, 11, 13, 15]},
}
# (step, index of the chord tone). Indexes wrap, so a three-note chord gives root, third, fifth, then the root an octave up.
ARP = {
    "pluck-up": [(0, 0), (3, 2), (6, 1), (8, 2), (11, 1), (14, 2)],
    "up8": [(s, [0, 1, 2, 3][i % 4]) for i, s in enumerate(range(0, 16, 2))],
    "sparse": [(0, 2), (6, 3), (10, 2)],
    "offbeat": [(2, 1), (6, 2), (10, 1), (14, 2)],
}
KEYS = {"slow": [(0, 6), (8, 6)], "stabs": [(0, 2), (3, 2), (6, 2), (10, 2)], "stabs-soft": [(0, 3), (6, 2), (10, 2)]}  # (step, length in steps)
BASS = {  # (step, length in steps, 0 root / 1 fifth)
    "whole": [(0, 16, 0)], "root-fifth": [(0, 8, 0), (8, 8, 1)], "quarter": [(0, 4, 0), (4, 4, 0), (8, 4, 0), (12, 4, 1)],
    "eighth": [(s, 2, 0) for s in range(0, 16, 2)], "sync": [(0, 3, 0), (3, 3, 0), (6, 4, 1), (10, 3, 0), (13, 3, 1)],
}


_cache = {}


def cached(fn):
    """Remembers each distinct sound: a chord or a drum hit repeats hundreds of times in a long video."""
    def wrapper(*args):
        key = (fn.__name__, *[round(a, 4) if isinstance(a, float) else a for a in args if not isinstance(a, np.random.Generator)])
        if key not in _cache:
            _cache[key] = fn(*args)
        return _cache[key]
    return wrapper


def hz(m):
    return 440.0 * 2 ** ((m - 69) / 12)


class Mix:
    """Stereo bus: a dry mix and a reverb send."""

    def __init__(self, n):
        self.n = n
        self.dry = np.zeros((2, n), np.float32)
        self.wet = np.zeros((2, n), np.float32)

    def add(self, sig, at, gain=1.0, pan=0.0, wet=0.25):
        if at < 0 or at >= self.n or len(sig) == 0:
            return
        end = min(self.n, at + len(sig))
        s = (sig[: end - at] * gain).astype(np.float32)
        left, right = np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4)
        for ch, g in ((0, left), (1, right)):
            self.dry[ch, at:end] += s * g
            self.wet[ch, at:end] += s * g * wet


def tt(n):
    return np.arange(n) / SR


@cached
def pad_note(f, dur, bright, rng):
    n = int((dur + 1.2) * SR)
    t = tt(n)
    h = int(4 + bright * 8)
    y = np.zeros(n)
    for d in (-0.0035, 0.0, 0.0035):
        for k in range(1, h + 1):
            y += np.sin(2 * np.pi * f * (1 + d) * k * t + rng.uniform(0, 6.28)) / k ** 1.4
    env = np.minimum(1, t / 0.45) * np.where(t < dur, 1.0, np.clip(1 - (t - dur) / 1.2, 0, 1) ** 2)
    return y * env * (1 + 0.04 * np.sin(2 * np.pi * 0.23 * t + rng.uniform(0, 6.28))) / 5


@cached
def pluck(f, dur, bright):
    n = int(max(dur, 0.6) * SR)
    t = tt(n)
    y = sum(np.sin(2 * np.pi * f * k * t) / k ** (1.5 - 0.5 * bright) * np.exp(-t * (6 + 5 * k)) for k in range(1, 7))
    return y * np.minimum(1, t / 0.004) / 1.8


@cached
def epiano(f, dur):
    n = int(max(dur, 0.8) * SR)
    t = tt(n)
    idx = 1.5 * np.exp(-t * 5)
    y = np.sin(2 * np.pi * f * t + idx * np.sin(2 * np.pi * f * t)) * np.exp(-t * 1.6)
    y += 0.12 * np.sin(2 * np.pi * f * 14 * t) * np.exp(-t * 18)  # the tine's "tick"
    rel = np.where(t < dur, 1.0, np.clip(1 - (t - dur) / 0.25, 0, 1))
    return y * np.minimum(1, t / 0.004) * rel / 1.6


@cached
def bell(f):
    t = tt(int(3.5 * SR))
    parts = ((1.0, 1.0, 1.3), (2.76, 0.5, 2.0), (5.4, 0.25, 3.0), (8.93, 0.12, 4.0))
    return sum(a * np.sin(2 * np.pi * f * r * t) * np.exp(-t * d) for r, a, d in parts) / 2.2


@cached
def bass(f, dur):
    n = int((dur + 0.1) * SR)
    t = tt(n)
    y = np.sin(2 * np.pi * f * t) + 0.3 * np.sin(2 * np.pi * 2 * f * t)
    env = np.minimum(1, t / 0.012) * np.exp(-t * min(3.0, 1.2 / max(dur, 0.2))) * np.where(t < dur, 1.0, np.clip(1 - (t - dur) / 0.08, 0, 1))
    return y * env / 1.3


@cached
def kick():
    t = tt(int(0.32 * SR))
    ph = 2 * np.pi * np.cumsum(46 + 95 * np.exp(-t * 28)) / SR
    return np.sin(ph) * np.exp(-t * 9) * np.minimum(1, t / 0.002)


def hat_variant(rng, i, bright):
    t = tt(int(0.07 * SR))
    x = np.diff(rng.standard_normal(len(t) + 1))  # noise with the low end removed
    a = 0.2 + 0.7 * bright  # darker tones get a duller hat
    return lfilter([a], [1, -(1 - a)], x) * np.exp(-t * 70) * 0.5


def snare_variant(rng, i):
    t = tt(int(0.22 * SR))
    x = lfilter([0.5], [1, -0.5], rng.standard_normal(len(t)))
    return (x * np.exp(-t * 16) * 0.8 + np.sin(2 * np.pi * 185 * t) * np.exp(-t * 22) * 0.4) * 0.8


_variants = {}


def hat(rng, bright=0.5):
    key = ("h", round(bright, 1))
    _variants.setdefault(key, [hat_variant(rng, i, bright) for i in range(4)])
    return _variants[key][int(rng.integers(4))]


def snare(rng):
    _variants.setdefault("s", [snare_variant(rng, i) for i in range(3)])
    return _variants["s"][int(rng.integers(3))]


def reverb(x, rng, seconds=1.9):
    """Convolves with a decaying, darkened noise tail (a different one per ear)."""
    n = int(seconds * SR)
    t = tt(n)
    outs = []
    for _ in range(2):
        ir = lfilter([0.25], [1, -0.75], rng.standard_normal(n)) * np.exp(-t * 3.2)
        ir[: int(0.018 * SR)] = 0
        outs.append(ir / np.sqrt(np.sum(ir ** 2)))
    return np.stack([oaconvolve(x[0], outs[0])[: x.shape[1]], oaconvolve(x[1], outs[1])[: x.shape[1]]]).astype(np.float32)


def compose(tone, total):
    rng = np.random.default_rng(sum(map(ord, tone["id"])))  # the same tone always sounds the same
    layers = tone.get("layers", {})
    bright = float(layers.get("bright", 0.5))
    bar0 = 4 * 60.0 / tone["bpm"]
    bars = max(2, round(total / bar0))
    bar = total / bars  # seconds; the tempo is nudged so `bars` bars fill the video exactly
    step = bar / 16
    n = int(round(total * SR))
    mix = Mix(n)
    root = tone["root"]
    prog = tone["prog"]
    drums = DRUMS[layers.get("drums", "none")]
    swing = 0.18 * step if layers.get("drums") == "lofi" else 0.0
    at = lambda b, s: int(round((b * bar + s * step + (swing if s % 2 else 0.0)) * SR))  # noqa: E731

    for b in range(bars):
        last, first = b == bars - 1, b == 0
        section = (b - 1) // 8 if b > 0 else 0
        breakdown = (section % 3 == 2) and 2 < b < bars - 3  # every third section thins out
        # The first chord of the progression is the tonic: the music starts and ends on it.
        deg, qual = prog[0] if (first or last) else prog[(b - 1) % len(prog)]
        tones = [root + deg + i for i in CHORDS[qual]]
        tones4 = tones + [tones[0] + 12]
        dur_bar = bar

        # pad: one chord per bar, a little overlap
        if layers.get("pad"):
            for m in tones:
                mix.add(pad_note(hz(m - 12), dur_bar * (1.15 if not last else 1.0), bright, rng), at(b, 0), gain=0.55 * layers["pad"] / len(tones) * 3, pan=rng.uniform(-0.6, 0.6), wet=0.35)
        if last:
            mix.add(bell(hz(tones[2] + 12)), at(b, 0), gain=0.22, wet=0.5)
            mix.add(bass(hz(tones[0] - 24), bar), at(b, 0), gain=0.55, wet=0.05)
            if layers.get("arp") or layers.get("keys"):
                for i, m in enumerate(tones):  # a soft rolled chord to land on
                    mix.add(pluck(hz(m), 1.8, bright), at(b, i * 0.5), gain=0.3, pan=(i - 1) * 0.3)
            continue

        full = not first and not breakdown
        if layers.get("keys") and not first:
            for s_, ln in KEYS[layers["keys"]]:
                for m in tones4[:3]:
                    mix.add(epiano(hz(m), ln * step), at(b, s_), gain=0.3, pan=0.1, wet=0.3)
        if layers.get("arp") and not first:
            for s_, i in ARP[layers["arp"]]:
                m = tones4[i % 4] + (12 if i >= 3 else 0) + 12
                mix.add(pluck(hz(m), 1.0, bright), at(b, s_), gain=0.3 * (0.8 if breakdown else 1.0), pan=0.25 if (s_ // 2) % 2 else -0.25, wet=0.3)
        if layers.get("bass") and not first:
            for s_, ln, which in BASS[layers["bass"]]:
                m = tones[0] - 24 + (7 if which else 0)
                mix.add(bass(hz(m), ln * step * 0.95), at(b, s_), gain=0.5, wet=0.03)
        if layers.get("bell") and (b % 2 == 1) and not first:
            mix.add(bell(hz(tones[(b // 2) % 3] + 24)), at(b, 4), gain=0.17, pan=rng.uniform(-0.5, 0.5), wet=0.55)
        if drums and not first and full:
            for s_ in drums.get("k", []):
                mix.add(kick(), at(b, s_), gain=0.62, wet=0.02)
            for s_ in drums.get("s", []):
                mix.add(snare(rng), at(b, s_), gain=0.3, wet=0.22)
            for s_ in drums.get("h", []):
                mix.add(hat(rng, bright), at(b, s_), gain=0.16 if s_ % 4 else 0.12, pan=0.35, wet=0.1)

    out = mix.dry + 0.5 * reverb(mix.wet, rng)
    fade_out = min(bar * 1.6, total * 0.35)
    k = int(fade_out * SR)
    out[:, n - k :] *= (np.cos(np.linspace(0, np.pi / 2, k)) ** 2).astype(np.float32)
    f_in = int(0.05 * SR)
    out[:, :f_in] *= np.linspace(0, 1, f_in, dtype=np.float32)
    out *= 0.5 / max(1e-6, float(np.abs(out).max()))
    return out, bars, bar


def main():
    if len(sys.argv) != 4:
        sys.exit(__doc__)
    tone_id, seconds, out_path = sys.argv[1], float(sys.argv[2]), Path(sys.argv[3])
    catalog = json.loads((HERE / "tones.json").read_text(encoding="utf8"))
    tone = next((t for t in catalog["tones"] if t["id"] == tone_id), None)
    if not tone or not 1.5 <= seconds <= 3 * 3600:
        sys.exit(f"unknown tone {tone_id!r} or length {seconds}")
    audio, bars, bar = compose(tone, seconds)
    out_path.parent.mkdir(parents=True, exist_ok=True)
    pcm = (np.clip(audio.T, -1, 1) * 32767).astype("<i2")
    with wave.open(str(out_path), "wb") as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(pcm.tobytes())
    print(f"{tone_id}: {seconds:.1f} s, {bars} bars at {240 / bar:.0f} bpm (written as {tone['bpm']}) -> {out_path.name}", flush=True)


if __name__ == "__main__":
    main()
