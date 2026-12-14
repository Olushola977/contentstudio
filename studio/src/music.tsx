import React from "react";
import { staticFile, useVideoConfig } from "remotion";
import { Audio } from "@remotion/media";
import { FPS } from "./theme";

/** A background music track for a whole video. `src` is a file in the public folder, already levelled by scripts/level-music.mjs. */
export type MusicProp = {
  src: string;
  /** 0 to 1: how loud the music is next to the narration (its loudness is set when the file is levelled). */
  volume: number;
  /** Lower the music while the narrator speaks. */
  duck: boolean;
};

const FADE_IN = 1 * FPS;
const FADE_OUT = 2 * FPS;
const DUCK = 0.4; // music level while someone is speaking, as a share of its normal level (about -8 dB)
const RAMP = 9; // frames to move between the two levels

const ramp = (x: number) => Math.min(1, Math.max(0, x));

/**
 * Plays the music under the whole video: fades in and out, loops if it is shorter than the video, and
 * (when `duck` is on) dips while narration is playing. `speech` lists [from, to) frames of narration.
 */
export const MusicBed: React.FC<{ music?: MusicProp; speech: [number, number][] }> = ({ music, speech }) => {
  const { durationInFrames } = useVideoConfig();
  if (!music || music.volume <= 0) return null;
  const level = (frame: number) => {
    const fade = Math.min(ramp(frame / FADE_IN), ramp((durationInFrames - frame) / FADE_OUT));
    let talking = 0;
    if (music.duck) {
      for (const [a, b] of speech) {
        const v = Math.min(ramp((frame - (a - RAMP)) / RAMP), ramp((b + RAMP - frame) / RAMP));
        if (v > talking) talking = v;
        if (talking >= 1) break;
      }
    }
    return music.volume * fade * (1 - (1 - DUCK) * talking);
  };
  return <Audio src={staticFile(music.src)} loop volume={level} />;
};
