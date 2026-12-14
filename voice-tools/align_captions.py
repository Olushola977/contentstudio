"""Find when each script word is spoken, so captions follow the real voice (offline Whisper, CPU).

Usage (from voice-tools/):
  .venv-clone/Scripts/python align_captions.py --narration narration.json --clips DIR --out align.json
                                               [--pron pronunciations.json] [sceneId ...]

Reads each clip DIR/<key>.wav, listens to it with faster-whisper (word timestamps), and matches what it
heard to the script words (the script's own spelling, so captions never show Whisper's mistakes).
Words Whisper missed or changed get times interpolated between their neighbours.
Writes OUT as { "<clip key>": { "text", "dur", "words": [ { "w", "s", "e" } ] } } with seconds from the
start of the clip. Clips already in OUT are kept unless named. Clips that are missing are skipped.
"""
import difflib
import json
import re
import sys
from pathlib import Path

import librosa
from faster_whisper import WhisperModel

from check_voice import words as norm_words  # digits to words, punctuation and case removed

SEC_PER_CHAR = 0.065  # about 15 characters a second, only for words nothing could be matched to


def spoken_units(text, pron):
    """Script tokens grouped into units that are spoken as one: a pronunciation rule can cover several tokens."""
    toks = [(m.group(), m.start(), m.end()) for m in re.finditer(r"\S+", text)]
    taken = []  # (start, end, replacement) of pronunciation matches, longest rules first, no overlaps
    for written in sorted(pron, key=len, reverse=True):
        if not written:
            continue
        i = text.find(written)
        while i >= 0:
            j = i + len(written)
            if not any(i < b and a < j for a, b, _ in taken):
                taken.append((i, j, pron[written]))
            i = text.find(written, j)
    units = []  # {"tokens": [indices], "spoken": [normalised words]}
    owner = {}
    for n, (tok, a, b) in enumerate(toks):
        hit = next((k for k, (x, y, _) in enumerate(taken) if a < y and x < b), None)
        if hit is not None and ("m", hit) in owner:
            units[owner[("m", hit)]]["tokens"].append(n)
            continue
        spoken = norm_words(taken[hit][2], {}) if hit is not None else norm_words(tok, {})
        units.append({"tokens": [n], "spoken": spoken})
        if hit is not None:
            owner[("m", hit)] = len(units) - 1
    return [t for t, _, _ in toks], units


def align_clip(model, wav, text, pron):
    tokens, units = spoken_units(text, pron)
    audio, _ = librosa.load(str(wav), sr=16000, mono=True)
    dur = len(audio) / 16000
    heard = []  # (normalised word, start, end)
    segments, _ = model.transcribe(audio, beam_size=5, word_timestamps=True, condition_on_previous_text=False)
    for seg in segments:
        for w in seg.words or []:
            pieces = norm_words(w.word, {}) or []
            for k, p in enumerate(pieces):
                span = (w.end - w.start) / len(pieces)
                heard.append((p, w.start + k * span, w.start + (k + 1) * span))

    flat, owner = [], []
    for u, unit in enumerate(units):
        for w in unit["spoken"]:
            flat.append(w)
            owner.append(u)
    sm = difflib.SequenceMatcher(None, flat, [h[0] for h in heard], autojunk=False)
    times = {}  # flat index -> (start, end)
    for op, i1, i2, j1, j2 in sm.get_opcodes():
        if op == "equal" or (op == "replace" and i2 - i1 == j2 - j1):
            for k in range(i2 - i1):
                times[i1 + k] = (heard[j1 + k][1], heard[j1 + k][2])
    matched = len(times)

    known = [None] * len(units)  # (start, end) per unit
    for u in range(len(units)):
        got = [times[i] for i in range(len(flat)) if owner[i] == u and i in times]
        if got:
            known[u] = (got[0][0], got[-1][1])

    size = [max(1, sum(len(tokens[n]) + 1 for n in unit["tokens"])) for unit in units]
    u = 0
    while u < len(units):  # fill each run of unmatched units between two known ones
        if known[u] is not None:
            u += 1
            continue
        v = u
        while v < len(units) and known[v] is None:
            v += 1
        weight = sum(size[u:v])
        nxt = known[v][0] if v < len(units) else None
        prv = known[u - 1][1] if u > 0 else None
        if prv is None and nxt is None:
            prv, nxt = 0.0, dur
        elif prv is None:
            prv = max(0.0, nxt - weight * SEC_PER_CHAR)
        elif nxt is None:
            nxt = min(dur, prv + weight * SEC_PER_CHAR)
        nxt = max(nxt, prv)
        at = prv
        for k in range(u, v):
            span = (nxt - prv) * size[k] / weight
            known[k] = (at, at + span)
            at += span
        u = v

    out = [None] * len(tokens)
    for unit, (s, e) in zip(units, known):
        total = sum(len(tokens[n]) for n in unit["tokens"]) or 1
        at = s
        for n in unit["tokens"]:
            span = (e - s) * len(tokens[n]) / total
            out[n] = {"w": tokens[n], "s": round(at, 3), "e": round(at + span, 3)}
            at += span
    last = 0.0
    for w in out:  # never run backwards
        w["s"] = max(w["s"], last)
        w["e"] = max(w["e"], w["s"] + 0.02)
        last = w["s"]
    return {"text": text, "dur": round(dur, 3), "words": out}, matched, len(flat)


def main():
    a = sys.argv[1:]
    narration, clips, out, pron_path = (None,) * 4
    for flag in ("--narration", "--clips", "--out", "--pron"):
        if flag in a:
            i = a.index(flag)
            value = a[i + 1]
            del a[i : i + 2]
            if flag == "--narration":
                narration = Path(value)
            elif flag == "--clips":
                clips = Path(value)
            elif flag == "--out":
                out = Path(value)
            else:
                pron_path = Path(value)
    only = a
    if not (narration and clips and out):
        sys.exit(__doc__)
    scenes = json.loads(narration.read_text(encoding="utf8"))
    pron = json.loads(pron_path.read_text(encoding="utf8")) if pron_path and pron_path.exists() else {}
    result = json.loads(out.read_text(encoding="utf8")) if out.exists() else {}

    model = WhisperModel("small.en", device="cpu", compute_type="int8")
    for s in scenes:
        segs = s["segments"]
        for i, text in enumerate(segs):
            key = f"{s['id']}-{i}" if len(segs) > 1 else s["id"]
            if only and s["id"] not in only and key not in only:
                continue
            wav = clips / f"{key}.wav"
            if not wav.exists():
                print(f"{key} [skipped] no clip", flush=True)
                continue
            result[key], matched, total = align_clip(model, wav, text, pron)
            print(f"{key} [aligned] {matched} of {total} words matched", flush=True)
            out.write_text(json.dumps(result), encoding="utf8")
    print("done", flush=True)


if __name__ == "__main__":
    main()
