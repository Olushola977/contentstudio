import narration from "./narration.json";
import durations from "./durations.json";
import { buildPlan, makeCue } from "../timeline";

export const LESSON_ID = "1.1";
export const LABEL = "Lesson 1.1 · What Is Software Testing?";
export const PLAN = buildPlan(LESSON_ID, narration, durations);

export const scene = (id: string) => {
  const plan = PLAN.scenes.find((s) => s.id === id);
  if (!plan) throw new Error(`Unknown scene ${id}`);
  return { plan, cue: makeCue(plan), dur: plan.durationInFrames };
};
