import narration from "./narration.json";
import durations from "./durations.json";
import { buildPlan, makeCue } from "../timeline";

export const LESSON_ID = "1.2";
export const LABEL = "Lesson 1.2 · The Seven Testing Principles";
export const PLAN = buildPlan(LESSON_ID, narration, durations);

export const scene = (id: string) => {
  const plan = PLAN.scenes.find((s) => s.id === id);
  if (!plan) throw new Error(`Unknown scene ${id}`);
  // Lenient cues: if the narration is edited and a phrase disappears, the animation starts with the scene instead of failing.
  return { plan, cue: makeCue(plan, true), dur: plan.durationInFrames };
};
