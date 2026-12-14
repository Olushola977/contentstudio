import React from "react";
import { useCurrentFrame } from "remotion";
import { Arrow, Card, CodeIcon, DocIcon, Heading, Pill, Pop, Reveal, ScreenIcon, Stage, Tick, prog } from "../../kit";
import { C } from "../../theme";
import { LABEL, scene } from "../plan";

const DEFECTS = [9, 6, 3, 2, 1];

const DataIcon: React.FC = () => (
  <svg width={90} height={90} viewBox="0 0 100 100">
    <path d="M20 22 V78 C20 94 80 94 80 78 V22" fill={C.blueSoft} stroke={C.blue} strokeWidth="6" />
    <ellipse cx="50" cy="22" rx="30" ry="13" fill={C.white} stroke={C.blue} strokeWidth="6" />
    <path d="M20 50 C20 66 80 66 80 50" fill="none" stroke={C.blue} strokeWidth="6" />
  </svg>
);

const PlusIcon: React.FC = () => (
  <svg width={90} height={90} viewBox="0 0 100 100">
    <circle cx="50" cy="50" r="38" fill={C.yellow} />
    <path d="M50 30 V70 M30 50 H70" stroke={C.blue} strokeWidth="10" strokeLinecap="round" />
  </svg>
);

export const Scene07: React.FC = () => {
  const frame = useCurrentFrame();
  const { cue } = scene("scene-07");
  const tOld = cue("the pesticide paradox");
  const tSame = cue("run the same tests");
  const tFewer = cue("find fewer new defects");
  const tTests = cue("So update your tests");
  const tData = cue("your test data");
  const tNew = cue("add new ones");
  const tValue = cue("Repeating tests still has");
  const tAuto = cue("Automated regression tests");
  const tChange = cue("changes haven't broken");
  const tWorks = cue("what used to work");
  const step = Math.max(8, (tFewer - tSame) / (DEFECTS.length - 1));

  const fixes = [
    { at: tTests, text: "Update tests", icon: <DocIcon size={90} /> },
    { at: tData, text: "Update test data", icon: <DataIcon /> },
    { at: tNew, text: "Add new tests", icon: <PlusIcon /> },
  ];

  return (
    <Stage label={LABEL}>
      <Heading>Tests wear out</Heading>
      <Reveal at={tOld} from="right" style={{ position: "absolute", right: 120, top: 165 }}>
        <Pill bg={C.yellowSoft} size={36}>Older name: pesticide paradox</Pill>
      </Reveal>

      <Reveal at={tSame} style={{ position: "absolute", left: 120, top: 290, width: 960 }}>
        <Card accent={C.blue} style={{ height: 440, boxSizing: "border-box" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div style={{ fontSize: 40, fontWeight: 800, color: C.blue }}>New defects found</div>
            <div style={{ display: "flex", alignItems: "center", gap: 14, fontSize: 36, fontWeight: 600, color: C.grey }}>
              <svg width={56} height={56} viewBox="0 0 56 56" style={{ rotate: `${(frame - tSame) * 3}deg` }}>
                <path d="M46 28 A18 18 0 1 1 37 12.4" fill="none" stroke={C.yellow} strokeWidth="7" strokeLinecap="round" />
                <path d="M34 3 L47 17 L29 20 Z" fill={C.yellow} />
              </svg>
              Same tests
            </div>
          </div>
          <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-around", height: 290, marginTop: 14, borderBottom: `4px solid ${C.greyLight}` }}>
            {DEFECTS.map((n, i) => {
              const p = prog(frame, tSame + i * step, 18);
              return (
                <div key={i} style={{ display: "flex", flexDirection: "column", alignItems: "center", opacity: p }}>
                  <div style={{ fontSize: 40, fontWeight: 800, color: C.ink }}>{n}</div>
                  <div style={{ width: 100, height: n * 24 * p, background: i === 0 ? C.blue : C.blueMid, borderRadius: "14px 14px 0 0" }} />
                </div>
              );
            })}
          </div>
          <div style={{ textAlign: "center", fontSize: 36, fontWeight: 600, color: C.grey, marginTop: 4 }}>Run after run →</div>
        </Card>
      </Reveal>

      <div style={{ position: "absolute", left: 1140, top: 290, width: 660, display: "flex", flexDirection: "column", gap: 25 }}>
        {fixes.map((f) => (
          <Reveal key={f.text} at={f.at} from="right">
            <Card style={{ height: 130, boxSizing: "border-box", padding: "0 34px", display: "flex", alignItems: "center", gap: 30 }}>
              <Pop at={f.at + 4} style={{ display: "flex" }}>{f.icon}</Pop>
              <div style={{ fontSize: 44, fontWeight: 700 }}>{f.text}</div>
            </Card>
          </Reveal>
        ))}
      </div>

      <Reveal at={tValue} style={{ position: "absolute", left: 120, width: 1680, top: 770 }}>
        <Card accent={C.yellow} style={{ height: 200, boxSizing: "border-box", padding: "0 40px", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ fontSize: 42, fontWeight: 800, color: C.blue, lineHeight: 1.2 }}>
            Still
            <br />
            valuable
          </div>
          <Reveal at={tChange} from="scale" style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <CodeIcon size={120} bugLine={false} />
            <div style={{ fontSize: 36, fontWeight: 600 }}>Code change</div>
          </Reveal>
          <Arrow at={tChange + 10} width={110} />
          <Reveal at={tAuto} from="scale">
            <Pill bg={C.blue} color={C.white} size={36}>Regression tests</Pill>
          </Reveal>
          <Arrow at={tWorks - 8} width={110} />
          <Reveal at={tWorks} from="scale" style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <ScreenIcon size={130} broken={false} />
            <div style={{ fontSize: 36, fontWeight: 600 }}>Still works</div>
            <Tick at={tWorks + 10} size={60} color={C.green} tickColor={C.white} />
          </Reveal>
        </Card>
      </Reveal>
    </Stage>
  );
};
