# Plan: Content Studio

**Status:** draft plan for review, v2. Nothing is built yet.

## 1. Goal

One local app that takes you from an idea or a course document to a finished, branded video, without typing commands.

- **Video types:** course explainers, ads, social posts, and more.
- **Configurable at every level:** branding, voice, captions and animation can be set once and overridden per course, per lesson or per single video.
- **Free and offline by default:** voices run on this laptop (Kokoro, Chatterbox cloning, or your own recording). Paid services are optional add-ons, never required.

## 2. What exists today (the app wraps and extends this)

| Step | Today | Tool |
|---|---|---|
| Script | Markdown file per lesson in `scripts/` | Written with Claude |
| Narration text | `extract-narration.mjs` reads the script | Node |
| Voice | Kokoro stock voices; Chatterbox voice cloning | Node / Python, offline |
| Visuals | One animated React component per scene | Remotion |
| Timing | Scene length follows its audio; `cue("phrase")` syncs visuals to words | Remotion |
| Render | `npx remotion render` (1080p MP4) | Remotion |

## 3. Core idea: layered settings

Every setting lives in one of five layers. A lower layer inherits everything from the layer above it and can override any single value.

```
Workspace defaults
  └─ Brand kit (e.g. "Content Studio QA", "Bootcamp Ads")
       └─ Course (e.g. "QA Track")
            └─ Lesson (e.g. "1.1 What Is Software Testing?")
                 └─ Video (e.g. "1.1 full explainer", "1.1 teaser for Instagram")
```

- A **video** is one output: a lesson can produce several (the full explainer, a 30-second teaser, a square social cut).
- Standalone videos (an ad, a one-off social post) attach directly to a brand kit and skip course and lesson.
- **Settings covered by the layers:** branding, voice, captions, animation style, music, video format, intro and outro, script-generation settings, and render presets.
- Every settings screen shows **where each value comes from** (for example "inherited from Course: QA Track"), with a one-click "reset to inherited".

**Acceptance criteria**
- AC-3.1 Every setting in sections 5–10 can be set at workspace, brand-kit, course, lesson and video level.
- AC-3.2 Changing a course setting updates every lesson and video in that course that has not overridden it, and leaves overridden ones unchanged.
- AC-3.3 Each setting shows its source layer. "Reset to inherited" removes the override and shows the inherited value immediately.
- AC-3.4 Settings can be exported and imported as a file, so a brand kit or course setup can be copied or shared.

## 4. Projects and dashboard

- Library of brand kits, courses, lessons and standalone videos.
- Status for every video: script, voice, visuals, captions, rendered, approved.
- Search and filter by course, type (explainer, ad, social) and status.

**Acceptance criteria**
- AC-4.1 I can create, rename, duplicate, archive and delete a course, lesson or video.
- AC-4.2 Every video shows its pipeline status, and clicking a step opens that step.
- AC-4.3 Duplicating a video copies its script, settings and voice, so I can make a variant (for example a social cut) in one click.
- AC-4.4 Deleting asks for confirmation and can be undone from an archive for 30 days.

## 5. Script generation and editing

### Generate
- **Sources:** a course document (paste, upload, or a link), a lesson outline, a product brief (for ads), or a one-line idea (for social posts).
- **Script templates per video type:**
  - Explainer: hook, objectives, concepts, worked example, recap, quiz, tasks.
  - Ad: hook in 3 seconds, problem, solution, proof, call to action.
  - Social: hook, one idea, call to action, 15–60 seconds.
- **Controls:**
  - Target length, audience level, tone, reading pace.
  - Local examples (for example Nigerian banking and naira amounts).
  - Things to always include or avoid, such as facts to verify or banned claims.
- **AI provider is a setting:**
  - Default: **a free offline model run locally with Ollama.** Quality is lower and generation is slow on this laptop: roughly a few minutes per script.
  - Optional: **Claude API** for the best script quality. It needs an API key and is billed per use.
  - The app never needs a provider just to edit or render.

### Edit
- Scene-by-scene editor: **On screen** (visual direction), **Narration**, scene type (template), and duration estimate.
- Live word count and estimated duration for the chosen voice.
- A fact-check list: claims, numbers and sources flagged for human review before voicing.
- Version history, with compare and restore.
- Import and export Markdown in today's format.

**Acceptance criteria**
- AC-5.1 From a course document and a lesson title, I can generate a complete scene-by-scene script without leaving the app.
- AC-5.2 I can generate scripts for explainer, ad and social types, and each follows its type's structure and target length to within ±15%.
- AC-5.3 Generation settings (tone, audience, length, provider) follow the layered settings in section 3.
- AC-5.4 I can regenerate a single scene without changing the others.
- AC-5.5 Generation works with no internet when the local provider is selected.
- AC-5.6 Editing narration warns me if it breaks an animation cue, and offers to re-link it.
- AC-5.7 Every script edit is saved to version history and can be restored.

## 6. Voice

- **Voice sources:**
  - **Kokoro stock voices:** offline, fast (about 2× real time on this laptop).
  - **Cloned voice:** Chatterbox, offline, slower (about 80 minutes per lesson on this laptop).
  - **Cloud clone (opt-in):** the same Chatterbox run on a free Kaggle T4 GPU through Kaggle's official command-line tool (`voice-tools/cloud_voice.py`). Minutes instead of an hour; uploads the voice sample and narration to a private Kaggle dataset. Off by default; needs a Kaggle account with phone verification and an API token stored locally, never shown in the app.
  - **Recording:** your own voice, via a teleprompter.
- **Voice library:**
  - Saved voice profiles: stock voice plus speed, or a clone from a reference sample.
  - Preview any profile on any sentence.
  - Cloning requires a consent checkbox: "this is my voice, or I have written permission".
- **Teleprompter recording:**
  - Shows one scene at a time, with record, retake and auto-trim of silence.
  - Saves straight into the video.
- **Pronunciation dictionary** per brand, course or lesson. Examples: "OTP" read as "O-T-P", "₦600,000" read as "six hundred thousand naira".
- **Generation:** voice the whole video or one scene. Waveform and playback per scene. Volume is normalised automatically.

**Acceptance criteria**
- AC-6.1 I can set a different voice at workspace, brand, course, lesson or video level.
- AC-6.2 Voicing a full 9-minute lesson with Kokoro finishes in under 10 minutes on this laptop, with no internet.
- AC-6.3 I can create a cloned voice from a 1-minute recording made or uploaded in the app; cloning cannot start until the consent box is ticked.
- AC-6.4 Regenerating one scene does not change the others.
- AC-6.5 Pronunciation rules are applied before voicing, and I can hear a preview of a rule before saving it.
- AC-6.6 In teleprompter mode I can record, play back and retake each scene, and the video picks up the new recording without manual file handling.
- AC-6.7 With cloud cloning switched on, "Clone in cloud" runs the job on Kaggle, shows its progress in the job tray, brings the clips back, backs up the ones replaced and runs the voice check, with no manual file handling. The app says clearly what is uploaded before the first run.

## 7. Animation and visuals

### Scene template library
- **Scene types:**
  - Title card
  - Bullet list with ticks
  - Two-column comparison
  - Step chain (A → B → C)
  - Definition with typewriter text
  - Worked example (steps appearing in order)
  - Chart or curve
  - Device mockup (phone, POS, laptop)
  - Stat counter
  - Quiz with countdown
  - Task cards
  - Quote
  - Call to action
  - Logo reveal
  - End card
- **Slots:** each template has text, image, icon and number slots, filled from the script or edited in a form.
- **Animation sync:** animations are timed to phrases in the narration (today's `cue` system), so visuals land on the spoken words.

### Motion styles
- Presets per video type:
  - **Explainer:** calm, clear, step by step.
  - **Ad:** fast cuts, bold kinetic text, strong call to action.
  - **Social:** punchy hook in the first 2 seconds, large text, loopable endings.
- **Controls:** animation speed, intensity, transition style (fade, slide, wipe, zoom), easing, and kinetic typography on or off.
- **Media:** background music (royalty-free files you add to the library), with automatic ducking under the voice. Sound effects on key moments.

### Custom scenes
- Scenes the templates can't express, like the POS and phone cold open in Lesson 1.1, are built with Claude's help as code, then **saved as new templates** for reuse.

**Acceptance criteria**
- AC-7.1 A new lesson can be built entirely from templates, with no code, and renders without errors.
- AC-7.2 Every Lesson 1.1 scene is available as a reusable template, or is recreated with one.
- AC-7.3 Changing the motion style at any layer changes the animation of every affected scene without editing scenes one by one.
- AC-7.4 All text stays inside the safe area for the chosen format, and nothing overlaps or clips (checked automatically before render).
- AC-7.5 Music is automatically lowered whenever the voice is speaking.
- AC-7.6 I can swap a scene's template and keep its text.

## 8. Branding

- **Brand kits** with:
  - Logo variants (full, icon, light and dark)
  - Colour palette (primary, accent, background, text, success, error)
  - Fonts (heading and body, Google Fonts or uploaded files)
  - Corner style, shadow style and background decoration
  - Intro and outro (logo sting, end card text, next-lesson card)
  - Watermark, lower-third style
- **Overridable** per course, lesson or video (section 3). For example, a partner course can carry a co-brand logo, or a campaign ad can use a special colour.
- **Contrast check:** warns when text and background colours are hard to read.

**Acceptance criteria**
- AC-8.1 I can create several brand kits and choose one per course or per standalone video.
- AC-8.2 I can override any single brand value (for example only the accent colour) for one course, lesson or video without creating a new kit.
- AC-8.3 Changing the brand kit's logo or colours updates every video that uses it the next time it is previewed or rendered.
- AC-8.4 The app warns when a text and background colour pair fails accessible contrast (WCAG AA).

## 9. Captions

- **Modes:** off, burned into the video, separate file (SRT and VTT), or both.
- **Style:** font, size, colour, background box or outline, position (bottom, middle, top), maximum characters per line, number of lines, and casing.
- **Highlight:** the current word highlighted as it's spoken ("karaoke" style), with a colour setting. Common on social video.
- **Format-aware safe zones:** captions on vertical social formats avoid each platform's button areas.
- **Timing:**
  - For generated voices, timing comes from the voice step itself.
  - For recordings, word timing comes from a free offline speech-recognition model (Whisper).
- **Editing:** captions can be edited without changing the narration audio, for example to fix spelling of a name.

**Acceptance criteria**
- AC-9.1 Every caption setting can be set per workspace, brand, course, lesson and video (section 3).
- AC-9.2 For voiced videos, captions start within 0.2 seconds of the matching speech.
- AC-9.3 Burned-in captions never overlap other on-screen text or platform safe zones (checked before render).
- AC-9.4 SRT and VTT files are exported next to the video when that mode is on.
- AC-9.5 Caption timing works offline for both generated and recorded voices.

## 10. Formats, preview and render

- **Format presets:**
  - 16:9 1080p (YouTube, LMS)
  - 9:16 1080×1920 (Reels, TikTok, Shorts)
  - 1:1 1080×1080 and 4:5 1080×1350 (feeds)
  - 720p for small files
  - Custom sizes
- **One script, many formats:** layouts adapt automatically to the aspect ratio, and per-format tweaks are allowed.
- **Preview:** a built-in player with a scene list, scrubbing, and a toggle for captions and music. It shows which scenes still use estimated timing.
- **Render queue:** progress, pause or cancel, batch rendering overnight, and "open folder". A thumbnail or cover image is exported too.
- **Review:** a "ready for review" status, a comments list per scene, then "approved".

**Acceptance criteria**
- AC-10.1 I can render the same video in 16:9, 9:16 and 1:1 without rebuilding scenes, and every layout passes the safe-area check (AC-7.4).
- AC-10.2 A 9-minute 1080p lesson renders in under 20 minutes on this laptop.
- AC-10.3 I can queue 10 videos and leave them to render unattended. A failed render does not stop the rest, and the error is shown in plain language.
- AC-10.4 Preview starts within 5 seconds of opening a video, and jumping to a scene is instant.

## 11. Non-functional requirements

- **Offline by default:** script editing, voicing, captions, preview and render work with no internet.
- **Privacy and secrets:** optional API keys are stored locally, always shown masked, and never written to logs or exported settings.
- **Runs on this laptop:** Intel i7-10610U, 16 GB RAM, no separate graphics card.
- **Plain files:** courses, scripts and settings are saved as readable files in a project folder, so they can be backed up or put under version control.
- **Recoverable:** autosave, plus an undo history per video.

**Acceptance criteria**
- AC-11.1 With the network disabled, I can take an existing script to a rendered MP4 with captions.
- AC-11.2 No API key appears in the UI (unmasked), logs, exports or error messages.
- AC-11.3 Closing the app mid-task loses at most the last 10 seconds of edits.

## 12. AI dependencies

AI is used in a few clearly separated places. Everything else is ordinary code that gives the same result every time.
By default every AI model runs locally, so there is no per-use cost and no daily limit.

### Where AI is used

| Feature | AI used | Runs where | Can I avoid it? | Main weakness |
|---|---|---|---|---|
| Script generation | Language model | Ollama locally (default) or Claude API (optional, paid) | Yes: write or paste scripts | Local models write weaker scripts and can state wrong facts; human review is required |
| Choosing scene templates for a generated script | Same language model | Same as above | Yes: pick templates by hand | May choose a poor visual; easy to change |
| Fact-check list | Same language model | Same as above | Yes | Flags claims only; it cannot confirm them |
| Stock voices | Kokoro text-to-speech | Locally | Yes: record your own voice | Can mispronounce acronyms, numbers and local terms (handled by the pronunciation list) |
| Cloned voice | Chatterbox | Locally | Yes: stock voice or recording | Slow without a graphics card (about 2–2.5 hours per 9-minute lesson on this laptop); occasionally drops or garbles words |
| Caption timing for recordings | Whisper speech recognition | Locally | Partly: generated voices already know their timing | Can mishear accents and names |
| Voice quality check | Whisper | Locally | Yes: listen manually | Rare transcription errors can cause false alarms |

### What does not use AI

Dashboard and layered settings, branding and contrast checks, animation templates and motion styles, syncing visuals to narration,
caption styling and export, format layouts and safe-area checks, music ducking, preview, rendering and the render queue.

### Rules

- **Fully AI-free path:** writing your own script, recording your own voice and picking templates by hand must work with no AI model installed. The only exception is word-level caption timing for recordings, which can be switched off (captions then fall back to sentence timing from the script).
- **Human in the loop:** AI-generated scripts can't be voiced until a person has reviewed the fact-check list.
- **Clear labelling:** every AI-produced item (script, scene, voice clip, caption) is marked as AI-generated in the app.
- **Consent for cloning:** a voice can be cloned only after the consent box is ticked, and the consent is stored with the voice profile.
- **Disclosure:** Chatterbox audio carries an inaudible watermark marking it as AI-generated, and it stays on. The render screen reminds you that some platforms (for example YouTube, TikTok and Meta) expect realistic AI voices to be labelled, especially in ads.
- **Swappable models:** each AI job (script, voice, cloning, speech recognition) goes through one adapter, so a better model can replace an old one without changing the rest of the app.
- **Custom animations** (one-off scenes like the Lesson 1.1 cold open) are built with a developer or Claude outside the app, then saved as templates. Using them afterwards needs no AI.

**Acceptance criteria**
- AC-12.1 With no AI models installed, I can produce a video from my own script and my own recording, with sentence-timed captions.
- AC-12.2 Each AI job's provider and model are shown in Settings and can be changed through the layered settings (section 3).
- AC-12.3 AI-generated scripts, scenes, voice clips and captions carry a visible "AI-generated" label in the app.
- AC-12.4 Every generated or cloned voice clip is automatically transcribed and compared with its script. Clips with missing or extra words are flagged and can be regenerated in one click.
- AC-12.5 An AI-generated script cannot be sent to voicing until every item on its fact-check list is marked reviewed.
- AC-12.6 With the default settings, no AI request leaves the computer.

## 13. Suggested technology

- **Local web app** opened in the browser at `localhost`. It's quicker to build; it can be packaged later as a Windows desktop app (Electron).
- **React UI** plus a small **Node server** that runs the existing scripts.
- **Python worker** for Chatterbox cloning, Whisper caption timing and voice quality checks.
- **Remotion** for templates, preview (Remotion Player) and rendering. It's already in the project.
- **Ollama** for free offline script generation, with Claude API as an optional provider.

## 14. Phases

| Phase | Scope | Done when |
|---|---|---|
| 1. Core | Dashboard, layered settings, script editor (import or export), voice (Kokoro, clone, record) with voice quality check, preview, render | AC-3.x, 4.x, 6.x, 10.2, 11.x, 12.1, 12.4, 12.6 pass |
| 2. Templates and branding | Scene template library from Lesson 1.1, motion styles, brand kits, music | AC-7.x, 8.x pass |
| 3. Captions and formats | Caption modes and styles, Whisper timing, 9:16, 1:1 and 4:5 layouts | AC-9.x, 10.1 pass |
| 4. Script generation | Generators for explainer, ad and social; Ollama and Claude providers; fact-check list; AI labels | AC-5.x, 12.2, 12.3, 12.5 pass |
| 5. Scale | Batch queue, review and approval, desktop packaging | AC-10.3, review flow work |

## 15. Questions to decide before building

1. **Who uses it:** only you, or other team members too? This decides how simple the UI must be, and whether it must run on other computers.
2. **Script quality vs cost:** is offline generation (free, lower quality, slower) acceptable as the default, or should Claude API be the default for scripts?
3. **Music:** do you have a royalty-free music library, or should the plan include sourcing one?
4. **Which social platforms** matter most? This sets the first safe-zone presets.
