/*
 * A project video exported by the app (projects/<project>/videos/<video>/video.json).
 * scripts/render-project.mjs adds `durations` from durations.json and renders it with
 * projects/<project>/ as the public folder, so files resolve as assets/<image> and videos/<video>/voiceover/<scene>.wav.
 */
import { FPS } from "../theme";

export type Format = "16:9" | "9:16" | "1:1";

export type SpecScene = {
  id: string;
  template: string;
  title: string;
  sub: string;
  /** Narration; empty for a silent scene. */
  text: string;
  /** File name in the project's assets/ folder. */
  image?: string;
};

export type VideoSpec = {
  /** Folder name under videos/. */
  id: string;
  project: string;
  kind: "course" | "brand";
  title: string;
  format: Format;
  colors: { ground: string; primary: string; accent: string; secondary: string };
  /** Logo file in assets/, or none (then `mark` is shown). */
  logo?: string;
  mark: string;
  cta?: string;
  website?: string;
  captions: {
    show: boolean; maxChars: number; size: number; position: "Lower safe zone" | "Center" | "Top";
    /** The caption lines as the app shows them, in seconds from the start of their scene. Without them, lines are estimated. */
    lines?: { scene: string; text: string; from: number; to: number }[];
  };
  /** Background music: `file` is in the project's music/ folder; render-project.mjs levels it first. */
  music?: { file?: string; /** A built-in tone (voice-tools/tones.json), composed to the video's length. */ tone?: string; volume: number; duck: boolean };
  scenes: SpecScene[];
  /** Seconds of voiced audio per scene id, from durations.json. */
  durations?: Record<string, number>;
};

export const SIZES: Record<Format, { width: number; height: number }> = {
  "16:9": { width: 1920, height: 1080 },
  "9:16": { width: 1080, height: 1920 },
  "1:1": { width: 1080, height: 1080 },
};

// The same rhythm as the course lessons (studio/src/timeline.ts), with a shorter hold at the end.
export const LEAD = 12; // quiet before narration
export const TAIL = 24; // after narration
export const FADE = 15; // cross-fade between scenes
export const END_TAIL = 2 * FPS; // the last scene holds a little longer
export const SILENT = 3 * FPS; // a scene without narration

export type PlannedScene = SpecScene & { durationInFrames: number; audioFrames: number; hasAudio: boolean; audioStart: number };

export function planVideo(spec: VideoSpec) {
  const n = spec.scenes.length;
  const scenes: PlannedScene[] = spec.scenes.map((s, i) => {
    const last = i === n - 1;
    const secs = spec.durations?.[s.id];
    if (!s.text.trim()) return { ...s, durationInFrames: SILENT + (last ? END_TAIL : 0), audioFrames: 0, hasAudio: false, audioStart: 0 };
    // Not voiced yet: estimate about 15 characters a second, so drafts still preview.
    const audioFrames = Math.ceil((secs ?? s.text.length / 15) * FPS);
    return { ...s, audioFrames, hasAudio: secs !== undefined, audioStart: LEAD, durationInFrames: LEAD + audioFrames + (last ? END_TAIL : TAIL) };
  });
  const total = Math.max(1, scenes.reduce((a, s) => a + s.durationInFrames, 0) - FADE * Math.max(0, n - 1));
  return { scenes, total };
}

/** Caption lines for a scene: at most maxChars each, timed by their position in the narration. */
export function captionLines(text: string, audioFrames: number, maxChars: number) {
  const words = text.trim().split(/\s+/).filter(Boolean);
  const lines: { text: string; from: number; to: number }[] = [];
  const total = text.trim().length || 1;
  let line: string[] = [];
  let pos = 0;
  let start = 0;
  const flush = (end: number) => {
    if (!line.length) return;
    lines.push({ text: line.join(" "), from: Math.round((start / total) * audioFrames), to: Math.round((end / total) * audioFrames) });
    line = [];
    start = end;
  };
  for (const w of words) {
    if (line.length && [...line, w].join(" ").length > maxChars) flush(pos);
    line.push(w);
    pos += w.length + 1;
    if (/[.!?]["”']?$/.test(w)) flush(pos);
  }
  flush(total);
  return lines;
}
