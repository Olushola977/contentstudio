import React from "react";
import { AbsoluteFill, Sequence, staticFile } from "remotion";
import { Audio } from "@remotion/media";
import { TransitionSeries, linearTiming } from "@remotion/transitions";
import { fade } from "@remotion/transitions/fade";
import { FADE } from "../timeline";
import { MusicBed, type MusicProp } from "../music";
import { PLAN, scene } from "./plan";
import { S01ColdOpen } from "./scenes/S01ColdOpen";
import { S02Title } from "./scenes/S02Title";
import { S03WhatTesting } from "./scenes/S03WhatTesting";
import { S04WhyTest } from "./scenes/S04WhyTest";
import { S05ErrorDefectFailure } from "./scenes/S05ErrorDefectFailure";
import { S06Subtleties } from "./scenes/S06Subtleties";
import { S07OtpExample } from "./scenes/S07OtpExample";
import { S08VerVal } from "./scenes/S08VerVal";
import { S09TestingVsQa } from "./scenes/S09TestingVsQa";
import { S10CostCurve } from "./scenes/S10CostCurve";
import { S11CrowdStrike } from "./scenes/S11CrowdStrike";
import { S12Recap } from "./scenes/S12Recap";
import { S13CheckYourself } from "./scenes/S13CheckYourself";
import { S14Outro } from "./scenes/S14Outro";

export const SCENE_COMPONENTS: Record<string, React.FC> = {
  "scene-01": S01ColdOpen,
  "scene-02": S02Title,
  "scene-03": S03WhatTesting,
  "scene-04": S04WhyTest,
  "scene-05": S05ErrorDefectFailure,
  "scene-06": S06Subtleties,
  "scene-07": S07OtpExample,
  "scene-08": S08VerVal,
  "scene-09": S09TestingVsQa,
  "scene-10": S10CostCurve,
  "scene-11": S11CrowdStrike,
  "scene-12": S12Recap,
  "scene-13": S13CheckYourself,
  "scene-14": S14Outro,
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

/** `music` is optional: the app passes it with --props when a lesson has a background track. */
export const Lesson11: React.FC<{ music?: MusicProp }> = ({ music }) => (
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
