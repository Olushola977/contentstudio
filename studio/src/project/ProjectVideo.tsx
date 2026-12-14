import React from "react";
import { AbsoluteFill, Img, Sequence, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import type { CalculateMetadataFunction } from "remotion";
import { Audio } from "@remotion/media";
import { TransitionSeries, linearTiming } from "@remotion/transitions";
import { fade } from "@remotion/transitions/fade";
import { FONT } from "../theme";
import { EASE } from "../kit";
import { FADE, SIZES, captionLines, planVideo, type PlannedScene, type VideoSpec } from "./spec";
import { MusicBed } from "../music";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ease = (frame: number, at: number, dur = 20) => interpolate(frame, [at, at + dur], [0, 1], { ...clamp, easing: EASE });

/** Shown in Remotion Studio until a video is chosen with --props. */
export const EMPTY_SPEC: VideoSpec = {
  id: "none", project: "", kind: "brand", title: "Project video", format: "16:9",
  colors: { ground: "#070A2E", primary: "#0E13AF", accent: "#FFC20E", secondary: "#5A5FD6" }, mark: "CS",
  captions: { show: false, maxChars: 42, size: 24, position: "Lower safe zone" },
  scenes: [{ id: "none", template: "Intro card", title: "Render a project video from the app", sub: "or: node scripts/render-project.mjs <project> <video>", text: "" }],
};

export const calculateProjectMetadata: CalculateMetadataFunction<VideoSpec> = ({ props }) => {
  const { width, height } = SIZES[props.format] ?? SIZES["16:9"];
  return { width, height, durationInFrames: planVideo(props).total, fps: 30 };
};

/* ------------------------------------------------------------------ pieces */

type Ctx = { spec: VideoSpec; scene: PlannedScene; portrait: boolean; square: boolean; u: number };

/** Scales design sizes (made for a 1080-px short side) to the video. */
const useUnit = () => {
  const { width, height } = useVideoConfig();
  return Math.min(width, height) / 1080;
};

const Background: React.FC<{ spec: VideoSpec }> = ({ spec }) => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const drift = interpolate(frame, [0, durationInFrames], [0, 6], clamp);
  const { ground, primary, secondary } = spec.colors;
  return (
    <AbsoluteFill style={{ background: `radial-gradient(120% 90% at ${20 + drift}% 10%, ${primary} 0%, ${ground} 62%)` }}>
      <div style={{ position: "absolute", right: "-12%", bottom: "-28%", width: "58%", aspectRatio: "1", borderRadius: "50%", background: secondary, opacity: 0.28 }} />
    </AbsoluteFill>
  );
};

const Logo: React.FC<{ spec: VideoSpec; size: number; style?: React.CSSProperties }> = ({ spec, size, style }) =>
  spec.logo ? (
    <Img src={staticFile(`assets/${spec.logo}`)} style={{ height: size, maxWidth: size * 3, objectFit: "contain", ...style }} />
  ) : (
    <div style={{ width: size, height: size, borderRadius: size * 0.2, background: spec.colors.primary, color: spec.colors.accent, display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 800, fontSize: size * 0.42, ...style }}>
      {spec.mark}
    </div>
  );

const Corner: React.FC<{ spec: VideoSpec; u: number }> = ({ spec, u }) => (
  <div style={{ position: "absolute", top: 48 * u, right: 56 * u, opacity: 0.9 }}>
    <Logo spec={spec} size={72 * u} />
  </div>
);

const Bar: React.FC<{ color: string; at: number; u: number; center?: boolean }> = ({ color, at, u, center }) => {
  const p = ease(useCurrentFrame(), at, 18);
  return <div style={{ height: 10 * u, width: 140 * u * p, borderRadius: 99, background: color, alignSelf: center ? "center" : "flex-start" }} />;
};

const Rise: React.FC<{ at: number; children: React.ReactNode; style?: React.CSSProperties; dist?: number }> = ({ at, children, style, dist = 40 }) => {
  const p = ease(useCurrentFrame(), at);
  return <div style={{ opacity: p, translate: `0px ${(1 - p) * dist}px`, ...style }}>{children}</div>;
};

/** A product image that settles in, then drifts slowly. */
const Product: React.FC<{ file: string; at?: number; style?: React.CSSProperties; glow?: string }> = ({ file, at = 6, style, glow }) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const s = spring({ frame: frame - at, fps, config: { damping: 14, stiffness: 120 } });
  const drift = interpolate(frame, [0, durationInFrames], [1, 1.06], clamp);
  const float = Math.sin(frame / 28) * 6;
  return (
    <div style={{ position: "relative", display: "flex", alignItems: "center", justifyContent: "center", ...style }}>
      {glow && <div style={{ position: "absolute", width: "78%", aspectRatio: "1", borderRadius: "50%", background: glow, opacity: 0.35 * s, filter: "blur(40px)" }} />}
      <Img src={staticFile(`assets/${file}`)}
        style={{ position: "relative", width: "100%", height: "100%", objectFit: "contain", opacity: s, scale: String((0.85 + 0.15 * s) * drift), translate: `0px ${float}px`, filter: "drop-shadow(0 30px 50px rgba(0,0,0,0.45))" }} />
    </div>
  );
};

const bullets = (sub: string) => sub.split(/\s*(?:[·;|•]|\n)\s*/).map((x) => x.trim()).filter(Boolean);

const Copy: React.FC<Ctx & { big?: boolean; center?: boolean; children?: React.ReactNode }> = ({ spec, scene, u, big, center, children }) => {
  const items = bullets(scene.sub);
  const align = center ? "center" : "left";
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 26 * u, alignItems: center ? "center" : "flex-start", textAlign: align }}>
      {scene.title && (
        <Rise at={4}><div style={{ color: "white", fontWeight: 700, fontSize: (big ? 96 : 76) * u, lineHeight: 1.08, letterSpacing: -1 * u }}>{scene.title}</div></Rise>
      )}
      <Bar color={spec.colors.accent} at={12} u={u} center={center} />
      {items.length > 1 ? (
        <div style={{ display: "flex", flexDirection: "column", gap: 18 * u }}>
          {items.map((b, i) => (
            <Rise key={i} at={18 + i * 10} dist={24}>
              <div style={{ display: "flex", gap: 18 * u, alignItems: "baseline", color: "rgba(255,255,255,0.92)", fontSize: 44 * u, lineHeight: 1.25 }}>
                <span style={{ width: 16 * u, height: 16 * u, borderRadius: 99, background: spec.colors.accent, flexShrink: 0, translate: `0 ${-4 * u}px` }} />
                {b}
              </div>
            </Rise>
          ))}
        </div>
      ) : scene.sub ? (
        <Rise at={18}><div style={{ color: "rgba(255,255,255,0.82)", fontSize: 46 * u, lineHeight: 1.3, maxWidth: 1300 * u }}>{scene.sub}</div></Rise>
      ) : null}
      {children}
    </div>
  );
};

const CtaButton: React.FC<{ spec: VideoSpec; u: number; at: number }> = ({ spec, u, at }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = spring({ frame: frame - at, fps, config: { damping: 11, stiffness: 150 } });
  const pulse = 1 + Math.max(0, Math.sin((frame - at) / 9)) * 0.03;
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14 * u, alignItems: "inherit" }}>
      <div style={{ scale: String(Math.max(0, s) * pulse), padding: `${24 * u}px ${48 * u}px`, borderRadius: 99, background: spec.colors.accent, color: spec.colors.ground, fontWeight: 700, fontSize: 48 * u, boxShadow: "0 20px 40px rgba(0,0,0,0.35)" }}>
        {spec.cta || "Learn more"}
      </div>
      {spec.website && <Rise at={at + 12}><div style={{ color: "rgba(255,255,255,0.85)", fontSize: 38 * u }}>{spec.website}</div></Rise>}
    </div>
  );
};

/** Image beside the words in landscape; above them in portrait and square. */
const Split: React.FC<Ctx & { image?: string; imageShare?: number; children: React.ReactNode; glow?: string }> = ({ portrait, square, u, image, imageShare = 0.46, children, glow }) => {
  const pad = 110 * u;
  if (!image) return <AbsoluteFill style={{ padding: pad, justifyContent: "center" }}>{children}</AbsoluteFill>;
  if (portrait || square) {
    return (
      <AbsoluteFill style={{ padding: pad, paddingTop: 150 * u, flexDirection: "column", gap: 60 * u }}>
        <Product file={image} glow={glow} style={{ flex: portrait ? `0 0 ${imageShare * 100}%` : "1 1 0", minHeight: 0 }} />
        <div style={{ flex: portrait ? "1 1 0" : "0 0 auto", display: "flex", flexDirection: "column", justifyContent: "flex-start" }}>{children}</div>
      </AbsoluteFill>
    );
  }
  return (
    <AbsoluteFill style={{ padding: pad, flexDirection: "row", alignItems: "center", gap: 80 * u }}>
      <div style={{ flex: "1 1 0" }}>{children}</div>
      <Product file={image} glow={glow} style={{ flex: `0 0 ${imageShare * 100}%`, height: "80%" }} />
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ templates */

const SceneView: React.FC<Ctx> = (ctx) => {
  const { spec, scene, u } = ctx;
  const { accent } = spec.colors;
  switch (scene.template) {
    case "Intro card":
      return (
        <Split {...ctx} image={scene.image}>
          <Rise at={0}><Logo spec={spec} size={110 * u} style={{ marginBottom: 40 * u }} /></Rise>
          <Copy {...ctx} big />
        </Split>
      );
    case "Product hero":
      return <Split {...ctx} image={scene.image} imageShare={ctx.portrait ? 0.55 : 0.52} glow={accent}><Copy {...ctx} big /></Split>;
    case "Feature callout":
      return (
        <Split {...ctx} image={scene.image} glow={accent}>
          <Rise at={2}><div style={{ alignSelf: "flex-start", padding: `${10 * u}px ${24 * u}px`, borderRadius: 99, background: accent, color: spec.colors.ground, fontWeight: 700, fontSize: 32 * u, marginBottom: 24 * u, display: "inline-block" }}>Feature</div></Rise>
          <Copy {...ctx} />
        </Split>
      );
    case "Offer and call to action":
      return (
        <Split {...ctx} image={scene.image} imageShare={0.4} glow={accent}>
          <Copy {...ctx} big><div style={{ marginTop: 20 * u }}><CtaButton spec={spec} u={u} at={30} /></div></Copy>
        </Split>
      );
    case "End card":
      return (
        <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", padding: 110 * u, gap: 40 * u, textAlign: "center" }}>
          <Rise at={0}><Logo spec={spec} size={180 * u} /></Rise>
          <Copy {...ctx} center />
          {spec.kind === "brand" && (spec.cta || spec.website) && <CtaButton spec={spec} u={u} at={26} />}
        </AbsoluteFill>
      );
    case "Quote card":
      return (
        <AbsoluteFill style={{ padding: 140 * u, justifyContent: "center", gap: 30 * u }}>
          <Rise at={0}><div style={{ color: accent, fontSize: 220 * u, lineHeight: 0.6, fontWeight: 800 }}>“</div></Rise>
          <Rise at={6}><div style={{ color: "white", fontSize: 72 * u, fontWeight: 600, lineHeight: 1.2 }}>{scene.title}</div></Rise>
          {scene.sub && <Rise at={20}><div style={{ color: "rgba(255,255,255,0.75)", fontSize: 40 * u }}>{scene.sub}</div></Rise>}
        </AbsoluteFill>
      );
    default:
      // Title and bullets, and any template the generic video doesn't draw yet.
      return <Split {...ctx} image={scene.image}><Copy {...ctx} /></Split>;
  }
};

const Captions: React.FC<{ spec: VideoSpec; scene: PlannedScene; u: number; portrait: boolean }> = ({ spec, scene, u, portrait }) => {
  const own = spec.captions.lines;
  // The app's lines are in seconds from the start of the scene; the estimate is from the start of the narration.
  const frame = useCurrentFrame() - (own ? 0 : scene.audioStart);
  const lines = React.useMemo(
    () => own ? own.filter((l) => l.scene === scene.id).map((l) => ({ text: l.text, from: Math.round(l.from * 30), to: Math.round(l.to * 30) }))
      : captionLines(scene.text, scene.audioFrames, spec.captions.maxChars),
    [own, scene, spec.captions.maxChars]);
  const line = lines.find((l) => frame >= l.from && frame < l.to);
  if (!line) return null;
  const pos = spec.captions.position;
  return (
    // In 9:16, Reels, TikTok and Shorts cover the bottom fifth and the top with their own buttons.
    <AbsoluteFill style={{ justifyContent: pos === "Top" ? "flex-start" : pos === "Center" ? "center" : "flex-end", alignItems: "center", padding: `${(pos === "Top" ? (portrait ? 260 : 170) : portrait ? 420 : 90) * u}px ${80 * u}px` }}>
      <div style={{ background: "rgba(0,0,0,0.62)", border: `${2 * u}px solid rgba(255,255,255,0.14)`, color: "white", padding: `${14 * u}px ${30 * u}px`, borderRadius: 18 * u, fontSize: spec.captions.size * (portrait ? 2.4 : 2) * u, fontWeight: 600, textAlign: "center", lineHeight: 1.3, maxWidth: "90%" }}>
        {line.text}
      </div>
    </AbsoluteFill>
  );
};

const PlannedSceneView: React.FC<{ spec: VideoSpec; scene: PlannedScene }> = ({ spec, scene }) => {
  const { width, height } = useVideoConfig();
  const u = useUnit();
  const ctx: Ctx = { spec, scene, portrait: height > width * 1.2, square: Math.abs(height - width) < 10, u };
  return (
    <AbsoluteFill style={{ fontFamily: FONT }}>
      <Background spec={spec} />
      <SceneView {...ctx} />
      {scene.template !== "End card" && scene.template !== "Intro card" && <Corner spec={spec} u={u} />}
      {scene.hasAudio && (
        <Sequence from={scene.audioStart} durationInFrames={scene.audioFrames} layout="none">
          <Audio src={staticFile(`videos/${spec.id}/voiceover/${scene.id}.wav`)} />
        </Sequence>
      )}
      {spec.captions.show && scene.text.trim() && <Captions spec={spec} scene={scene} u={u} portrait={ctx.portrait} />}
    </AbsoluteFill>
  );
};

/** Frames where narration plays, for ducking the music. */
const speechRanges = (scenes: PlannedScene[]) => {
  let start = 0;
  const out: [number, number][] = [];
  for (const s of scenes) {
    if (s.hasAudio) out.push([start + s.audioStart, start + s.audioStart + s.audioFrames]);
    start += s.durationInFrames - FADE;
  }
  return out;
};

export const ProjectVideo: React.FC<VideoSpec> = (spec) => {
  const { scenes } = planVideo(spec);
  const ranges = React.useMemo(() => speechRanges(scenes), [scenes]);
  return (
    <AbsoluteFill>
    <MusicBed music={spec.music ? { src: `videos/${spec.id}/music-leveled.wav`, volume: spec.music.volume / 100, duck: spec.music.duck } : undefined} speech={ranges} />
    <TransitionSeries>
      {scenes.map((s, i) => (
        <React.Fragment key={s.id}>
          {i > 0 && <TransitionSeries.Transition presentation={fade()} timing={linearTiming({ durationInFrames: FADE })} />}
          <TransitionSeries.Sequence name={s.title || s.id} durationInFrames={s.durationInFrames}>
            <PlannedSceneView spec={spec} scene={s} />
          </TransitionSeries.Sequence>
        </React.Fragment>
      ))}
    </TransitionSeries>
    </AbsoluteFill>
  );
};
