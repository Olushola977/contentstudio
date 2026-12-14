import React from "react";
import { useCurrentFrame } from "remotion";
import { Heading, Reveal, Stage, prog } from "../../kit";
import { C } from "../../theme";
import { LABEL, scene } from "../plan";

const CX = 960;
const CY = 610;
const RX = 590;
const RY = 255;

export const S04WhyTest: React.FC = () => {
  const frame = useCurrentFrame();
  const { cue } = scene("scene-04");
  const items = [
    { a: -150, t: "Evaluate work products", at: cue("To evaluate work products") },
    { a: -90, t: "Find defects", at: cue("To cause failures") },
    { a: -30, t: "Check requirements are met", at: cue("To check that requirements") },
    { a: 30, t: "Build confidence", at: cue("To build confidence") },
    { a: 90, t: "Reduce risk", at: cue("To reduce the risk") },
    { a: 150, t: "Inform decisions", at: cue("to give stakeholders") },
  ];
  const tRelease = cue("are we ready to release");
  const tEvidence = cue("Testers don't decide");
  const toggle = prog(frame, tRelease + 20, 14);
  const pulse = frame > tRelease ? 1 + 0.04 * Math.sin((frame - tRelease) / 4) : 1;
  const evidence = prog(frame, tEvidence, 16);

  return (
    <Stage label={LABEL}>
      <Heading>Why do we test?</Heading>
      <svg width={1920} height={1080} style={{ position: "absolute", left: 0, top: 0 }}>
        {items.map((it) => {
          const p = prog(frame, it.at, 16);
          const x = CX + RX * Math.cos((it.a * Math.PI) / 180);
          const y = CY + RY * Math.sin((it.a * Math.PI) / 180);
          return (
            <line key={it.t} x1={CX} y1={CY} x2={CX + (x - CX) * p} y2={CY + (y - CY) * p} stroke={C.yellow} strokeWidth={8} strokeLinecap="round" />
          );
        })}
      </svg>
      {/* hub */}
      <Reveal at={0} from="scale" style={{ position: "absolute", left: CX - 140, top: CY - 140 }}>
        <div
          style={{
            width: 280,
            height: 280,
            borderRadius: 140,
            background: C.blue,
            color: "white",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            textAlign: "center",
            boxShadow: "0 20px 50px rgba(14,19,175,0.35)",
          }}
        >
          <div style={{ position: "absolute", fontSize: 54, fontWeight: 800, opacity: 1 - evidence }}>Testing</div>
          <div style={{ position: "absolute", fontSize: 32, fontWeight: 700, lineHeight: 1.2, opacity: evidence, padding: 20 }}>
            Testers give the <span style={{ color: C.yellow }}>evidence</span>, not the final call
          </div>
        </div>
      </Reveal>
      {items.map((it, i) => {
        const x = CX + RX * Math.cos((it.a * Math.PI) / 180);
        const y = CY + RY * Math.sin((it.a * Math.PI) / 180);
        const last = i === items.length - 1;
        return (
          <div key={it.t} style={{ position: "absolute", left: x - 230, top: y - 60, width: 460, scale: last ? String(pulse) : undefined }}>
            <Reveal at={it.at} from="scale">
              <div
                style={{
                  background: last && frame > tRelease ? C.yellow : "white",
                  borderRadius: 24,
                  padding: "22px 26px",
                  boxShadow: "0 14px 40px rgba(14,19,175,0.15)",
                  display: "flex",
                  alignItems: "center",
                  gap: 18,
                }}
              >
                <div
                  style={{
                    width: 56,
                    height: 56,
                    borderRadius: 28,
                    background: C.blue,
                    color: "white",
                    fontSize: 30,
                    fontWeight: 800,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    flexShrink: 0,
                  }}
                >
                  {i + 1}
                </div>
                <div style={{ fontSize: 36, fontWeight: 700, color: C.ink, lineHeight: 1.15 }}>{it.t}</div>
              </div>
              {last && (
                <div style={{ opacity: toggle, marginTop: 14, display: "flex", alignItems: "center", gap: 16, justifyContent: "center" }}>
                  <span style={{ fontSize: 34, fontWeight: 800, color: C.blue }}>Release?</span>
                  <div style={{ width: 120, height: 60, borderRadius: 30, background: frame > tRelease + 50 ? C.green : C.greyLight, position: "relative" }}>
                    <div
                      style={{
                        position: "absolute",
                        top: 6,
                        left: 6 + 60 * prog(frame, tRelease + 45, 12),
                        width: 48,
                        height: 48,
                        borderRadius: 24,
                        background: "white",
                        boxShadow: "0 2px 6px rgba(0,0,0,0.2)",
                      }}
                    />
                  </div>
                  <span style={{ fontSize: 30, fontWeight: 700, color: C.grey }}>Yes / No</span>
                </div>
              )}
            </Reveal>
          </div>
        );
      })}
    </Stage>
  );
};
