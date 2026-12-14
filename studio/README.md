# Content Studio: course explainer videos

Remotion project. Narration is generated offline and free (no API keys), with animated visuals in brand colours (white, blue `#0E13AF`, yellow `#FFC20E`).

## Pipeline for one lesson (example: 1.1)

1. Script lives in `../scripts/1.1-what-is-software-testing.md` (scenes with **On screen** and **Narration**).
2. Extract narration: `node scripts/extract-narration.mjs ../scripts/1.1-....md src/lesson-1-1/narration.json`
3. Generate the voice (from `../voice-tools/`), with either option:
   - **Kokoro stock voice:** `node kokoro-tts.mjs 1.1 am_michael` (or only some scenes: `node kokoro-tts.mjs 1.1 am_michael scene-07`)
   - **Cloned voice:** first `bash prepare_reference.sh my-recording.m4a ref.wav`, then
     `.venv-clone/Scripts/python clone_tts.py 1.1 ref.wav`
   - **Cloned voice on a free Kaggle GPU (opt-in, minutes instead of about 80):**
     `.venv-clone/Scripts/python cloud_voice.py 1.1` (or only some scenes: `... cloud_voice.py 1.1 scene-01 scene-11`).
     Uploads the narration and `voice-samples/realvoice-ref.wav` (change with `--ref`) to a private Kaggle dataset,
     runs `cloud/run_clone.py` on a T4, downloads the clips, backs up replaced clips to `../voiceover-sets/`,
     updates durations and runs the voice check. `--dry-run` prepares the files without uploading.
     One-time setup: Kaggle account with phone verification, then an API token from kaggle.com/settings
     saved as `%USERPROFILE%/.kaggle/access_token`. Never paste the token into chat or commit it.
   All options write `public/voiceover/1.1/*.wav` and `src/lesson-1-1/durations.json`.
   Then check the words with Whisper: `.venv-clone/Scripts/python check_voice.py 1.1` (flags clips that differ from the script).
   Add `--out <dir>` to write test samples somewhere else without touching the lesson.
4. Check visual cues match the narration: `node scripts/check-cues.mjs 1.1`
5. Preview: `npx remotion studio` · Render: `npx remotion render src/index.ts Lesson-1-1 ../out/lesson-1.1.mp4`

Scene lengths come from the audio. Visuals are timed with `cue("phrase")`, which finds the phrase in the narration
and estimates when it is spoken, so edits to narration keep visuals roughly in sync.

## Audio utilities

- `scripts/wav-profile.mjs <file.wav>`: loudness per half second (`#` speech, `.` silence).
- `scripts/gap-finder.mjs <file.wav> [limitSec] [minGapSec]`: lists silent gaps.
- `scripts/trim-start.mjs <lesson> <key>=<seconds>`: cuts the start of a clip and updates durations.

## Videos from other projects (brands, other courses)

Videos made in the app for any project other than these lessons use one general-purpose composition, `ProjectVideo`
(`src/project/`). It draws each scene from the app's template, title, subtitle, product image and narration, in the
project's colours and logo, with burned-in captions, at 16:9, 9:16 or 1:1.

The app does all of this from its buttons (Voice Studio, Render & export); these are the same steps by hand:

1. The app writes the video to `../projects/<project>/videos/<video>/`: `video.json` (design), `narration.json` and `pronunciations.json`.
2. Voice it (from `../voice-tools/`):
   `node kokoro-tts.mjs <video> am_michael --lesson-dir ../projects/<project>/videos/<video>`
   or `.venv-clone/Scripts/python clone_tts.py <video> ../voice-samples/realvoice-ref.wav --lesson-dir ../projects/<project>/videos/<video>`.
   Clips go to `<video folder>/voiceover/`, lengths to `durations.json`.
3. Level the clips to -16 LUFS: `node level-clips.mjs ../projects/<project>/videos/<video>/voiceover`
4. Render: `node scripts/render-project.mjs <project> <video> --quality draft|high|master`
   writes `../projects/<project>/out/<video>[-draft|-master].mp4` (`.mov` for master). Draft is half size.
   The project folder is used as Remotion's public folder, so images load from `assets/`.
5. Captions and music: `video.json` carries the caption lines (seconds from the start of each scene, as the app timed them) and the music setting.
   `../voice-tools/align_captions.py --narration N --clips DIR --out align.json` finds when each word is spoken (offline Whisper);
   the app uses it to time the captions. `scripts/level-music.mjs <song> <out.wav>` levels a song to -18 LUFS, which `render-project.mjs` does for you.
   Built-in tones: `node scripts/make-tone.mjs <tone id> <seconds> <out.wav>` composes one (ids are in `../voice-tools/tones.json`); a `music: { tone, volume, duck }` setting in `video.json` makes `render-project.mjs` compose it to the video's length first.
   Lesson compositions such as `Lesson-1-1` accept an optional `music` input: `--props='{"music":{"src":"music/bed.wav","volume":0.25,"duck":true}}'` with the levelled file in `public/music/`.
