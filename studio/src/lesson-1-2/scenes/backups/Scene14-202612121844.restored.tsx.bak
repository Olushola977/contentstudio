import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { Card, Cross, Heading, MagnifierIcon, Pill, Pop, Reveal, Stage, Stamp, Tick, Typewriter, prog, window01 } from "../../kit";
import { C } from "../../theme";
import { LABEL, scene } from "../plan";

const ROWS = ["Shows defects", "Not exhaustive", "Test early", "Clustering", "Tests wear out", "Context", "Absence fallacy"];
const WEAK = [2, 5];
const ROW_TOP = 296;
const ROW_STEP = 92;

export const Scene14: React.FC = () => {
  const frame = useCurrentFrame();
  const { cue } = scene("scene-14");
  const tTip = cue("quick AI tip");
  const tAsk = cue("Ask an AI tool");
  const tExample = cue("one fintech example");
  const tAccept = cue("Then don't just accept");
  const tCheck = cue("Check that every example");
  const tReplace = cue("replace any that don't");
  const tPractice = cue("good practice for");
  const tQuestion = cue("habit of questioning");

  const step = Math.max(4, Math.floor((tReplace - tCheck - 20) / ROWS.length));
  const scanY = interpolate(frame, [tCheck, tCheck + step * (ROWS.length - 1)], [ROW_TOP, ROW_TOP + ROW_STEP * (ROWS.length - 1)], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <Stage label={LABEL}>
      <Heading>AI in Practice</Heading>

      <Reveal at={tTip} from="left" style={{ position: "absolute", left: 120, top: 296, width: 680 }}>
        <Card accent={C.blue} style={{ height: 340, boxSizing: "border-box" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
            <svg width={76} height={76} viewBox="0 0 100 100">
              <rect width="100" height="100" rx="28" fill={C.blue} />
              <path d="M46 18 L55 43 L80 52 L55 61 L46 86 L37 61 L12 52 L37 43 Z" fill={C.yellow} />
              <circle cx="76" cy="24" r="8" fill={C.white} />
            </svg>
            <div style={{ fontSize: 44, fontWeight: 800, color: C.blue }}>AI tool</div>
          </div>
          <Reveal at={tAsk} style={{ marginTop: 28 }}>
            <div style={{ background: C.blueSoft, borderRadius: "28px 28px 6px 28px", padding: "24px 30px", height: 160, boxSizing: "border-box", fontSize: 38, fontWeight: 600, lineHeight: 1.45 }}>
              <Typewriter text="One fintech example for each of the 7 principles" at={tAsk + 6} cps={32} />
            </div>
          </Reveal>
        </Card>
      </Reveal>

      <div style={{ position: "absolute", left: 120, width: 680, top: 672, display: "flex", justifyContent: "center" }}>
        <Stamp at={tAccept} text="CHECK IT" size={60} rotate={-6} />
      </div>

      {ROWS.map((name, i) => {
        const weak = WEAK.includes(i);
        const tRow = tExample + i * 8;
        const tMark = tCheck + 8 + i * step;
        const tSwap = tReplace + WEAK.indexOf(i) * 14;
        const flagged = weak && frame >= tMark;
        const fixed = weak && frame >= tSwap;
        const redraw = fixed ? prog(frame, tSwap, 20) : 1;
        const bar = fixed ? C.blueMid : flagged ? "#F29A9C" : "#C9CCDD";
        return (
          <Reveal key={name} at={tRow} from="right" style={{ position: "absolute", left: 880, top: ROW_TOP + i * ROW_STEP, width: 920 }}>
            <Card style={{ height: 78, boxSizing: "border-box", padding: "0 24px", borderRadius: 20, display: "flex", alignItems: "center", gap: 22, background: fixed ? C.yellowSoft : flagged ? C.redSoft : C.white }}>
              <div style={{ width: 52, height: 52, borderRadius: 26, background: C.blue, color: C.white, fontSize: 30, fontWeight: 800, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                {i + 1}
              </div>
              <div style={{ width: 320, fontSize: 36, fontWeight: 700, color: C.blueDark, whiteSpace: "nowrap" }}>{name}</div>
              <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 12 }}>
                <div style={{ height: 12, borderRadius: 6, background: bar, width: `${(92 - (i % 3) * 8) * redraw}%` }} />
                <div style={{ height: 12, borderRadius: 6, background: bar, width: `${(58 + (i % 2) * 18) * redraw}%` }} />
              </div>
              <div style={{ width: 56, height: 56, flexShrink: 0 }}>
                {fixed ? <Tick at={tSwap + 8} /> : weak ? <Cross at={tMark} /> : <Tick at={tMark} />}
              </div>
            </Card>
          </Reveal>
        );
      })}

      <div style={{ position: "absolute", left: 1530, top: scanY - 10, opacity: window01(frame, tCheck, tReplace) }}>
        <MagnifierIcon size={120} />
      </div>

      <Pop at={tPractice} style={{ position: "absolute", left: 120, width: 680, top: 802, display: "flex", justifyContent: "center" }}>
        <Pill size={36}>Practise the principles</Pill>
      </Pop>
      <Pop at={tQuestion} style={{ position: "absolute", left: 120, width: 680, top: 896, display: "flex", justifyContent: "center" }}>
        <Pill size={36} bg={C.blue} color={C.white}>Question the tool</Pill>
      </Pop>
    </Stage>
  );
};
