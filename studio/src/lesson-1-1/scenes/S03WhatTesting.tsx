import React from "react";
import { useCurrentFrame } from "remotion";
import { Card, Cross, DocIcon, Heading, MagnifierIcon, Pill, Reveal, Stage, Typewriter, prog } from "../../kit";
import { C } from "../../theme";
import { LABEL, scene } from "../plan";

const DEF = "A set of activities to find defects and evaluate the quality of a software product.";
const KEY = "A set of activities";

export const S03WhatTesting: React.FC = () => {
  const frame = useCurrentFrame();
  const { cue } = scene("scene-03");
  const tDef = cue("Software testing is");
  const tNotice = cue("Notice");
  const tNotJust = cue("not just clicking buttons");
  const tDyn = cue("Dynamic testing means");
  const tStatic = cue("Static testing means");
  const tContra = cue("spot a contradiction");

  const hl = prog(frame, tNotice, 14);
  // cursor in the dynamic card wanders and clicks
  const cx = 240 + Math.sin((frame - tDyn) / 22) * 120;
  const cy = 170 + Math.cos((frame - tDyn) / 30) * 50;
  const click = (frame - tDyn) % 40 < 6 && frame > tDyn + 20;
  // magnifier scans the static doc
  const mx = Math.sin((frame - tStatic) / 25) * 70;
  const my = Math.cos((frame - tStatic) / 33) * 60;

  return (
    <Stage label={LABEL}>
      <Heading>What is software testing?</Heading>
      <Card style={{ position: "absolute", left: 120, right: 120, top: 300, padding: "30px 44px" }}>
        <div style={{ fontSize: 46, fontWeight: 600, lineHeight: 1.35, minHeight: 124 }}>
          <Typewriter
            text={DEF}
            at={tDef}
            cps={34}
            render={(s) => (
              <>
                <span
                  style={{
                    background: `linear-gradient(${C.yellow}, ${C.yellow}) no-repeat 0 85% / ${hl * 100}% 45%`,
                    color: C.blue,
                    fontWeight: 800,
                  }}
                >
                  {s.slice(0, KEY.length)}
                </span>
                {s.slice(KEY.length)}
              </>
            )}
          />
        </div>
        <Reveal at={tNotJust} from="right" style={{ position: "absolute", right: 40, bottom: -30 }}>
          <Pill bg={C.blue} color="white" size={30}>
            not just clicking buttons
          </Pill>
        </Reveal>
      </Card>

      <div style={{ position: "absolute", left: 120, right: 120, top: 540, display: "flex", gap: 60 }}>
        <Reveal at={tDyn} style={{ flex: 1 }}>
          <Card accent={C.blue} style={{ height: 400, boxSizing: "border-box" }}>
            <div style={{ fontSize: 48, fontWeight: 800, color: C.blue }}>Dynamic testing</div>
            <div style={{ fontSize: 32, color: C.grey, marginTop: 4 }}>Run the software, observe what it does</div>
            <div style={{ position: "relative", marginTop: 26, display: "flex", gap: 30, alignItems: "center" }}>
              <div style={{ width: 480, height: 200, borderRadius: 18, background: C.blueSoft, padding: 18, boxSizing: "border-box" }}>
                <div style={{ display: "flex", gap: 8 }}>
                  {[C.red, C.yellow, C.green].map((c) => (
                    <div key={c} style={{ width: 16, height: 16, borderRadius: 8, background: c }} />
                  ))}
                </div>
                <div style={{ height: 22, width: 300, background: "white", borderRadius: 8, marginTop: 20 }} />
                <div style={{ height: 22, width: 220, background: "white", borderRadius: 8, marginTop: 14 }} />
                <div style={{ height: 44, width: 160, background: C.blue, borderRadius: 12, marginTop: 18, scale: click ? "0.92" : "1" }} />
              </div>
              <svg width="46" height="56" viewBox="0 0 46 56" style={{ position: "absolute", left: cx, top: cy }}>
                <path d="M4 4 L4 46 L15 36 L23 54 L31 50 L23 33 L39 33 Z" fill={C.ink} stroke="white" strokeWidth="3" />
              </svg>
              <div style={{ textAlign: "center" }}>
                <div style={{ width: 120, height: 120, borderRadius: 60, background: C.green, display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <svg width="56" height="56" viewBox="0 0 56 56">
                    <path d="M16 8 L48 28 L16 48 Z" fill="white" />
                  </svg>
                </div>
                <div style={{ fontSize: 28, fontWeight: 700, color: C.green, marginTop: 8 }}>Runs</div>
              </div>
            </div>
          </Card>
        </Reveal>
        <Reveal at={tStatic} style={{ flex: 1 }}>
          <Card accent={C.yellow} style={{ height: 400, boxSizing: "border-box" }}>
            <div style={{ fontSize: 48, fontWeight: 800, color: C.blue }}>Static testing</div>
            <div style={{ fontSize: 32, color: C.grey, marginTop: 4 }}>Review requirements, designs, code</div>
            <div style={{ position: "relative", marginTop: 20, display: "flex", gap: 60, alignItems: "center" }}>
              <div style={{ position: "relative", width: 260, height: 190 }}>
                <div style={{ position: "absolute", left: 0, top: 0 }}>
                  <DocIcon size={190} />
                </div>
                <div
                  style={{
                    position: "absolute",
                    left: 57,
                    top: 89,
                    width: 86,
                    height: 16,
                    borderRadius: 4,
                    background: C.red,
                    opacity: 0.75 * prog(frame, tContra, 10),
                  }}
                />
                <div style={{ position: "absolute", left: 80 + mx, top: 50 + my }}>
                  <MagnifierIcon size={110} />
                </div>
              </div>
              <div style={{ textAlign: "center" }}>
                <Cross at={tStatic + 30} size={120} />
                <div style={{ fontSize: 28, fontWeight: 700, color: C.red, marginTop: 8 }}>No run</div>
              </div>
            </div>
            <Reveal at={tContra + 10} from="scale" style={{ position: "absolute", right: 30, bottom: 30 }}>
              <Pill size={32}>That's testing too!</Pill>
            </Reveal>
          </Card>
        </Reveal>
      </div>
    </Stage>
  );
};
