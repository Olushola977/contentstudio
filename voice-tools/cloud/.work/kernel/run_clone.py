"""Runs on Kaggle (pushed by cloud_voice.py). Do not run this by hand.

Reads job.json, narration.json, pronunciations.json, ref.wav and clone_tts.py from the private
input dataset, clones the narration on the GPU, and leaves the clips in /kaggle/working/clips
for cloud_voice.py to download. For a local dry run set CONTENT_STUDIO_INPUT, CONTENT_STUDIO_OUTPUT and
CONTENT_STUDIO_SKIP_INSTALL=1.
"""
import json
import os
import subprocess
import sys
import time
from pathlib import Path

t_start = time.time()
roots = [Path(os.environ["CONTENT_STUDIO_INPUT"])] if os.environ.get("CONTENT_STUDIO_INPUT") else [Path("/kaggle/input")]
jobs = [p for r in roots for p in r.rglob("job.json")]
if len(jobs) != 1:
    sys.exit(f"expected exactly one job.json in the input, found {len(jobs)}")
inp = jobs[0].parent
job = json.loads(jobs[0].read_text(encoding="utf8"))
out = Path(os.environ.get("CONTENT_STUDIO_OUTPUT", "/kaggle/working"))
clips = out / "clips"
clips.mkdir(parents=True, exist_ok=True)
print(f"job {job['job']} · lesson {job['lesson']} · scenes {job['scenes'] or 'all'}", flush=True)

if not os.environ.get("CONTENT_STUDIO_SKIP_INSTALL"):
    # Same versions as the local .venv-clone. setuptools<81 keeps the Perth watermarker working.
    subprocess.check_call([sys.executable, "-m", "pip", "install", "-q",
                           "chatterbox-tts==0.1.7", "setuptools<81"])
t_install = time.time()

import torch  # noqa: E402  (after install on purpose)

gpu = torch.cuda.get_device_name(0) if torch.cuda.is_available() else "none (CPU)"
print(f"GPU: {gpu}", flush=True)

cmd = [sys.executable, str(inp / "clone_tts.py"), job["lesson"], str(inp / "ref.wav"),
       "--lesson-dir", str(inp), "--out", str(clips), "--name", "", *job["scenes"]]
subprocess.check_call(cmd)

result = {
    "job": job["job"],
    "gpu": gpu,
    "install_seconds": round(t_install - t_start, 1),
    "clone_seconds": round(time.time() - t_install, 1),
    "clips": sorted(p.name for p in clips.glob("*.wav")),
}
(out / "result.json").write_text(json.dumps(result, indent=2), encoding="utf8")
print(json.dumps(result), flush=True)
