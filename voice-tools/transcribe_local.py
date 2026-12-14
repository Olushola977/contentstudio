"""Offline transcription with Whisper (faster-whisper, CPU). Usage: python transcribe_local.py <audio> [...]"""
import sys

import librosa
from faster_whisper import WhisperModel

model = WhisperModel("small.en", device="cpu", compute_type="int8")
for path in sys.argv[1:]:
    audio, _ = librosa.load(path, sr=16000, mono=True)  # avoids PyAV version issues
    segments, _ = model.transcribe(audio, beam_size=5)
    print(f"== {path}")
    for s in segments:
        print(f"[{s.start:5.1f}] {s.text.strip()}")
