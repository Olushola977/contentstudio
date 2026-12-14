// Lessons made with "Animate with AI" in the app. Rewritten by the app each time one is animated: don't edit by hand.
import type React from "react";
import type { ScenePlan } from "../timeline";
import { Lesson as Lesson_1_2, SceneWithAudio as Scenes_1_2 } from "../lesson-1-2/Lesson";
import { PLAN as Plan_1_2 } from "../lesson-1-2/plan";

export type GeneratedLesson = {
  /** "1-2" for lesson 1.2 */
  id: string;
  number: string;
  Lesson: React.FC;
  SceneWithAudio: React.FC<{ id: string }>;
  PLAN: { scenes: ScenePlan[]; total: number };
};

export const GENERATED: GeneratedLesson[] = [
  { id: "1-2", number: "1.2", Lesson: Lesson_1_2, SceneWithAudio: Scenes_1_2, PLAN: Plan_1_2 },
];
