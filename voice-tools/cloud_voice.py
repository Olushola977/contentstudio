"""Clone a lesson's narration on a free Kaggle GPU, then bring the clips back into the studio.

Usage (from voice-tools/):
  .venv-clone/Scripts/python cloud_voice.py <lessonId> [sceneId ...] [--ref FILE] [--user NAME]
                                            [--dry-run] [--no-check]

  .venv-clone/Scripts/python cloud_voice.py 1.1                 whole lesson
  .venv-clone/Scripts/python cloud_voice.py 1.1 scene-01 scene-11   only those scenes

What it does:
  1. Uploads narration.json, pronunciations.json, the reference voice and clone_tts.py as a
     PRIVATE Kaggle dataset (<user>/content-studio-voice-input). Opt-in: this leaves your computer.
  2. Pushes cloud/run_clone.py as a private Kaggle notebook on a T4 GPU and runs it.
  3. Waits, downloads the clips, backs up the clips they replace to voiceover-sets/,
     updates durations.json, and runs the Whisper check (check_voice.py).

One-time setup: a Kaggle account with phone verification (needed for GPU and internet),
then an API token from kaggle.com/settings saved as %USERPROFILE%/.kaggle/access_token
(or kaggle.json). This script never prints the token.
"""
import importlib.util
import json
import shutil
import subprocess
import sys
import time
import wave
from datetime import datetime
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
STUDIO = ROOT / "studio"
WORK = HERE / "cloud" / ".work"
DATASET_SLUG = "content-studio-voice-input"
KERNEL_SLUG = "content-studio-clone-voice"
DEFAULT_REF = ROOT / "voice-samples" / "realvoice-ref.wav"
POLL_SECONDS = 30
MAX_WAIT = 3 * 3600


def kaggle_cmd():
    # "python -m kaggle" keeps working if the project folder is moved or renamed;
    # the venv's kaggle.exe launcher has the old absolute path baked in.
    # find_spec checks the package exists without importing it (importing kaggle signs in).
    if importlib.util.find_spec("kaggle"):
        return [sys.executable, "-m", "kaggle"]
    exe = shutil.which("kaggle") or sys.exit("Kaggle CLI not found: pip install kaggle six")
    return [exe]


def kaggle(*args, check=True):
    """Run the Kaggle CLI and return its output. Output never contains the token."""
    r = subprocess.run([*kaggle_cmd(), *args], capture_output=True, text=True, encoding="utf8", errors="replace")
    text = (r.stdout + r.stderr).strip()
    if check and r.returncode != 0:
        sys.exit(f"kaggle {' '.join(args[:2])} failed:\n{text}")
    return r.returncode, text


def kaggle_username(override):
    if override:
        return override
    try:
        from kaggle.api.kaggle_api_extended import KaggleApi
        api = KaggleApi()
        api.authenticate()
        name = api.config_values.get("username")
    except BaseException:  # the library exits on missing credentials; give a clearer message
        name = None
    if not name:
        sys.exit("No Kaggle credentials found. Create an API token at kaggle.com/settings and save it as\n"
                 f"  {Path.home() / '.kaggle' / 'access_token'}\n(see the header of this script).")
    return name


def parse_args(argv):
    opts = {"ref": DEFAULT_REF, "user": None, "dry": False, "check": True}
    rest, it = [], iter(argv)
    for a in it:
        if a == "--ref":
            opts["ref"] = Path(next(it)).resolve()
        elif a == "--user":
            opts["user"] = next(it)
        elif a == "--dry-run":
            opts["dry"] = True
        elif a == "--no-check":
            opts["check"] = False
        else:
            rest.append(a)
    if not rest:
        sys.exit(__doc__)
    return rest[0], rest[1:], opts


def stage(lesson, scenes, ref, user, job_id):
    lesson_dir = STUDIO / "src" / f"lesson-{lesson.replace('.', '-')}"
    if not (lesson_dir / "narration.json").exists():
        sys.exit(f"no narration.json for lesson {lesson} in {lesson_dir}")
    if not ref.exists():
        sys.exit(f"reference voice not found: {ref}")
    shutil.rmtree(WORK, ignore_errors=True)
    data, kernel = WORK / "dataset", WORK / "kernel"
    data.mkdir(parents=True)
    kernel.mkdir()

    shutil.copy(lesson_dir / "narration.json", data)
    pron = lesson_dir / "pronunciations.json"
    (data / "pronunciations.json").write_text(pron.read_text(encoding="utf8") if pron.exists() else "{}", encoding="utf8")
    shutil.copy(ref, data / "ref.wav")
    shutil.copy(HERE / "clone_tts.py", data)
    (data / "job.json").write_text(json.dumps({"job": job_id, "lesson": lesson, "scenes": scenes}), encoding="utf8")
    (data / "dataset-metadata.json").write_text(json.dumps({
        "title": DATASET_SLUG, "id": f"{user}/{DATASET_SLUG}", "licenses": [{"name": "other"}],
    }, indent=2), encoding="utf8")

    shutil.copy(HERE / "cloud" / "run_clone.py", kernel)
    (kernel / "kernel-metadata.json").write_text(json.dumps({
        "id": f"{user}/{KERNEL_SLUG}", "title": KERNEL_SLUG, "code_file": "run_clone.py",
        "language": "python", "kernel_type": "script", "is_private": True,
        "enable_gpu": True, "enable_internet": True,
        "dataset_sources": [f"{user}/{DATASET_SLUG}"], "competition_sources": [], "kernel_sources": [],
    }, indent=2), encoding="utf8")
    return data, kernel


def upload_dataset(data, user, job_id):
    ds = f"{user}/{DATASET_SLUG}"
    code, _ = kaggle("datasets", "status", ds, check=False)
    if code == 0:
        print("Updating your private input dataset...", flush=True)
        kaggle("datasets", "version", "-p", str(data), "-m", f"job {job_id}", "-q")
    else:
        print("Creating your private input dataset (first run)...", flush=True)
        kaggle("datasets", "create", "-p", str(data), "-q")  # private unless -u is passed
    for _ in range(40):  # the new version must be ready before the notebook mounts it
        _, out = kaggle("datasets", "status", ds, check=False)
        if "ready" in out.lower():
            return
        time.sleep(15)
    sys.exit("Kaggle did not finish processing the dataset in 10 minutes; try again later.")


def run_kernel(kernel, user):
    ref = f"{user}/{KERNEL_SLUG}"
    print("Starting the GPU run on Kaggle (T4)...", flush=True)
    kaggle("kernels", "push", "-p", str(kernel), "--accelerator", "NvidiaTeslaT4")
    t0, last = time.time(), ""
    time.sleep(POLL_SECONDS)
    while time.time() - t0 < MAX_WAIT:
        _, out = kaggle("kernels", "status", ref, check=False)
        state = out.lower()
        label = next((s for s in ("complete", "error", "cancel", "running", "queued") if s in state), state[-60:])
        if label != last:
            print(f"  {int(time.time() - t0):>5}s  {label}", flush=True)
            last = label
        if label in ("complete", "error", "cancel"):
            return label
        time.sleep(POLL_SECONDS)
    sys.exit(f"Still not finished after {MAX_WAIT // 3600} h. Check kaggle.com/code/{ref}")


def wav_seconds(path):
    with wave.open(str(path), "rb") as w:
        return round(w.getnframes() / w.getframerate(), 3)


def bring_back(lesson, user, job_id, state):
    dl = WORK / "output"
    shutil.rmtree(dl, ignore_errors=True)
    dl.mkdir(parents=True)
    kaggle("kernels", "output", f"{user}/{KERNEL_SLUG}", "-p", str(dl), "-o", "-q", check=False)
    result_path = dl / "result.json"
    if state != "complete" or not result_path.exists():
        logs = sorted(dl.glob("*.log"))
        tail = logs[0].read_text(encoding="utf8", errors="replace")[-3000:] if logs else "(no log downloaded)"
        sys.exit(f"The Kaggle run ended with '{state}'. End of its log:\n{tail}")
    result = json.loads(result_path.read_text(encoding="utf8"))
    if result["job"] != job_id:
        sys.exit("Downloaded output belongs to an older run; nothing was changed. Try again.")

    target = STUDIO / "public" / "voiceover" / lesson
    target.mkdir(parents=True, exist_ok=True)
    backup = ROOT / "voiceover-sets" / f"{lesson}-before-cloud-{job_id}"
    dur_path = STUDIO / "src" / f"lesson-{lesson.replace('.', '-')}" / "durations.json"
    durations = json.loads(dur_path.read_text(encoding="utf8")) if dur_path.exists() else {}
    keys = []
    for name in result["clips"]:
        src, dst = dl / "clips" / name, target / name
        if dst.exists():
            backup.mkdir(parents=True, exist_ok=True)
            shutil.copy(dst, backup / name)
        shutil.copy(src, dst)
        key = Path(name).stem
        durations[key] = wav_seconds(dst)
        keys.append(key)
    dur_path.write_text(json.dumps(durations, indent=2), encoding="utf8")
    print(f"GPU: {result['gpu']} - setup {result['install_seconds']}s - cloning {result['clone_seconds']}s")
    print(f"Updated {len(keys)} clips in {target}")
    if backup.exists():
        print(f"Previous clips saved in {backup}")
    return keys


def main():
    lesson, scenes, opts = parse_args(sys.argv[1:])
    job_id = datetime.now().strftime("%Y%m%d-%H%M%S")
    user = opts["user"] or ("dry-run-user" if opts["dry"] else kaggle_username(None))
    data, kernel = stage(lesson, scenes, opts["ref"], user, job_id)
    print(f"Prepared job {job_id}: lesson {lesson}, scenes {' '.join(scenes) or 'all'}")
    print("Note: your voice sample and this lesson's narration are uploaded to a PRIVATE Kaggle dataset.")
    if opts["dry"]:
        print(f"Dry run: nothing uploaded. Staged files are in {WORK}")
        return
    t0 = time.time()
    upload_dataset(data, user, job_id)
    state = run_kernel(kernel, user)
    keys = bring_back(lesson, user, job_id, state)
    print(f"Total time {int(time.time() - t0)}s.")
    if opts["check"]:
        print("Checking the clips with Whisper...", flush=True)
        subprocess.run([sys.executable, str(HERE / "check_voice.py"), lesson, *keys])
    print(f"Next: cd studio && node scripts/check-cues.mjs {lesson} && npx remotion render <composition> <out.mp4>")


if __name__ == "__main__":
    main()
