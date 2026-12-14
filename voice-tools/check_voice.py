"""Check voice clips against the script with offline Whisper (faster-whisper, CPU).

Usage (from voice-tools/):
  .venv-clone/Scripts/python check_voice.py <lessonId> [--lesson-dir DIR] [sceneId ...]
  (--lesson-dir: a project video exported by the app; clips are read from DIR/voiceover/)

Prints, per clip, how closely the words heard match the narration, and the differing words.
Numbers written as digits ("500 000" for "five hundred thousand") are normal Whisper spelling,
not errors. Look for real word swaps, such as "pure stamina" for "POS terminal".
Exit code 1 if any clip scores below 0.9, so scripts can flag it.
"""
import difflib
import json
import re
import sys
from pathlib import Path

import librosa
from faster_whisper import WhisperModel

STUDIO = Path(__file__).resolve().parent.parent / "studio"
FLAG_BELOW = 0.9


ONES = ("zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen "
        "fifteen sixteen seventeen eighteen nineteen").split()
TENS = "_ _ twenty thirty forty fifty sixty seventy eighty ninety".split()
ORD = {"one": "first", "two": "second", "three": "third", "five": "fifth", "eight": "eighth",
       "nine": "ninth", "twelve": "twelfth"}


def spell(n):
    """Integer to English words, so Whisper's "500,000" matches the script's "five hundred thousand"."""
    if n < 20:
        return ONES[n]
    if n < 100:
        return TENS[n // 10] + ("" if n % 10 == 0 else " " + ONES[n % 10])
    if n < 1000:
        return ONES[n // 100] + " hundred" + ("" if n % 100 == 0 else " " + spell(n % 100))
    for size, label in ((10**9, "billion"), (10**6, "million"), (1000, "thousand")):
        if n >= size:
            return spell(n // size) + " " + label + ("" if n % size == 0 else " " + spell(n % size))


def ordinal(n):
    *head, last = spell(n).split()
    last = ORD.get(last, last[:-1] + "ieth" if last.endswith("y") else last + "th")
    return " ".join([*head, last])


def words(text, pron):
    for written, spoken in pron.items():
        text = text.replace(written, spoken)
    text = re.sub(r"(?<=\d)[, ](?=\d{3}\b)", "", text)  # 500,000 / 500 000 -> 500000
    text = re.sub(r"\b(\d+)(st|nd|rd|th)\b", lambda m: ordinal(int(m[1])), text)
    text = re.sub(r"\d+", lambda m: spell(int(m[0])), text)
    return re.sub(r"[^a-z' ]", " ", text.lower().replace("-", " ")).split()


def main():
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    lesson_id, only = sys.argv[1], sys.argv[2:]
    own = None
    if "--lesson-dir" in only:
        i = only.index("--lesson-dir")
        own = Path(only[i + 1])
        only = only[:i] + only[i + 2:]
    lesson_dir = own or STUDIO / "src" / f"lesson-{lesson_id.replace('.', '-')}"
    scenes = json.loads((lesson_dir / "narration.json").read_text(encoding="utf8"))
    pron_path = lesson_dir / "pronunciations.json"
    pron = json.loads(pron_path.read_text(encoding="utf8")) if pron_path.exists() else {}
    clip_dir = own / "voiceover" if own else STUDIO / "public" / "voiceover" / lesson_id

    model = WhisperModel("small.en", device="cpu", compute_type="int8")
    flagged = []
    for s in scenes:
        segs = s["segments"]
        for i, text in enumerate(segs):
            key = f"{s['id']}-{i}" if len(segs) > 1 else s["id"]
            if only and s["id"] not in only and key not in only:
                continue
            path = clip_dir / f"{key}.wav"
            if not path.exists():
                print(f"{key}: MISSING {path}")
                flagged.append(key)
                continue
            audio, _ = librosa.load(str(path), sr=16000, mono=True)  # avoids PyAV version issues
            heard = " ".join(seg.text for seg in model.transcribe(audio, beam_size=5)[0])
            a, b = words(text, pron), words(heard, pron)
            sm = difflib.SequenceMatcher(None, a, b)
            mark = "  <-- check" if sm.ratio() < FLAG_BELOW else ""
            print(f"{key}: match {sm.ratio():.3f} ({len(a)} words){mark}", flush=True)
            for op, i1, i2, j1, j2 in sm.get_opcodes():
                if op != "equal":
                    print(f"    script: {' '.join(a[i1:i2]) or '-'!s:40} heard: {' '.join(b[j1:j2]) or '-'}")
            if mark:
                flagged.append(key)
    print("flagged: " + (", ".join(flagged) if flagged else "none"))
    sys.exit(1 if flagged else 0)


if __name__ == "__main__":
    main()
