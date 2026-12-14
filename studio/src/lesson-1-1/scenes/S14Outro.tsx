import React from "react";
import { AbsoluteFill, Img, staticFile, useCurrentFrame } from "remotion";
import { Card, Heading, Pill, Reveal, Stage, prog } from "../../kit";
import { C } from "../../theme";
import { LABEL, scene } from "../plan";

export const S14Outro: React.FC = () => {
  const frame = useCurrentFrame();
  const { cue } = scene("scene-14");
  const tTask = cue("Now it's your turn");
  const tAi = cue("Then try the AI exercise");
  const tEnd = cue("See you in Lesson 1.2");
  const end = prog(frame, tEnd - 6, 18);

  return (
    <Stage label={LABEL}>
      <Heading>Your turn</Heading>
      <div style={{ position: "absolute", left: 120, right: 120, top: 300, display: "flex", gap: 60 }}>
        <Reveal at={tTask} style={{ flex: 1 }}>
          <Card accent={C.blue} style={{ height: 440, boxSizing: "border-box" }}>
            <Pill bg={C.blue} color="white" size={30}>Exercise</Pill>
            <div style={{ fontSize: 42, fontWeight: 600, lineHeight: 1.35, marginTop: 26 }}>
              Pick an app you use daily. Write down <b>3 failures</b> you've seen. For each, guess the <b>defect</b> and say:{" "}
              <span style={{ background: C.yellow, padding: "0 8px", borderRadius: 8 }}>verification or validation?</span>
            </div>
          </Card>
        </Reveal>
        <Reveal at={tAi} style={{ flex: 1 }}>
          <Card accent={C.yellow} style={{ height: 440, boxSizing: "border-box" }}>
            <Pill size={30}>AI in practice</Pill>
            <div style={{ fontSize: 42, fontWeight: 600, lineHeight: 1.35, marginTop: 26 }}>
              Ask AI for 3 verification and 3 validation examples in a ride-hailing app. <b>Mark each right or wrong.</b> Log your corrections.
            </div>
          </Card>
        </Reveal>
      </div>

      {/* End card */}
      <AbsoluteFill style={{ background: C.white, opacity: end, display: "flex", alignItems: "center", justifyContent: "center", flexDirection: "column" }}>
        <div style={{ position: "absolute", left: 0, top: 0, width: 14, height: "100%", background: C.blue }} />
        <div style={{ position: "absolute", left: 14, top: 0, width: 8, height: "100%", background: C.yellow }} />
        <Img src={staticFile("brand/logo.png")} style={{ height: 110, scale: String(0.9 + 0.1 * end) }} />
        <div style={{ marginTop: 70, fontSize: 34, fontWeight: 700, letterSpacing: 4, color: C.grey }}>NEXT LESSON</div>
        <div style={{ marginTop: 10, fontSize: 76, fontWeight: 800, color: C.blue }}>1.2 The Seven Testing Principles</div>
        <div style={{ marginTop: 26, height: 12, width: 260 * prog(frame, tEnd + 10, 24), borderRadius: 6, background: C.yellow }} />
      </AbsoluteFill>
    </Stage>
  );
};
