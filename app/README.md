# Content Studio app

The interface for Content Studio, built from the Stitch designs in `../studio_ui_design/`. It runs offline: fonts and icons are bundled, and nothing calls the network.

## Run it

```sh
cd app
npm install      # first time only
npm run dev      # http://localhost:5180
```

`npm run build` type-checks the code and writes a static build to `dist/`. Preview the build with `npm run preview`.

## Themes

Light is the default. Switch themes with the sun/moon button in the top bar, the profile menu or **Settings**. The choice is saved in the browser. You can also open a URL with `?theme=dark`, `?theme=light` or `?theme=system`.

Colours are CSS variables in `src/index.css`, taken from `studio_ui_design/content_studio_design_system.md`. One class works in both themes: in dark mode the cards turn into frosted glass over the navy background.

## Your data

The app reads your real work from the project folder. A small Vite plugin (`project-files.ts`) serves an index of it at `/project/api/index`, and the files themselves under `/project/files/`:

- **Course:** the QA Track outline (modules 0 to 10, 34 lessons, from the track map) is added the first time the app opens (`src/course.ts`).
- **Scripts:** each `studio/src/lesson-*` folder is imported once into its lesson, with its scenes, narration and pronunciations. **Reload script from project** (Library menu or Script editor) imports it again and replaces your app edits.
- **Audio, stills and videos:** voiced clips in `studio/public/voiceover/<lesson>/`, scene stills in `previews/` and videos in `out/` are read again each time the app opens or regains focus. Voiced lessons use the real clip lengths, laid out like the studio timeline: lesson 1.1 shows 7:20, as rendered.

Your edits, new courses and lessons, caption edits and brand kits are saved in this browser (`localStorage`, key `cs-data-v1`). **Settings → Reset app data** clears those edits and imports the project again. Files in the project folder are never changed. Only `npm run dev` and `npm run preview` serve the project files; a plain static host does not.

## Projects

A project is a **course** (modules of lessons) or a **brand** (campaigns of ads, social and product videos). Create one with **Projects → New project**, and change it any time with **Edit details** in the project's menu:

- **Both:** name, description, audience, language, default video format (16:9, 9:16 or 1:1), voice and brand kit. You can make a new kit with its own colours from the same form.
- **Courses:** learner level, and the first modules.
- **Brands:** website, call to action, the first campaigns and product images.

Product images are saved in `projects/<project id>/assets/`. Pick one per scene in the Script editor or the Timeline inspector; the Product hero, Feature callout and Offer templates show it. Removing an image moves it to `projects/<id>/removed/`; nothing is deleted. Deleting a project removes it from the app and leaves its images on disk.

## Voicing and rendering

The app server runs voicing and rendering jobs on this laptop, one at a time (`jobs.ts`). The jobs menu in the top bar shows progress, and each job can be cancelled.

- **Lessons and videos in any project:** **Voice** in Voice Studio and **Render** in Render & export or Scenes. The app first saves the video to `projects/<project>/videos/<video>/`, then voices only the scenes that are new or whose script changed. Clips are levelled to -16 LUFS. Renders use the video's format and the Quality setting, and land in `projects/<project>/out/`. Draft renders are half size; Master is a ProRes `.mov` for editing.
- **Lessons built in `studio/src/`** (lesson 1.1, and any lesson you animate with AI): Render works from the app and writes a new, dated file to `out/`. Voicing works too; see Choosing and changing the voice.
- Voices: Michael and Bella (Kokoro, about 2× faster than real time) or your cloned voice (Chatterbox, about 20× slower than real time on this laptop; it needs `voice-samples/realvoice-ref.wav`).

See `studio/README.md` for the same steps from a terminal.

## Captions, music and downloads

- **Captions on or off:** the "Captions in the video" switch on the Captions screen (also on Render & export). Off renders without burned-in captions; the `.srt` and `.vtt` downloads still work. Lessons built in `studio/src` (QA Track) are drawn scene by scene without burned-in captions, so the switch doesn't apply to them.
- **Captions that follow the voice:** voicing a video also listens to the clips (offline Whisper) and saves when each word is spoken to `align.json`. For lessons voiced earlier, press **Sync captions to the voice** on the Captions screen. Where that hasn't been done, timing is estimated. If captions still run early or late, use **Caption delay** (seconds, + is later); it can be set per video, per project (Edit details) and for the workspace (Settings). The captions in the timeline and in the render are the same lines, so what you see is what is rendered.
- **Built-in tones:** 16 original background tones made by the app, so there is nothing to download and no licence to worry about: Explainer (Clear Focus, Warm Classroom, Curious Minds, Deep Think, Sunny Steps), Ad (Big Launch, Bold Statement, Feel Good, Night Drive), Social (Quick Beat, Chill Scroll, Pop Pulse, Story Time) and Product (Clean Showcase, Premium Glow, Studio Light). Press **Hear it** to audition one. Each render composes the tone to the exact length of the video: the tempo is nudged a few percent so a whole number of bars fits, and the music ends on its home chord and fades out as the video ends. Set a default tone per video type in Settings, a default for a project in Projects → Edit details, or choose one per video in Scenes → Music. The tones are defined in `voice-tools/tones.json` and composed by `voice-tools/make_tone.py`.
- **Music:** Scenes → Music. A video can use the default (a project's, or the workspace's tone for its video type), its own tone or song, which replaces the default, or none. Songs are uploaded to `projects/<project>/music/`. The volume slider changes the music only, and music can lower itself while the narrator speaks. Every song is levelled to −18 LUFS in the render, so the same slider setting sounds the same for any song. The timeline plays the music with the narration so you can balance them before rendering.
- **Finished videos:** Render & export shows where the next render will be saved, and each finished video has **Download** and **Show in folder** buttons (also in the video player). Videos in other projects are saved as `projects/<project>/out/<video>.mp4` and a re-render replaces the file; QA Track lessons get a new dated file in `out/` every time.

Settings inherit: Workspace → Project → Lesson or video → Scene. An override shows a "Reset to …" link where you set it.

## Screens

| Route | Screen |
| --- | --- |
| `#/home` | Home: the lesson you're working on, its pipeline stages, latest render, your videos |
| `#/courses` | Projects: create and edit courses and brand projects, modules or campaigns, lessons or videos, product images; filter by type, status, project and brand kit |
| `#/scripts` | Script editor: scenes, narration, pronunciations, fact-check list that gates voicing |
| `#/voice` | Voice studio: plays each scene's voiced clips, reads unvoiced scenes aloud, reference-voice recorder |
| `#/timeline` | Scenes and timeline: player with the real narration, scene stills and waveforms; inspector, tracks, split |
| `#/brand` | Brand kits: palette, logo mark, watermark, music bed, assignments, previews |
| `#/captions` | Captions: style, line length, per-line edits and timing, `.srt` and `.vtt` download |
| `#/renders` | Render: your videos in `out/` (watch them here), formats and quality, the terminal command |
| `#/settings` | Theme, workspace defaults, shortcuts, project status, reset app data |

Durations are estimated at 150 words a minute until a lesson is voiced. Voicing times use speeds measured on this laptop: Kokoro about 2× faster than real time, the Chatterbox clone about 11× slower.

## Audio

**Read aloud** (`src/audio.ts`) uses the system's speech voices. It prefers offline voices, warns if you pick an online one, applies the lesson's pronunciations, and reads sentence by sentence so long scenes aren't cut off. It previews pacing and wording; it is not the lesson voice.

**The reference recorder** in Voice studio makes the `voice-samples/realvoice-ref.wav` that `voice-tools/clone_tts.py` clones from:

1. It measures the room's noise floor for 1.5 seconds before you speak.
2. It records raw audio: echo cancellation, noise suppression and auto-gain are off by default, because browser processing changes the voice the clone learns.
3. It checks the take for clipping, length (10 seconds minimum, 15 to 30 best), speech level over room noise (30 dB or more is best) and level.
4. It trims silence (keeping 0.3 s of room tone), removes rumble below 80 Hz, resamples to 24 kHz mono 16-bit (the format `prepare_reference.sh` makes), and normalises the peak to −1 dBFS. The boost stops before room noise would rise above −60 dBFS.

Play the take back, then **Save WAV** and move it to `voice-samples/realvoice-ref.wav`.

## Draft with AI (Claude Code)

**Draft with AI** in the Script editor writes a script with Claude Code, the command-line tool, signed in with your Claude subscription. Nothing is billed to an API key: the app removes `ANTHROPIC_API_KEY` from the environment it runs Claude Code in.

- Say what the video should cover, and choose the length, tone, and whether to start from a blank page or improve your current script. Claude also sees the project's audience, language, level or call to action (Projects → Edit details).
- The job joins the same queue as voicing and rendering, so a draft waits for a running render and never slows it down. You can close the window; you get a notification when it is ready.
- You review the draft first. Nothing in your script changes until you choose **Use this script**, **Replace my scenes** or **Add after my scenes**. The claims it made (numbers, dates, prices) go on the fact-check list.
- Claude Code runs with every tool turned off in an empty folder, so it can only write text; it can't read your files. What you type in the brief is sent to Anthropic, and each draft uses your plan's allowance.
- The app finds Claude Code on the PATH or in the VS Code extension (the newest copy). Set `CONTENT_STUDIO_CLAUDE` to a `claude` program to use another. It must be signed in (run `claude` once).
- Lessons built in `studio/src` (QA Track) can't be redrafted: their scenes are fixed by their design.

**Draft all empty lessons:** the project's menu in Projects has **Draft all empty lessons with AI…**. Pick the lessons, a length and a tone; the app queues one draft per lesson and runs them one after another (about 30 seconds each). Each finished draft is put into its lesson by itself, but only if that lesson is still empty, so text you wrote is never replaced. A banner in Projects shows progress, with **Stop the rest**. Drafts are low priority: a render, voicing or compression you start meanwhile goes first.

- **From your own notes:** QA Track lessons are written from `projects/qa-track/lesson-notes.json`, which holds each lesson's objectives, content, worked example, real-world example, exercise and quiz answers, taken from the track map doc. Edit that file to change what a lesson covers. Claude also gets the lesson before and after it, and lesson 1.1's finished script as the model for structure, voice and pacing.
- **Marked as drafts:** each lesson shows **AI draft · review** until you open it and press **Mark as reviewed**. The claims it made go on the lesson's fact-check list, which must still be ticked before Send to Voice.
- **Saved as files:** each draft is also written to `projects/<project>/scripts/<number>-<title>.md` in the same format as `scripts/1.1-what-is-software-testing.md` (scenes with On screen and Narration), never over an existing file, so the scripts exist outside the browser.
- **Video look:** these lessons are drawn by the general-purpose video (title cards, bullet slides, quote cards, end card), not scene-by-scene animations like lesson 1.1. To animate a lesson by hand, build it in `studio/src` from its script file.

## Live preview and the scene chat

- **Live preview in Scenes:** for any lesson that exists in the studio (lesson 1.1 and every lesson animated with AI) the preview is Remotion's own player, not a picture. Switch between **Animated scene** (the selected scene, looping), **Whole lesson** (the whole video; the timeline playhead and the selected scene follow it, and clicking a scene or the tracks jumps the player there) and **Still image**. It plays your real narration and the real animation, so what you see is what a render draws. Music is not included. Space plays and pauses. Lessons without a studio version (videos in other projects, or lessons not yet animated) keep the still preview.
- **Change a scene with AI:** under the preview, **Change scene N with AI** is a chat. Describe the change in plain words ("make the text bigger", "bring the phone in from the left"). Claude rewrites only that scene (about 45 to 60 seconds), the code is checked, and the preview updates by itself. The reply says what changed, and **Undo this change** puts the previous version back exactly (the old versions are in `studio/src/lesson-N-M/scenes/backups/`). Later requests know the earlier ones. The chat is kept per scene, and it needs Claude Code like Animate with AI. Plain stand-in scenes are designed by the first request.
- **How it works:** the app imports the studio's lesson code through Vite (`vite.config.ts` aliases `@studio` and Remotion's player to `studio/`, one copy of React for both), so it needs `npm run dev` (or a build made after the lesson was animated). The logo in `studio/src/kit.tsx` uses a plain image outside real renders; renders are unchanged.

## Choosing and changing the voice

Voice a lesson or video from **Voice Studio** or straight from **Scenes** (the timeline):

- **Pick the voice:** the voice menu at the top of the timeline (and the cards in Voice Studio) offers My voice (clone), Michael and Bella. Choosing one sets it for that lesson only; a project default is set in Projects → Edit details and a workspace default in Settings.
- **Voice it:** **Voice N scenes** in the timeline header voices every scene that has no audio. Select a scene to voice just that one (**Voice this scene**).
- **Change a voice that already exists:** **Re-voice…** (timeline menu, the scene's inspector, or Voice Studio) asks which voice should replace it, shows how long each voice takes, and copies the current audio to a backup folder first, so you can always put it back: `voiceover-sets/<lesson>-replaced-<date and time>/` for lessons built in `studio/src`, `projects/<project>/videos/<video>/voiceover-backups/<date and time>/` for other videos. Captions are synced to the new voice automatically. Renders you made earlier keep the old voice until you render again.
- A run is one job in the queue, with progress and Cancel in the timeline header and the jobs menu in the top bar.

## Animate with AI (like lesson 1.1)

**Animate with AI** in the Script editor turns a lesson's script into animated scenes in the style of lesson 1.1: cards, icons drawn from shapes, charts and checklists, each element appearing when the narrator says it. You trigger it lesson by lesson, so nothing runs that you didn't ask for.

- **How:** Claude Code writes one scene file at a time (about a minute each; a 14-scene lesson takes roughly 20 minutes). It is given the studio's building blocks (`studio/src/kit.tsx`), three finished lesson 1.1 scenes as examples, and the scene's narration, and it has **no tools**: it only returns text, and the app saves each scene as `studio/src/lesson-N-M/scenes/SceneNN.tsx` at a path the app chooses.
- **Checks:** every file is checked for allowed imports only (no network, randomness or other libraries), every `cue("phrase")` must be an exact phrase from the narration, and the TypeScript compiler must accept it. A file that fails goes back to Claude with the errors, and a scene that still fails gets a plain stand-in layout, so the lesson always renders. A preview image of every scene is rendered (this also catches scenes that crash) and shows in the scene list.
- **Per scene:** in Scenes, select a scene and press **Redo this animation…** (or **Animate this scene…** for a plain one), with a note such as "bigger icons, keep the text short". Previous versions are kept in `scenes/backups/`. **Just update the script and timing** keeps the animations and refreshes the narration after you edit the script; nothing is sent to Claude.
- **Then:** voice the lesson (Voice Studio) and render it like lesson 1.1. Music, captions and lightweight copies work as for any lesson.
- **Where things live:** each animated lesson is a folder `studio/src/lesson-N-M/` with a hidden `.animate.json` listing which scenes are animated. `studio/src/generated/registry.ts` is rewritten by the app to register them as compositions (`Lesson-1-2`, `L12-scene-01`); don't edit it by hand. Lessons built by hand, such as 1.1, are never touched.
- **Needs Claude Code**, signed in (see Draft with AI). Animating a lesson sends its narration to Anthropic and uses your plan's allowance, about one request per scene. Animation jobs wait behind renders, voicing and compression.

## Lighter videos

On Render & export, **Make lighter** on any finished `.mp4` writes a smaller copy next to it and keeps the original. **Lightweight** (recommended) is about half the size; **Smallest** is smaller still. Turn on **Also save a lightweight copy** to make one with every render.

Measured on lesson 1.1 (7:20, 1080p): 41.7 MB became 19.1 to 20.0 MB. Same resolution, frame rate, length and loudness (−18.1 LUFS); picture similarity 0.9985 (SSIM) and 51.7 dB (PSNR), which is visually identical. Most of the saving is the audio, which was 320 kbps. It is re-encoded as H.264 at CRF 24 with 112 kbps AAC, so it plays everywhere. It takes about 2.5 minutes for a 7-minute video.

## Not connected yet

Speech checks still run from the command line (`voice-tools/check_voice.py`).

## Layout

```
project-files.ts       Vite plugin: index and files from studio/, previews/, out/, projects/
jobs.ts                export, voicing and rendering jobs
src/
  App.tsx              shell, breadcrumbs, routing
  store.tsx            your data, saved in the browser; project import; inheritance; toasts
  course.ts            the QA Track outline
  audio.ts             read-aloud and the reference-voice recorder
  router.tsx           hash routes
  components/Shell.tsx rail, top bar, engine status, notifications, command palette, toasts
  components/Common.tsx scene preview, dialogs, lesson picker, caption splitting
  components/ui.tsx    chips, bars, inheritance chip, menus, empty states
  screens/             one file per screen
```
