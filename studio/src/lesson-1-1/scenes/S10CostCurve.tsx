import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { Heading, Pill, Pop, Reveal, Stage, prog } from "../../kit";
import { C } from "../../theme";
import { LABEL, scene } from "../plan";

const PHASES = ["Requirements", "Design", "Code", "Test", "Production"];
const X0 = 220;
const X1 = 1220;
const Y0 = 880;
const Y1 = 400;

export const S10CostCurve: React.FC = () => {
  const frame = useCurrentFrame();
  const { cue } = scene("scene-10");
  const tStart = cue("Defects found late");
  const tBuilt = cue("built on top of them");
  const tHundred = cue("a hundred times");
  const tCareful = cue("Be careful");
  const tDirection = cue("The direction is real");
  const tSources = cue("you check your sources");

  const draw = interpolate(frame, [tStart + 10, tBuilt + 20], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const pts = Array.from({ length: 60 }, (_, i) => {
    const t = i / 59;
    return [X0 + (X1 - X0) * t, Y0 - (Y0 - Y1) * ((Math.exp(3.6 * t) - 1) / (Math.exp(3.6) - 1))];
  });
  const path = pts.map((p, i) => `${i ? "L" : "M"}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(" ");
  const strike = prog(frame, tDirection + 30, 14);

  return (
    <Stage label={LABEL}>
      <Heading>The cost of late defects</Heading>
      <svg width={1920} height={1080} style={{ position: "absolute", left: 0, top: 0 }}>
        <line x1={X0} y1={Y0} x2={X1 + 40} y2={Y0} stroke={C.grey} strokeWidth={4} />
        <line x1={X0} y1={Y0} x2={X0} y2={Y1 - 30} stroke={C.grey} strokeWidth={4} />
        <path d={`${path} L${X1} ${Y0} L${X0} ${Y0} Z`} fill={C.blueSoft} opacity={draw} />
        <path d={path} fill="none" stroke={C.blue} strokeWidth={12} strokeLinecap="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - draw} />
        {PHASES.map((p, i) => {
          const x = X0 + ((X1 - X0) * i) / (PHASES.length - 1);
          return (
            <g key={p} opacity={prog(frame, tStart + i * 8, 12)}>
              <circle cx={x} cy={Y0} r={10} fill={C.yellow} />
            </g>
          );
        })}
      </svg>
      {PHASES.map((p, i) => {
        const x = X0 + ((X1 - X0) * i) / (PHASES.length - 1);
        return (
          <div key={p} style={{ position: "absolute", left: x - 120, width: 240, top: Y0 + 20, textAlign: "center", fontSize: 28, fontWeight: 600, color: C.ink, opacity: prog(frame, tStart + i * 8, 12) }}>
            {p}
          </div>
        );
      })}
      <div style={{ position: "absolute", left: X0 - 10, top: Y1 - 70, fontSize: 30, fontWeight: 700, color: C.grey, opacity: prog(frame, tStart, 12) }}>
        Cost to fix ↑
      </div>
      <Pop at={tHundred} style={{ position: "absolute", left: X1 - 90, top: Y1 - 140 }}>
        <div style={{ position: "relative", background: C.red, color: "white", fontSize: 72, fontWeight: 800, padding: "6px 30px", borderRadius: 24 }}>
          100×
          <div style={{ position: "absolute", left: 10, right: 10, top: "50%", height: 8, background: C.ink, borderRadius: 4, width: `${strike * 92}%` }} />
        </div>
      </Pop>
      <Reveal at={tCareful} from="right" style={{ position: "absolute", left: 1340, top: 330, rotate: "3deg" }}>
        <div
          style={{
            width: 440,
            background: C.yellow,
            padding: "36px 34px",
            fontSize: 34,
            fontWeight: 600,
            lineHeight: 1.3,
            color: C.ink,
            boxShadow: "0 18px 40px rgba(0,0,0,0.18)",
          }}
        >
          <div style={{ fontWeight: 800, fontSize: 30, letterSpacing: 2, marginBottom: 10 }}>CAREFUL</div>
          Source: 1980s IBM course notes, not a published study.
          <div style={{ marginTop: 14, fontWeight: 800 }}>Treat it as a direction, not a number.</div>
        </div>
      </Reveal>
      <Reveal at={tSources} from="scale" style={{ position: "absolute", left: 1390, top: 840 }}>
        <Pill bg={C.blue} color="white" size={36}>Check your sources ✓</Pill>
      </Reveal>
    </Stage>
  );
};
