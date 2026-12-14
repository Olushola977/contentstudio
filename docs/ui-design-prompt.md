# UI design prompt: Content Studio

Design a desktop app called **Content Studio**, an offline studio that turns course scripts into finished branded videos: lesson explainers, ads and social clips. It runs fully on the user's laptop with no cloud services. Behind the interface are a scene-based video engine, offline voices (stock voices plus a clone of the creator's own voice), and offline speech recognition that times captions and checks narration.

Use the reference image only as a guide to **visual language**. Do not copy its layout or content. Take from it: dark layered glass cards, soft cinematic gradient lighting, generous rounding, a thin icon rail, a large hero card with a frosted stats strip, small live charts, and a media table with thumbnails, status dots and sparklines. Keep that premium, calm, media-first feel. Swap its warm orange tones for the Content Studio brand palette.

## Who uses it, and the core feeling

A course creator or instructional designer. They are not a video editor. They should feel they are **directing**, not editing: write or generate a script, pick a voice, press go, review, publish. Simple things should be one click. Deep control should be one level down. Long jobs should never block the app.

## Brand and visual system

- **Palette:**
  - Background: deep navy #070A2E to #0B0F4A, with a soft radial glow of brand blue #0E13AF behind the hero areas.
  - Cards: frosted glass, white at 6–10% opacity, 1px borders of white at 10%, background blur.
  - Text: white #FFFFFF primary, #B8BCE0 secondary.
  - Accent: yellow #FFC20E for the main action, active states, the playhead and chart highlights.
  - Secondary accent: #5A5FD6.
  - Status: green #17A663 (ready), amber #FFC20E (working), red #E5383B (needs attention).
  - Also provide a light theme: white base, #E8E9FB surfaces, blue #0E13AF primary, yellow accents.
- **Type:** Poppins (SemiBold for headings, Regular and Medium for UI). Consolas for timecodes and file names. Use tabular numbers for every duration and stat.
- **Shape and depth:** 20–24px radius on cards, 12px on controls, pill-shaped chips. Show depth through layered blur and gentle glow, not heavy drop shadows.
- **Motion:** 150–250ms ease-out. Cards rise slightly on hover. Progress rings fill smoothly. Respect reduced-motion settings.
- **Grid:** 8pt grid, 1440×900 base frame, responsive down to 1280×720.

## App shell

- **Left icon rail**, as in the reference:
  - Home
  - Courses
  - Scripts
  - Voice
  - Scenes and Timeline
  - Brand Kits
  - Captions
  - Renders
  - Settings at the bottom
  - A notifications bell with a badge for finished jobs
- **Top bar:**
  - A breadcrumb: Workspace › Course › Lesson › Video.
  - Global search.
  - A **job tray** showing a live mini progress ring for voice cloning and rendering. These jobs can take an hour, so they must always be visible and must never block other work.
  - The profile avatar.
- **Inherited settings:** any setting can come from Workspace, Brand Kit, Course, Lesson or Video. Show a small chip on each setting saying where its value comes from, for example "from Course". Changing it creates an override, shown with a yellow dot and a one-click "reset to inherited".

## Screens to design

1. **Home dashboard.** Base this on the reference's composition.
   - **Hero card:** "Continue Lesson 1.2" with a still from the lesson, its stage progress (Script → Voice → Scenes → Captions → Render) and a primary yellow "Resume" button.
   - **Frosted stats strip:**
     - Videos rendered
     - Total runtime
     - Voice minutes generated
     - Clips needing review
   - **Side cards:**
     - **Render queue:** live progress and an estimated time left.
     - **Voice health:** the share of clips that passed the speech check this week, shown as a sparkline.
   - **Bottom table "Recent videos":**
     - Thumbnail with its duration
     - Title and type tag (Explainer / Ad / Social)
     - Voice used
     - Caption status
     - Status dot (Draft, Voicing, Needs review, Rendered)
     - Row action menu
2. **Course and lesson library.**
   - A tree of course › module › lesson › video cards, with a stage progress bar on each.
   - Bulk actions such as "voice all lessons" or "render all formats".
   - Filters by type, status and brand kit.
3. **Script editor.**
   - A split view: script on the left, split into scenes; a live scene preview on the right.
   - "Generate script" opens a panel for topic, audience, length, tone and video type. Generated text is clearly badged **AI-generated** and has a required **Fact-check** checklist that must be ticked off before voicing.
   - A pronunciation helper underlines terms such as "1.1", "POS" or "naira". It suggests how each should be spoken and has a play-sample button.
4. **Voice studio.**
   - A voice gallery of cards for stock voices, each with play-sample.
   - A **My voice** card showing clone status and consent recorded.
   - A **record-a-sample** flow with a teleprompter, input level meter and noise check.
   - Per-scene clip list, with each clip showing:
     - Waveform
     - Duration
     - A **speech-check result**, for example "Heard: 'pure stamina'. Expected: 'POS terminal'", with differing words highlighted
     - One-click **Regenerate**, with older takes kept and A/B comparison
   - Speed estimate: "This lesson: about 80 minutes in your voice, about 6 minutes with a stock voice."
5. **Scenes and timeline editor.** This is the hero editing screen.
   - **Centre:** a large preview player with safe-zone overlays for 16:9, 9:16 and 1:1.
   - **Below the player:** a multi-track timeline (scenes, narration waveform, captions, music with a ducking curve, brand overlays). Include a yellow playhead, snapping, zoom, and J/K/L plus Space keyboard controls.
   - **Left:** a scene list with thumbnails and template names, for example "Cost curve", "Hub with 6 cards", "Quiz with countdown".
   - **Right:** an inspector for the selected scene's template, its text, the narration phrase each animation starts on (shown as small markers on the waveform), motion style and transition.
6. **Brand kits.**
   - Logo, colours, fonts, lower-thirds, intro and outro cards, music bed, watermark.
   - A live preview across formats.
   - Assign the kit to a course, lesson or single video. Show where each kit is used.
7. **Captions.**
   - Mode: burned-in, sidecar file, or both.
   - Style presets: lesson, ad and social karaoke styles with word highlighting.
   - Font, size, position and maximum characters per line, with a safe-zone preview per format.
   - A timing editor that edits text inline against the waveform.
8. **Render and export.**
   - Format presets (YouTube 16:9, Reels/TikTok 9:16, LinkedIn 1:1, a 15-second ad cut).
   - Quality settings.
   - A queue showing estimated time left, a "notify me" option, and an output folder link.
   - Completed renders show a thumbnail, file size and an "open in player" action.

## Must-have UX details

- Clear empty, loading, error and success states on every screen, for example "No voice sample yet. Record 60 seconds".
- Every long job shows its stage, progress, time left and a cancel button, and survives navigating away.
- Mark AI-made content (scripts, cloned audio, auto captions) with a consistent small AI badge.
- Keyboard-first: a command palette (Ctrl+K), shortcuts shown in tooltips, visible focus rings.
- Accessibility: text contrast of at least 4.5:1 on glass surfaces (add a darker scrim behind text where needed), hit targets of at least 32px, and status never shown by colour alone (always pair it with an icon or label).
- Use realistic sample content from a QA course: "Lesson 1.1 · What Is Software Testing?", "Lesson 1.2 · The Seven Testing Principles", a scene called "CrowdStrike, July 2024", narration times such as 7:20, and voices named "My voice (clone)" and "Michael (stock)".

## Deliverables

- High-fidelity frames for all 8 screens in the dark theme, plus Home and Timeline in the light theme.
- A component sheet: buttons, chips, inheritance chips, glass cards, stat tiles, progress rings, waveform clips, timeline tracks, table rows, AI badge, status dots, inputs, toasts.
- Specs for colour tokens, type scale, spacing and radius.
- A prototype flow: create lesson → generate script → fact-check → voice → fix a flagged clip → render 16:9 and 9:16.
