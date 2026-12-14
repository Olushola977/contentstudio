// Everything the app's Timeline needs to play lessons live (with Remotion's Player). Not used by renders.
import { GENERATED } from "../generated/registry";
import { Lesson11, SceneWithAudio as SceneWithAudio11 } from "../lesson-1-1/Lesson";
import { PLAN as PLAN_11 } from "../lesson-1-1/plan";

export const PREVIEW = [
  { id: "1-1", number: "1.1", Lesson: Lesson11, SceneWithAudio: SceneWithAudio11, PLAN: PLAN_11 },
  ...GENERATED,
];
