import React from "react";
import { AbsoluteFill, Sequence, staticFile } from "remotion";
import { Audio } from "@remotion/media";
import { TransitionSeries, linearTiming } from "@remotion/transitions";
import { fade } from "@remotion/transitions/fade";
import { FADE } from "../timeline";
import { MusicBed, type MusicProp } from "../music";
import { PLAN, scene } from "./plan";
import { Scene01 } from "./scenes/Scene01";
import { Scene02 } from "./scenes/Scene02";
import { Scene03 } from "./scenes/Scene03";
import { Scene04 } from "./scenes/Scene04";
import { Scene05 } from "./scenes/Scene05";
import { Scene06 } from "./scenes/Scene06";
import { Scene07 } from "./scenes/Scene07";
import { Scene08 } from "./scenes/Scene08";
import { Scene09 } from "./scenes/Scene09";
import { Scene10 } from "./scenes/Scene10";
import { Scene11 } from "./scenes/Scene11";
import { Scene12 } from "./scenes/Scene12";
import { Scene13 } from "./scenes/Scene13";
import { Scene14 } from "./scenes/Scene14";
import { Scene15 } from "./scenes/Scene15";
import { Scene16 } from "./scenes/Scene16";
import { Scene17 } from "./scenes/Scene17";
import { Scene18 } from "./scenes/Scene18";

export const SCENE_COMPONENTS: Record<string, React.FC> = {
  "scene-01": Scene01,
  "scene-02": Scene02,
  "scene-03": Scene03,
  "scene-04": Scene04,
  "scene-05": Scene05,
  "scene-06": Scene06,
  "scene-07": Scene07,
  "scene-08": Scene08,
  "scene-09": Scene09,
  "scene-10": Scene10,
  "scene-11": Scene11,
  "scene-12": Scene12,
  "scene-13": Scene13,
  "scene-14": Scene14,
  "scene-15": Scene15,
  "scene-16": Scene16,
  "scene-17": Scene17,
  "scene-18": Scene18,
};

/** One scene with its narration audio. */
export const SceneWithAudio: React.FC<{ id: string }> = ({ id }) => {
  const Comp = SCENE_COMPONENTS[id];
  const { plan } = scene(id);
  return (
    <AbsoluteFill>
      <Comp />
      {plan.segments.filter((seg) => seg.hasAudio).map((seg) => (
        <Sequence key={seg.file} from={seg.start} durationInFrames={seg.dur} layout="none">
          <Audio src={staticFile(seg.file)} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};

/** Frames where narration plays, for ducking the music. */
const SPEECH = (() => {
  let start = 0;
  const out: [number, number][] = [];
  for (const s of PLAN.scenes) {
    for (const seg of s.segments) if (seg.hasAudio) out.push([start + seg.start, start + seg.start + seg.dur]);
    start += s.durationInFrames - FADE;
  }
  return out;
})();

export const Lesson: React.FC<{ music?: MusicProp }> = ({ music }) => (
  <AbsoluteFill>
    <MusicBed music={music} speech={SPEECH} />
    <TransitionSeries>
      {PLAN.scenes.map((s, i) => (
        <React.Fragment key={s.id}>
          {i > 0 && <TransitionSeries.Transition presentation={fade()} timing={linearTiming({ durationInFrames: FADE })} />}
          <TransitionSeries.Sequence name={s.title} durationInFrames={s.durationInFrames}>
            <SceneWithAudio id={s.id} />
          </TransitionSeries.Sequence>
        </React.Fragment>
      ))}
    </TransitionSeries>
  </AbsoluteFill>
);
