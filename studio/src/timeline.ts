import { FPS } from "./theme";

export type NarrationScene = { id: string; title: string; segments: string[] };
export type Durations = Record<string, number>;

export const LEAD = 12; // frames of quiet before narration starts in each scene
export const TAIL = 24; // frames after narration ends
export const FADE = 15; // cross-fade overlap between scenes
export const QUIZ_PAUSE = 5 * FPS; // silent countdown after each quiz question

export type Segment = { file: string; text: string; start: number; dur: number; hasAudio: boolean };
export type ScenePlan = {
  id: string;
  title: string;
  segments: Segment[];
  pauses: { start: number; dur: number }[];
  durationInFrames: number;
};

export function buildPlan(
  lessonId: string,
  narration: NarrationScene[],
  durations: Durations,
  extraTailLast = 4 * FPS,
): { scenes: ScenePlan[]; total: number } {
  const scenes = narration.map((s, sceneIdx) => {
    const multi = s.segments.length > 1;
    let t = LEAD;
    const segments: Segment[] = [];
    const pauses: { start: number; dur: number }[] = [];
    s.segments.forEach((text, i) => {
      const key = multi ? `${s.id}-${i}` : s.id;
      // Until audio exists, estimate from text length (~15 characters per second).
      const secs = durations[key] ?? text.length / 15;
      const dur = Math.ceil(secs * FPS);
      segments.push({ file: `voiceover/${lessonId}/${key}.wav`, text, start: t, dur, hasAudio: durations[key] !== undefined });
      t += dur;
      if (multi) {
        pauses.push({ start: t, dur: QUIZ_PAUSE });
        t += QUIZ_PAUSE;
      }
    });
    const tail = sceneIdx === narration.length - 1 ? extraTailLast : TAIL;
    return { id: s.id, title: s.title, segments, pauses, durationInFrames: t + tail };
  });
  const total = scenes.reduce((a, s) => a + s.durationInFrames, 0) - FADE * (scenes.length - 1);
  return { scenes, total };
}

/**
 * Returns cue(phrase): the frame (within the scene) where `phrase` is roughly spoken,
 * estimated from its character position in the narration segment.
 */
export function makeCue(plan: ScenePlan, lenient = false) {
  return (phrase: string, offsetSec = 0): number => {
    for (const seg of plan.segments) {
      const idx = seg.text.indexOf(phrase);
      if (idx >= 0) {
        return Math.round(seg.start + (idx / seg.text.length) * seg.dur + offsetSec * FPS);
      }
    }
    // Lessons made in the app set `lenient`: if the narration was edited and a phrase is gone, the animation
    // starts with the scene instead of stopping the render. Hand-made lessons keep the strict check.
    if (lenient) return Math.round(LEAD + offsetSec * FPS);
    throw new Error(`Cue "${phrase}" not found in ${plan.id}`);
  };
}
