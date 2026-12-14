import React from "react";
import { Img, staticFile } from "remotion";
import { Pill, Reveal, Stage, Tick } from "../../kit";
import { C } from "../../theme";
import { scene } from "../plan";

export const S02Title: React.FC = () => {
  const { cue } = scene("scene-02");
  const objectives = [
    { at: cue("define software testing"), text: "Define software testing and its main objectives" },
    { at: cue("tell the difference"), text: "Tell apart an error, a defect and a failure" },
    { at: cue("explain testing versus debugging"), text: "Explain testing vs debugging, and verification vs validation" },
  ];
  return (
    <Stage plain>
      <Reveal at={0} from="scale" style={{ position: "absolute", left: 0, right: 0, top: 90, textAlign: "center" }}>
        <Img src={staticFile("brand/logo.png")} style={{ height: 92 }} />
      </Reveal>
      <Reveal at={8} style={{ position: "absolute", left: 0, right: 0, top: 250, textAlign: "center" }}>
        <Pill size={34}>Module 1 · Lesson 1.1</Pill>
      </Reveal>
      <Reveal at={14} style={{ position: "absolute", left: 0, right: 0, top: 330, textAlign: "center" }}>
        <div style={{ fontSize: 104, fontWeight: 800, color: C.blue, letterSpacing: -2 }}>What Is Software Testing?</div>
      </Reveal>
      <div style={{ position: "absolute", left: 330, top: 560, display: "flex", flexDirection: "column", gap: 34 }}>
        <Reveal at={objectives[0].at - 20} from="none">
          <div style={{ fontSize: 30, fontWeight: 700, color: C.grey, letterSpacing: 3 }}>BY THE END, YOU CAN…</div>
        </Reveal>
        {objectives.map((o) => (
          <Reveal key={o.text} at={o.at} from="left">
            <div style={{ display: "flex", alignItems: "center", gap: 28 }}>
              <Tick at={o.at + 4} size={62} />
              <div style={{ fontSize: 46, fontWeight: 600 }}>{o.text}</div>
            </div>
          </Reveal>
        ))}
      </div>
    </Stage>
  );
};
