import React from "react";
import { useCurrentFrame } from "remotion";
import { Card, Heading, Pill, Pop, Reveal, Stage, Stamp } from "../../kit";
import { C, MONO } from "../../theme";
import { LABEL, scene } from "../plan";

export const S06Subtleties: React.FC = () => {
  const frame = useCurrentFrame();
  const { cue } = scene("scene-06");
  const tA = cue("Not every defect causes");
  const tA2 = cue("a defect in code that never runs");
  const tB = cue("And not every failure");
  const tDisk = cue("for example a full disk");
  const z = (frame - tA2) / 20;

  return (
    <Stage label={LABEL}>
      <Heading>Two subtleties</Heading>
      <div style={{ position: "absolute", left: 120, right: 120, top: 300, display: "flex", gap: 60 }}>
        <Reveal at={tA} style={{ flex: 1 }}>
          <Card accent={C.blue} style={{ height: 540, boxSizing: "border-box" }}>
            <div style={{ fontSize: 46, fontWeight: 800, color: C.blue }}>Not every defect fails</div>
            <div
              style={{
                fontFamily: MONO,
                fontSize: 32,
                background: C.ink,
                color: "#E6E8FF",
                borderRadius: 18,
                padding: "26px 30px",
                marginTop: 30,
                lineHeight: 1.6,
                position: "relative",
              }}
            >
              <div>{"if (age > 150) {"}</div>
              <div style={{ opacity: frame >= tA2 ? 0.35 : 1, paddingLeft: 40 }}>
                <span style={{ textDecoration: "underline wavy", textDecorationColor: C.red }}>applyBonus(-1);</span>
              </div>
              <div>{"}"}</div>
              <Reveal at={tA2} style={{ position: "absolute", right: 130, top: 20 }} from="none">
                <Pill bg="#3A3D66" color="#C8CBF0" size={24}>never runs</Pill>
              </Reveal>
              {frame >= tA2 &&
                [0, 1, 2].map((i) => (
                  <div
                    key={i}
                    style={{
                      position: "absolute",
                      right: 70 - i * 26,
                      top: 90 - ((z + i * 0.6) % 2) * 30 - i * 16,
                      fontSize: 28 + i * 8,
                      fontWeight: 800,
                      color: C.yellow,
                      opacity: 0.9,
                    }}
                  >
                    z
                  </div>
                ))}
            </div>
            <div style={{ marginTop: 40, display: "flex", justifyContent: "center" }}>
              <Pop at={tA2 + 20}>
                <Pill bg={C.greenSoft} color={C.green} size={40}>Defect, but no failure</Pill>
              </Pop>
            </div>
          </Card>
        </Reveal>
        <Reveal at={tB} style={{ flex: 1 }}>
          <Card accent={C.yellow} style={{ height: 540, boxSizing: "border-box", position: "relative" }}>
            <div style={{ fontSize: 46, fontWeight: 800, color: C.blue }}>Not every failure is a defect</div>
            <div
              style={{
                marginTop: 30,
                height: 260,
                borderRadius: 18,
                background: C.blueSoft,
                position: "relative",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <div style={{ fontSize: 34, fontWeight: 700, color: C.blue, opacity: frame >= tDisk + 25 ? 0.25 : 1 }}>Healthy app ✓</div>
              <Pop at={tDisk} style={{ position: "absolute", top: 30, left: 40 }}>
                <div style={{ background: C.yellow, color: C.ink, fontWeight: 800, fontSize: 32, padding: "14px 24px", borderRadius: 14 }}>
                  ⚠ Disk full
                </div>
              </Pop>
              <div style={{ position: "absolute", right: 40, bottom: 30 }}>
                <Stamp at={tDisk + 25} text="CRASH" size={56} />
              </div>
            </div>
            <div style={{ marginTop: 40, display: "flex", justifyContent: "center" }}>
              <Pop at={tDisk + 35}>
                <Pill bg={C.redSoft} color={C.red} size={40}>Failure from the environment</Pill>
              </Pop>
            </div>
          </Card>
        </Reveal>
      </div>
    </Stage>
  );
};
