"""Offline voice cloning with Chatterbox (free, no API key).

Usage (from voice-tools/):
  .venv-clone/Scripts/python clone_tts.py <lessonId> <reference.wav> [--out DIR] [--name NAME]
                                         [--lesson-dir DIR] [sceneId ...]

- reference.wav: a clean recording of the voice to clone (convert phone memos first with
  prepare_reference.sh). Use only your own voice, or one you have written permission for.
- Default output is the video project (studio/public/voiceover/<lesson>/ and durations.json).
- With --out, writes DIR/<key>-<name>.wav (or DIR/<key>.wav with --name "") and leaves the project untouched.
- --lesson-dir reads narration.json and pronunciations.json from DIR instead of the studio
  (used by the Kaggle cloud run, and for project videos exported by the app). Without --out, clips
  then go to DIR/voiceover/ and lengths to DIR/durations.json. Uses an NVIDIA GPU automatically when one is available.
"""
import json
import re
import sys
import time
import wave
from pathlib import Path

import numpy as np
import torch

HERE = Path(__file__).resolve().parent
STUDIO = HERE.parent / "studio"
SENTENCE_GAP = 0.28  # seconds of silence between sentences


def parse_args(argv):
    out, name, lesson_dir, rest = None, "clone", None, []
    it = iter(argv)
    for a in it:
        if a == "--out":
            out = Path(next(it))
        elif a == "--name":
            name = next(it)
        elif a == "--lesson-dir":
            lesson_dir = Path(next(it))
        else:
            rest.append(a)
    if len(rest) < 2:
        sys.exit(__doc__)
    return rest[0], Path(rest[1]), out, name, lesson_dir, rest[2:]


def sentences(text):
    text = re.sub(r"\s+", " ", text).strip()
    parts = re.findall(r"[^.!?]+[.!?]+[\"”']?|[^.!?]+$", text)
    return [p.strip() for p in parts if p.strip()]


def save_wav16(path, samples, rate):
    pcm = (np.clip(samples, -1, 1) * 32767).astype("<i2").tobytes()
    with wave.open(str(path), "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(rate)
        w.writeframes(pcm)


def main():
    lesson_id, ref, out_dir, name, lesson_dir, only = parse_args(sys.argv[1:])
    own_dir = lesson_dir is not None
    lesson_dir = lesson_dir or STUDIO / "src" / f"lesson-{lesson_id.replace('.', '-')}"
    scenes = json.loads((lesson_dir / "narration.json").read_text(encoding="utf8"))
    pron_path = lesson_dir / "pronunciations.json"  # spoken spellings, e.g. "1.1" -> "one point one"
    pron = json.loads(pron_path.read_text(encoding="utf8")) if pron_path.exists() else {}
    target = out_dir or (lesson_dir / "voiceover" if own_dir else STUDIO / "public" / "voiceover" / lesson_id)
    target.mkdir(parents=True, exist_ok=True)
    dur_path = lesson_dir / "durations.json"
    durations = json.loads(dur_path.read_text(encoding="utf8")) if (not out_dir and dur_path.exists()) else {}

    from chatterbox.tts import ChatterboxTTS

    device = "cuda" if torch.cuda.is_available() else "cpu"
    print(f"Loading Chatterbox on {device} (first run downloads the model)...", flush=True)
    torch.set_num_threads(max(1, torch.get_num_threads()))
    model = ChatterboxTTS.from_pretrained(device=device)
    model.prepare_conditionals(str(ref))  # analyse the reference voice once

    for s in scenes:
        segs = s["segments"]
        for i, text in enumerate(segs):
            key = f"{s['id']}-{i}" if len(segs) > 1 else s["id"]
            if only and s["id"] not in only and key not in only:
                continue
            t0 = time.time()
            chunks = []
            for written, spoken in pron.items():
                text = text.replace(written, spoken)
            for sent in sentences(text):
                wav = model.generate(sent, exaggeration=0.5, cfg_weight=0.5)
                chunks.append(wav.squeeze(0).cpu().numpy())
                chunks.append(np.zeros(int(SENTENCE_GAP * model.sr), dtype=np.float32))
            audio = np.concatenate(chunks)
            peak = float(np.max(np.abs(audio))) or 1.0
            audio = audio * (0.89 / peak)  # level every clip to about -1 dB peak
            path = target / (f"{key}-{name}.wav" if out_dir and name else f"{key}.wav")
            save_wav16(path, audio, model.sr)
            secs = round(len(audio) / model.sr, 3)
            if not out_dir:
                durations[key] = secs
                dur_path.write_text(json.dumps(durations, indent=2), encoding="utf8")
            print(f"{key} [{name}] {secs}s audio in {time.time() - t0:.1f}s", flush=True)


if __name__ == "__main__":
    main()
