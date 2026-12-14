import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { Card, Heading, Pill, Pop, Reveal, Stage, prog } from "../../kit";
import { C } from "../../theme";
import { LABEL, scene } from "../plan";

const COLS = 22;
const ROWS = 11;

// deterministic pseudo-random order for screens crashing
const order = (i: number) => ((i * 7919) % 241) / 241;

export const S11CrowdStrike: React.FC = () => {
  const frame = useCurrentFrame();
  const { cue } = scene("scene-11");
  const tDate = cue("On the nineteenth");
  const tCrash = cue("crashed about");
  const tMillion = cue("eight and a half million");
  const tSectors = cue("Airlines, banks");
  const tValidator = cue("The update had passed");
  const tMinutes = cue("seventy-eight minutes");
  const tGap = cue("One gap in testing");

  const spread = interpolate(frame, [tCrash, tMillion + 60], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const count = interpolate(frame, [tMillion, tMillion + 45], [0, 8.5], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });

  return (
    <Stage label={LABEL}>
      <Heading>Why it matters</Heading>
      <Pop at={tDate} rotate={-6} style={{ position: "absolute", left: 700, top: 150 }}>
        <div style={{ border: `6px solid ${C.red}`, color: C.red, fontSize: 48, fontWeight: 800, padding: "4px 24px", borderRadius: 14 }}>19 July 2024</div>
      </Pop>

      {/* grid of computers */}
      <div
        style={{
          position: "absolute",
          left: 120,
          top: 300,
          width: 980,
          display: "grid",
          gridTemplateColumns: `repeat(${COLS}, 1fr)`,
          gap: 8,
          opacity: prog(frame, tDate, 14),
        }}
      >
        {Array.from({ length: COLS * ROWS }).map((_, i) => {
          const down = order(i) < spread;
          return (
            <div
              key={i}
              style={{
                height: 36,
                borderRadius: 5,
                background: down ? C.blue : C.greyLight,
                border: `2px solid ${down ? C.blueDark : "#D6D9E6"}`,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: "white",
                fontSize: 16,
                fontWeight: 800,
              }}
            >
              {down ? ":(" : ""}
            </div>
          );
        })}
      </div>
      <div style={{ position: "absolute", left: 120, top: 830, display: "flex", gap: 16 }}>
        {["Airlines", "Banks", "Hospitals"].map((s, i) => (
          <Pop key={s} at={tSectors + i * 8}>
            <Pill bg={C.redSoft} color={C.red} size={32}>{s} disrupted</Pill>
          </Pop>
        ))}
      </div>

      {/* stats */}
      <div style={{ position: "absolute", left: 1170, top: 290, width: 630, display: "flex", flexDirection: "column", gap: 26 }}>
        <Reveal at={tMillion}>
          <Card accent={C.blue} style={{ padding: "22px 32px" }}>
            <div style={{ fontSize: 80, fontWeight: 800, color: C.blue, lineHeight: 1 }}>≈ {count.toFixed(1)} M</div>
            <div style={{ fontSize: 32, fontWeight: 600 }}>Windows computers crashed</div>
          </Card>
        </Reveal>
        <Reveal at={tValidator}>
          <Card accent={C.yellow} style={{ padding: "22px 32px" }}>
            <div style={{ fontSize: 32, fontWeight: 600, lineHeight: 1.3 }}>
              The faulty update <b>passed validation</b>, because the <span style={{ background: C.yellow, padding: "0 8px", borderRadius: 6 }}>validator itself had a bug</span>.
            </div>
          </Card>
        </Reveal>
        <Reveal at={tMinutes}>
          <Card accent={C.red} style={{ padding: "22px 32px", display: "flex", alignItems: "baseline", gap: 18 }}>
            <div style={{ fontSize: 70, fontWeight: 800, color: C.red }}>≈ 78</div>
            <div style={{ fontSize: 32, fontWeight: 600 }}>minutes live. Enough.</div>
          </Card>
        </Reveal>
      </div>
      <Reveal at={tGap} from="scale" style={{ position: "absolute", left: 1170, top: 900 }}>
        <Pill bg={C.blue} color="white" size={34}>One gap × millions of users</Pill>
      </Reveal>
    </Stage>
  );
};
