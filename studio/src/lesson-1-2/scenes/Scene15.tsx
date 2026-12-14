import React from "react";
import { useCurrentFrame } from "remotion";
import { Arrow, BugIcon, Card, Cross, Heading, MagnifierIcon, PersonIcon, Pop, Reveal, ScreenIcon, Stage, Tick, prog } from "../../kit";
import { C } from "../../theme";
import { LABEL, scene } from "../plan";

const row: React.CSSProperties = { display: "flex", alignItems: "center", justifyContent: "center", height: "100%" };

export const Scene15: React.FC = () => {
  const frame = useCurrentFrame();
  const { cue } = scene("scene-15");
  const t1 = cue("One: testing shows");
  const t2 = cue("Two: exhaustive testing");
  const t3 = cue("Three: early testing");
  const tMoney = cue("saves time and money");
  const t4 = cue("Four: defects cluster");
  const t5 = cue("Five: tests wear");
  const t6 = cue("Six: testing is");
  const t7 = cue("Seven: the absence-of-defects");
  const tFewer = cue("fewer bugs");
  const tFail = cue("still fail its users");

  const cards = [
    {
      at: t1, next: t2, x: 120, y: 300, w: 390, label: "Shows defects",
      art: (
        <div style={{ ...row, position: "relative" }}>
          <BugIcon size={110} />
          <div style={{ position: "absolute", left: 130 + 20 * Math.sin(frame / 20), top: 30 }}>
            <MagnifierIcon size={170} />
          </div>
        </div>
      ),
    },
    {
      at: t2, next: t3, x: 550, y: 300, w: 390, label: "Can't test all",
      art: (
        <svg width={342} height={180} viewBox="0 0 342 180">
          {Array.from({ length: 60 }, (_, i) => (
            <circle key={i} cx={24 + (i % 12) * 27} cy={32 + Math.floor(i / 12) * 29} r={9}
              fill={[2, 15, 21, 34, 43, 52].includes(i) ? C.blue : C.greyLight}
              opacity={prog(frame, t2 + i * 0.6, 10)} />
          ))}
        </svg>
      ),
    },
    {
      at: t3, next: t4, x: 980, y: 300, w: 390, label: "Test early",
      art: (
        <div style={{ position: "relative", height: "100%" }}>
          <svg width={342} height={180} viewBox="0 0 342 180">
            {[34, 62, 100, 150].map((h, i) => (
              <rect key={h} x={44 + i * 68} y={170 - h * prog(frame, t3 + i * 5, 14)} width={48}
                height={h * prog(frame, t3 + i * 5, 14)} rx={8} fill={i === 0 ? C.yellow : C.blueSoft} />
            ))}
          </svg>
          <Pop at={tMoney} style={{ position: "absolute", left: 34, top: 40 }}>
            <div style={{ width: 68, height: 68, borderRadius: 34, background: C.green, color: C.white, fontSize: 44, fontWeight: 800, display: "flex", alignItems: "center", justifyContent: "center" }}>
              $
            </div>
          </Pop>
        </div>
      ),
    },
    {
      at: t4, next: t5, x: 1410, y: 300, w: 390, label: "Defects cluster",
      art: (
        <div style={{ ...row, gap: 14 }}>
          <div style={{ width: 170, height: 160, borderRadius: 18, background: C.redSoft, display: "flex", flexWrap: "wrap", alignContent: "center", justifyContent: "center", gap: 6 }}>
            {[0, 1, 2, 3, 4].map((i) => (
              <Pop key={i} at={t4 + 8 + i * 5}>
                <BugIcon size={48} />
              </Pop>
            ))}
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            {[0, 1].map((i) => (
              <div key={i} style={{ width: 100, height: 73, borderRadius: 14, background: C.blueSoft }} />
            ))}
          </div>
        </div>
      ),
    },
    {
      at: t5, next: t6, x: 120, y: 680, w: 390, label: "Tests wear out",
      art: (
        <div style={{ ...row, gap: 40 }}>
          <div style={{ display: "flex", flexDirection: "column", gap: 10, opacity: 1 - 0.65 * prog(frame, t5 + 30, 30) }}>
            {[0, 1, 2].map((i) => (
              <div key={i} style={{ display: "flex", alignItems: "center", gap: 12 }}>
                <Tick at={t5 + i * 8} size={46} />
                <div style={{ width: 90, height: 12, borderRadius: 6, background: C.blueMid }} />
              </div>
            ))}
          </div>
          <Pop at={t5 + 34}>
            <BugIcon size={90} />
          </Pop>
        </div>
      ),
    },
    {
      at: t6, next: t7, x: 550, y: 680, w: 390, label: "Context matters",
      art: (
        <div style={{ ...row, gap: 8 }}>
          <Pop at={t6 + 6}>
            <ScreenIcon size={120} broken={false} />
          </Pop>
          <Pop at={t6 + 14}>
            <svg width={110} height={80} viewBox="0 0 110 80">
              <rect width="110" height="80" rx="12" fill={C.blue} />
              <rect y="16" width="110" height="14" fill={C.blueDark} />
              <rect x="12" y="48" width="30" height="18" rx="4" fill={C.yellow} />
            </svg>
          </Pop>
          <Pop at={t6 + 22}>
            <svg width={100} height={110} viewBox="0 0 100 110">
              <path d="M50 4 L94 20 V54 C94 82 74 98 50 107 C26 98 6 82 6 54 V20 Z" fill={C.yellow} />
              <path d="M50 30 V74 M28 52 H72" stroke={C.white} strokeWidth="14" strokeLinecap="round" />
            </svg>
          </Pop>
        </div>
      ),
    },
    {
      at: t7, next: Infinity, x: 980, y: 680, w: 820, label: "Absence-of-defects fallacy",
      art: (
        <div style={{ ...row, gap: 30 }}>
          <ScreenIcon size={170} broken={false} />
          <Reveal at={tFewer} from="scale">
            <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <BugIcon size={60} color={C.grey} />
              <div style={{ fontSize: 60, fontWeight: 800, color: C.green }}>↓</div>
            </div>
          </Reveal>
          <Arrow at={tFewer + 10} width={120} />
          <div style={{ display: "flex" }}>
            {[C.blue, C.blueMid, C.blue].map((c, i) => (
              <Reveal key={i} at={tFewer + 14 + i * 6}>
                <PersonIcon size={100} color={c} />
              </Reveal>
            ))}
          </div>
          <Cross at={tFail} size={80} />
        </div>
      ),
    },
  ];

  return (
    <Stage label={LABEL}>
      <Heading>The Seven Principles</Heading>
      {cards.map((c, i) => {
        const active = frame >= c.at && frame < c.next;
        return (
          <Reveal key={c.label} at={c.at} style={{ position: "absolute", left: c.x, top: c.y, width: c.w }}>
            <Card accent={active ? C.yellow : C.blue} style={{ position: "relative", height: 320, boxSizing: "border-box", padding: 0, background: active ? C.yellowSoft : C.white }}>
              <div style={{ position: "absolute", left: 24, right: 24, top: 36, height: 180 }}>{c.art}</div>
              <Pop at={c.at + 4} style={{ position: "absolute", left: 18, top: 14 }}>
                <div style={{ width: 60, height: 60, borderRadius: 30, background: C.blue, color: C.white, fontSize: 36, fontWeight: 800, display: "flex", alignItems: "center", justifyContent: "center" }}>
                  {i + 1}
                </div>
              </Pop>
              <div style={{ position: "absolute", left: 0, right: 0, bottom: 22, textAlign: "center", fontSize: 36, fontWeight: 700, color: C.blueDark }}>
                {c.label}
              </div>
            </Card>
          </Reveal>
        );
      })}
    </Stage>
  );
};
