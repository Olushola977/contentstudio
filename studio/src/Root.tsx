import React from "react";
import { Composition, Folder } from "remotion";
import { FPS, H, W } from "./theme";
import { Lesson11, SceneWithAudio } from "./lesson-1-1/Lesson";
import { PLAN as PLAN_11 } from "./lesson-1-1/plan";
import { EMPTY_SPEC, ProjectVideo, calculateProjectMetadata } from "./project/ProjectVideo";
import { GENERATED } from "./generated/registry";

export const RemotionRoot: React.FC = () => {
  return (
    <>
      {/* Videos from other projects, exported by the app. Size and length come from the video: see scripts/render-project.mjs. */}
      <Composition id="ProjectVideo" component={ProjectVideo} defaultProps={EMPTY_SPEC} calculateMetadata={calculateProjectMetadata}
        width={1920} height={1080} fps={FPS} durationInFrames={90} />
      {/* Lessons animated from the app (see src/generated/registry.ts). Same naming as lesson 1.1: Lesson-1-2, and L12-scene-01 for stills. */}
      {GENERATED.map((g) => (
        <React.Fragment key={g.id}>
          <Composition id={`Lesson-${g.id}`} component={g.Lesson} width={W} height={H} fps={FPS} durationInFrames={g.PLAN.total} />
          <Folder name={`Lesson-${g.id}-Scenes`}>
            {g.PLAN.scenes.map((s) => (
              <Composition key={s.id} id={`L${g.id.replace("-", "")}-${s.id}`} component={g.SceneWithAudio} defaultProps={{ id: s.id }} width={W} height={H} fps={FPS} durationInFrames={s.durationInFrames} />
            ))}
          </Folder>
        </React.Fragment>
      ))}
      <Composition id="Lesson-1-1" component={Lesson11} defaultProps={{}} width={W} height={H} fps={FPS} durationInFrames={PLAN_11.total} />
      <Folder name="Lesson-1-1-Scenes">
        {PLAN_11.scenes.map((s) => (
          <Composition
            key={s.id}
            id={`L11-${s.id}`}
            component={SceneWithAudio}
            defaultProps={{ id: s.id }}
            width={W}
            height={H}
            fps={FPS}
            durationInFrames={s.durationInFrames}
          />
        ))}
      </Folder>
    </>
  );
};
