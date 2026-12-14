import React from "react";
import {
  AbsoluteFill,
  Easing,
  Img,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useRemotionEnvironment,
  useVideoConfig,
} from "remotion";
import { C, FONT, MONO } from "./theme";

export const EASE = Easing.bezier(0.16, 1, 0.3, 1);
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/** 0→1 progress between frame `at` and `at + dur`, eased. */
export const prog = (frame: number, at: number, dur = 18) =>
  interpolate(frame, [at, at + dur], [0, 1], { ...clamp, easing: EASE });

/** 1 while frame is inside [from, to), with short fades at both ends. */
export const window01 = (frame: number, from: number, to: number, fade = 12) =>
  interpolate(frame, [from, from + fade, to - fade, to], [0, 1, 1, 0], clamp);

type From = "up" | "down" | "left" | "right" | "scale" | "none";

export const Reveal: React.FC<{
  at: number;
  from?: From;
  dur?: number;
  dist?: number;
  out?: number; // optional frame to fade out at
  style?: React.CSSProperties;
  children: React.ReactNode;
}> = ({ at, from = "up", dur = 20, dist = 40, out, style, children }) => {
  const frame = useCurrentFrame();
  const p = prog(frame, at, dur);
  const o = out !== undefined ? 1 - prog(frame, out, 12) : 1;
  const d = (1 - p) * dist;
  const translate =
    from === "up" ? `0px ${d}px` : from === "down" ? `0px ${-d}px` : from === "left" ? `${-d}px 0px` : from === "right" ? `${d}px 0px` : "0px 0px";
  return (
    <div
      style={{
        opacity: p * o,
        translate,
        scale: from === "scale" ? String(0.6 + 0.4 * p) : undefined,
        ...style,
      }}
    >
      {children}
    </div>
  );
};

/** Springy pop-in scale, for badges, stamps and icons. */
export const usePop = (at: number) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return spring({ frame: frame - at, fps, config: { damping: 12, stiffness: 160 } });
};

export const Pop: React.FC<{ at: number; style?: React.CSSProperties; rotate?: number; children: React.ReactNode }> = ({
  at,
  style,
  rotate = 0,
  children,
}) => {
  const s = usePop(at);
  return (
    <div style={{ scale: String(Math.max(0, s)), rotate: `${rotate * s}deg`, opacity: s > 0.01 ? 1 : 0, ...style }}>
      {children}
    </div>
  );
};

/**
 * The brand logo. A real render waits for it with Remotion's <Img>. In the app's live preview (Remotion's Player) a plain <img>
 * is used instead: <Img> there re-renders in a loop when a whole lesson of scenes is mounted at once.
 */
const Logo: React.FC<{ style: React.CSSProperties }> = ({ style }) => {
  const { isRendering } = useRemotionEnvironment();
  return isRendering ? <Img src={staticFile("brand/logo.png")} style={style} /> : <img src={staticFile("brand/logo.png")} style={style} alt="" />;
};

/** White stage with brand decoration, logo and lesson label. */
export const Stage: React.FC<{ label?: string; children: React.ReactNode; plain?: boolean }> = ({
  label,
  children,
  plain,
}) => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ backgroundColor: C.white, fontFamily: FONT, color: C.ink, overflow: "hidden" }}>
      {/* soft brand shapes */}
      <div
        style={{
          position: "absolute",
          width: 900,
          height: 900,
          borderRadius: 450,
          right: -380,
          bottom: -460,
          background: C.blueSoft,
          translate: `${Math.sin(frame / 90) * 12}px 0px`,
        }}
      />
      <div
        style={{
          position: "absolute",
          width: 260,
          height: 260,
          borderRadius: 130,
          right: 140,
          bottom: 300,
          border: `18px solid ${C.yellowSoft}`,
          translate: `0px ${Math.cos(frame / 70) * 10}px`,
        }}
      />
      <div style={{ position: "absolute", left: 0, top: 0, width: 14, height: "100%", background: C.blue }} />
      <div style={{ position: "absolute", left: 14, top: 0, width: 8, height: "100%", background: C.yellow }} />
      {!plain && (
        <>
          <Logo style={{ position: "absolute", left: 80, top: 44, height: 56 }} />
          {label && (
            <div
              style={{
                position: "absolute",
                right: 80,
                top: 52,
                fontSize: 26,
                fontWeight: 600,
                color: C.blue,
                background: C.blueSoft,
                padding: "8px 22px",
                borderRadius: 40,
              }}
            >
              {label}
            </div>
          )}
        </>
      )}
      <AbsoluteFill>{children}</AbsoluteFill>
    </AbsoluteFill>
  );
};

/** Scene heading with a growing yellow underline. */
export const Heading: React.FC<{ at?: number; children: React.ReactNode; top?: number; size?: number }> = ({
  at = 0,
  children,
  top = 140,
  size = 68,
}) => {
  const frame = useCurrentFrame();
  const p = prog(frame, at, 22);
  const u = prog(frame, at + 10, 26);
  return (
    <div style={{ position: "absolute", left: 120, top, opacity: p, translate: `0px ${(1 - p) * 30}px` }}>
      <div style={{ fontSize: size, fontWeight: 800, color: C.blue, letterSpacing: -1, lineHeight: 1.1 }}>{children}</div>
      <div style={{ height: 10, width: 220 * u, background: C.yellow, borderRadius: 6, marginTop: 14 }} />
    </div>
  );
};

export const Card: React.FC<{
  style?: React.CSSProperties;
  accent?: string;
  children: React.ReactNode;
}> = ({ style, accent, children }) => (
  <div
    style={{
      background: C.white,
      borderRadius: 28,
      boxShadow: "0 18px 50px rgba(14,19,175,0.13), 0 2px 6px rgba(14,19,175,0.08)",
      borderTop: accent ? `10px solid ${accent}` : undefined,
      padding: 36,
      ...style,
    }}
  >
    {children}
  </div>
);

/** Yellow circle with a blue tick that draws itself. */
export const Tick: React.FC<{ at: number; size?: number; color?: string; tickColor?: string }> = ({
  at,
  size = 56,
  color = C.yellow,
  tickColor = C.blue,
}) => {
  const frame = useCurrentFrame();
  const s = usePop(at);
  const d = prog(frame, at + 6, 14);
  return (
    <svg width={size} height={size} viewBox="0 0 56 56" style={{ scale: String(Math.max(0, s)), flexShrink: 0 }}>
      <circle cx="28" cy="28" r="28" fill={color} />
      <path
        d="M16 29 L25 38 L41 19"
        fill="none"
        stroke={tickColor}
        strokeWidth="6"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeDasharray="40"
        strokeDashoffset={40 * (1 - d)}
      />
    </svg>
  );
};

export const Cross: React.FC<{ at: number; size?: number }> = ({ at, size = 56 }) => {
  const s = usePop(at);
  return (
    <svg width={size} height={size} viewBox="0 0 56 56" style={{ scale: String(Math.max(0, s)), flexShrink: 0 }}>
      <circle cx="28" cy="28" r="28" fill={C.red} />
      <path d="M19 19 L37 37 M37 19 L19 37" stroke="white" strokeWidth="6" strokeLinecap="round" />
    </svg>
  );
};

/** A rubber stamp that slams in. */
export const Stamp: React.FC<{ at: number; text: string; color?: string; size?: number; rotate?: number }> = ({
  at,
  text,
  color = C.red,
  size = 64,
  rotate = -12,
}) => {
  const frame = useCurrentFrame();
  const p = prog(frame, at, 10);
  return (
    <div
      style={{
        opacity: p,
        scale: String(2.2 - 1.2 * p),
        rotate: `${rotate}deg`,
        border: `8px solid ${color}`,
        color,
        fontSize: size,
        fontWeight: 800,
        letterSpacing: 4,
        padding: "6px 30px",
        borderRadius: 16,
        background: "rgba(255,255,255,0.92)",
        display: "inline-block",
      }}
    >
      {text}
    </div>
  );
};

/** Text that types itself out starting at `at`. */
export const Typewriter: React.FC<{
  text: string;
  at: number;
  cps?: number;
  style?: React.CSSProperties;
  mono?: boolean;
  render?: (shown: string) => React.ReactNode;
}> = ({ text, at, cps = 30, style, mono, render }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const n = Math.max(0, Math.min(text.length, Math.floor(((frame - at) / fps) * cps)));
  const shown = text.slice(0, n);
  const caret = n < text.length && frame >= at && Math.floor(frame / 15) % 2 === 0;
  return (
    <span style={{ fontFamily: mono ? MONO : undefined, ...style }}>
      {render ? render(shown) : shown}
      <span style={{ opacity: caret ? 1 : 0, color: C.blue }}>|</span>
    </span>
  );
};

/** Horizontal arrow that draws from left to right. */
export const Arrow: React.FC<{ at: number; width?: number; color?: string; dir?: "right" | "down" }> = ({
  at,
  width = 120,
  color = C.yellow,
  dir = "right",
}) => {
  const frame = useCurrentFrame();
  const p = prog(frame, at, 16);
  return (
    <svg
      width={width}
      height={60}
      viewBox={`0 0 ${width} 60`}
      style={{ rotate: dir === "down" ? "90deg" : undefined, flexShrink: 0 }}
    >
      <line x1="6" y1="30" x2={6 + (width - 30) * p} y2="30" stroke={color} strokeWidth="10" strokeLinecap="round" />
      <path
        d={`M${width - 34} 12 L${width - 8} 30 L${width - 34} 48`}
        fill="none"
        stroke={color}
        strokeWidth="10"
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity={p > 0.85 ? 1 : 0}
      />
    </svg>
  );
};

export const Pill: React.FC<{ bg?: string; color?: string; size?: number; children: React.ReactNode; style?: React.CSSProperties }> = ({
  bg = C.yellow,
  color = C.blueDark,
  size = 30,
  children,
  style,
}) => (
  <span
    style={{
      background: bg,
      color,
      fontSize: size,
      fontWeight: 700,
      padding: `${size * 0.25}px ${size * 0.75}px`,
      borderRadius: size * 2,
      display: "inline-block",
      whiteSpace: "nowrap",
      ...style,
    }}
  >
    {children}
  </span>
);

/* ---------- Simple brand-styled icons ---------- */

export const PersonIcon: React.FC<{ size?: number; color?: string }> = ({ size = 140, color = C.blue }) => (
  <svg width={size} height={size} viewBox="0 0 100 100">
    <circle cx="50" cy="32" r="18" fill={color} />
    <path d="M18 92 C18 66 34 56 50 56 C66 56 82 66 82 92 Z" fill={color} />
  </svg>
);

export const CodeIcon: React.FC<{ size?: number; bugLine?: boolean }> = ({ size = 140, bugLine = true }) => (
  <svg width={size} height={size} viewBox="0 0 100 100">
    <path d="M22 8 H64 L82 26 V92 H22 Z" fill={C.blueSoft} stroke={C.blue} strokeWidth="5" strokeLinejoin="round" />
    <path d="M64 8 V26 H82" fill="none" stroke={C.blue} strokeWidth="5" strokeLinejoin="round" />
    <line x1="32" y1="40" x2="66" y2="40" stroke={C.blue} strokeWidth="5" strokeLinecap="round" />
    <line x1="32" y1="54" x2="72" y2="54" stroke={bugLine ? C.red : C.blue} strokeWidth="5" strokeLinecap="round" />
    {bugLine && <path d="M32 62 q4 -4 8 0 t8 0 t8 0 t8 0 t8 0" fill="none" stroke={C.red} strokeWidth="3" />}
    <line x1="32" y1="76" x2="58" y2="76" stroke={C.blue} strokeWidth="5" strokeLinecap="round" />
  </svg>
);

export const ScreenIcon: React.FC<{ size?: number; broken?: boolean }> = ({ size = 140, broken = true }) => (
  <svg width={size} height={size} viewBox="0 0 100 100">
    <rect x="26" y="6" width="48" height="88" rx="9" fill={C.white} stroke={C.blue} strokeWidth="5" />
    <rect x="33" y="18" width="34" height="50" rx="4" fill={broken ? C.redSoft : C.blueSoft} />
    {broken ? (
      <path d="M42 34 L58 50 M58 34 L42 50" stroke={C.red} strokeWidth="5" strokeLinecap="round" />
    ) : (
      <path d="M41 43 L48 50 L60 36" fill="none" stroke={C.green} strokeWidth="5" strokeLinecap="round" />
    )}
    <circle cx="50" cy="81" r="4" fill={C.blue} />
  </svg>
);

export const DocIcon: React.FC<{ size?: number; color?: string }> = ({ size = 140, color = C.blue }) => (
  <svg width={size} height={size} viewBox="0 0 100 100">
    <rect x="20" y="8" width="60" height="84" rx="8" fill={C.white} stroke={color} strokeWidth="5" />
    {[26, 38, 50, 62, 74].map((y, i) => (
      <line key={y} x1="31" y1={y} x2={i % 2 ? 60 : 69} y2={y} stroke={color} strokeWidth="4.5" strokeLinecap="round" opacity={0.8} />
    ))}
  </svg>
);

export const MagnifierIcon: React.FC<{ size?: number; color?: string }> = ({ size = 120, color = C.yellow }) => (
  <svg width={size} height={size} viewBox="0 0 100 100">
    <circle cx="40" cy="40" r="26" fill="rgba(255,255,255,0.35)" stroke={color} strokeWidth="10" />
    <line x1="60" y1="60" x2="88" y2="88" stroke={color} strokeWidth="13" strokeLinecap="round" />
  </svg>
);

export const BugIcon: React.FC<{ size?: number; color?: string }> = ({ size = 60, color = C.red }) => (
  <svg width={size} height={size} viewBox="0 0 100 100">
    <ellipse cx="50" cy="58" rx="22" ry="28" fill={color} />
    <circle cx="50" cy="28" r="13" fill={color} />
    {[44, 58, 72].map((y) => (
      <g key={y} stroke={color} strokeWidth="6" strokeLinecap="round">
        <line x1="28" y1={y} x2="12" y2={y - 6} />
        <line x1="72" y1={y} x2="88" y2={y - 6} />
      </g>
    ))}
    <line x1="50" y1="34" x2="50" y2="84" stroke="white" strokeWidth="3" />
  </svg>
);
