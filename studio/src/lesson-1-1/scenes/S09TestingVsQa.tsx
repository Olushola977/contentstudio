import React from "react";
import { useCurrentFrame } from "remotion";
import { BugIcon, Card, Heading, MagnifierIcon, Pill, Reveal, ScreenIcon, Stage, prog } from "../../kit";
import { C } from "../../theme";
import { LABEL, scene } from "../plan";

export const S09TestingVsQa: React.FC = () => {
  const frame = useCurrentFrame();
  const { cue } = scene("scene-09");
  const tNot = cue("They're not");
  const tTest = cue("Testing is product-oriented");
  const tCorr = cue("and corrective");
  const tQa = cue("Quality assurance is");
  const tPrev = cue("and preventive");
  const tFewer = cue("so fewer problems");
  const neq = prog(frame, tNot, 12);
  const mx = Math.sin((frame - tTest) / 20) * 40;

  return (
    <Stage label={LABEL}>
      <Heading>
        Testing <span style={{ color: C.red, opacity: neq, display: "inline-block", scale: String(0.5 + 0.5 * neq) }}>≠</span> quality assurance
      </Heading>
      <div style={{ position: "absolute", left: 120, right: 120, top: 300, display: "flex", gap: 60 }}>
        <Reveal at={tTest} style={{ flex: 1 }}>
          <Card accent={C.blue} style={{ height: 600, boxSizing: "border-box" }}>
            <div style={{ fontSize: 54, fontWeight: 800, color: C.blue }}>Testing</div>
            <div style={{ display: "flex", gap: 16, marginTop: 14 }}>
              <Pill bg={C.blueSoft} color={C.blue} size={30}>Product-oriented</Pill>
              <Reveal at={tCorr} from="scale">
                <Pill size={30}>Corrective</Pill>
              </Reveal>
            </div>
            <div style={{ position: "relative", height: 300, marginTop: 30, display: "flex", justifyContent: "center" }}>
              <ScreenIcon size={300} broken={false} />
              <div style={{ position: "absolute", left: 300 + mx, top: 60 }}>
                <MagnifierIcon size={170} />
              </div>
            </div>
            <div style={{ fontSize: 32, fontWeight: 600, color: C.grey, textAlign: "center" }}>Finds problems in what was built</div>
          </Card>
        </Reveal>
        <Reveal at={tQa} style={{ flex: 1 }}>
          <Card accent={C.yellow} style={{ height: 600, boxSizing: "border-box" }}>
            <div style={{ fontSize: 54, fontWeight: 800, color: C.blue }}>Quality assurance</div>
            <div style={{ display: "flex", gap: 16, marginTop: 14 }}>
              <Pill bg={C.blueSoft} color={C.blue} size={30}>Process-oriented</Pill>
              <Reveal at={tPrev} from="scale">
                <Pill size={30}>Preventive</Pill>
              </Reveal>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 14, marginTop: 70, justifyContent: "center" }}>
              {["Plan", "Build", "Review"].map((s, i) => (
                <React.Fragment key={s}>
                  {i > 0 && <div style={{ width: 40, height: 8, background: C.yellow, borderRadius: 4 }} />}
                  <div
                    style={{
                      background: C.blue,
                      color: "white",
                      fontSize: 34,
                      fontWeight: 700,
                      padding: "26px 30px",
                      borderRadius: 20,
                      opacity: prog(frame, tQa + 10 + i * 8, 12),
                    }}
                  >
                    {s}
                  </div>
                </React.Fragment>
              ))}
            </div>
            <div style={{ display: "flex", justifyContent: "center", alignItems: "center", gap: 24, marginTop: 50, height: 80 }}>
              <div style={{ fontSize: 30, fontWeight: 600, color: C.grey }}>Bugs out:</div>
              {[0, 1, 2, 3, 4].map((i) => {
                const gone = frame > tFewer + 10 + i * 6 && i > 0;
                return (
                  <div key={i} style={{ opacity: gone ? 0.12 : 1, scale: gone ? "0.7" : "1" }}>
                    <BugIcon size={60} />
                  </div>
                );
              })}
            </div>
          </Card>
        </Reveal>
      </div>
    </Stage>
  );
};
