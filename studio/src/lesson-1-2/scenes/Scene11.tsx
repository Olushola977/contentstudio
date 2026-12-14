import React from "react";
import { useCurrentFrame } from "remotion";
import { BugIcon, Card, Heading, Pill, Pop, Reveal, Stage, Tick, prog } from "../../kit";
import { C } from "../../theme";
import { LABEL, scene } from "../plan";

export const Scene11: React.FC = () => {
  const frame = useCurrentFrame();
  const { cue } = scene("scene-11");
  const tFive = cue("Principle five");
  const tStopped = cue("stopped finding problems");
  const tSame = cue("same checks kept");
  const tMoved = cue("product moved on");
  const tFour = cue("Principle four");
  const tExtra = cue("deserves extra tests");
  const tFailures = cue("failures are showing");
  const actions = [
    { at: cue("write new tests"), text: "New bill-payment tests" },
    { at: cue("fresh test data"), text: "Fresh test data" },
    { at: cue("regression suite up to date"), text: "Updated regression suite" },
  ];

  const spin = Math.max(0, frame - tSame) * 4;
  const hot = prog(frame, tFailures, 14);
  const focus = prog(frame, tExtra, 14);
  const cardStyle: React.CSSProperties = { height: 500, boxSizing: "border-box", position: "relative" };
  const titleStyle: React.CSSProperties = { fontSize: 46, fontWeight: 800, color: C.blue };

  return (
    <Stage label={LABEL}>
      <Heading>Why the Tests Missed It</Heading>

      <Reveal at={tFive} style={{ position: "absolute", left: 120, top: 290, width: 810 }}>
        <Card accent={C.blue} style={cardStyle}>
          <div style={titleStyle}>5 · Tests wear out</div>
          <div style={{ display: "flex", justifyContent: "space-between", marginTop: 30, padding: "0 30px" }}>
            <div style={{ width: 280, display: "flex", flexDirection: "column", alignItems: "center" }}>
              <div style={{ height: 250, display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
                {[0, 1, 2, 3].map((i) => (
                  <div key={i} style={{ display: "flex", alignItems: "center", gap: 18 }}>
                    <Tick at={tFive + 14 + i * 7} size={52} />
                    <div style={{ width: 160, height: 18, borderRadius: 9, background: C.greyLight }} />
                  </div>
                ))}
              </div>
              <Reveal at={tSame} style={{ marginTop: 22, display: "flex", alignItems: "center", gap: 14, fontSize: 36, fontWeight: 700 }}>
                <svg width={48} height={48} viewBox="0 0 48 48" style={{ rotate: `${spin}deg` }}>
                  <path d="M40 24 A16 16 0 1 1 32 10" fill="none" stroke={C.blue} strokeWidth="6" strokeLinecap="round" />
                  <path d="M28 2 L40 12 L27 19 Z" fill={C.blue} />
                </svg>
                Same checks
              </Reveal>
            </div>
            <div style={{ width: 280, display: "flex", flexDirection: "column", alignItems: "center" }}>
              <div style={{ position: "relative", width: 250, height: 250 }}>
                {Array.from({ length: 9 }, (_, i) => {
                  const col = i % 3;
                  const row = Math.floor(i / 3);
                  const old = col < 2 && row < 2;
                  return (
                    <Pop key={i} at={old ? tFive + 10 : tMoved + i * 4} style={{ position: "absolute", left: col * 86, top: row * 86 }}>
                      <div style={{ width: 76, height: 76, borderRadius: 16, background: old ? C.blueMid : C.yellow }} />
                    </Pop>
                  );
                })}
                <div
                  style={{
                    position: "absolute",
                    left: -10,
                    top: -10,
                    width: 176,
                    height: 176,
                    border: `5px dashed ${C.blue}`,
                    borderRadius: 24,
                    opacity: prog(frame, tMoved + 20, 14),
                  }}
                />
              </div>
              <Reveal at={tMoved} style={{ marginTop: 22, fontSize: 36, fontWeight: 700, lineHeight: "48px" }}>
                Product grew
              </Reveal>
            </div>
          </div>
          <Pop at={tStopped} style={{ position: "absolute", right: 30, top: 28 }}>
            <Pill bg={C.redSoft} color={C.red} size={36}>No new bugs</Pill>
          </Pop>
        </Card>
      </Reveal>

      <Reveal at={tFour} style={{ position: "absolute", left: 990, top: 290, width: 810 }}>
        <Card accent={C.yellow} style={cardStyle}>
          <div style={titleStyle}>4 · Defects cluster</div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 22, marginTop: 34 }}>
            {["Login", "Transfers", "Top-up", "Bill payment"].map((name, i) => {
              const bill = i === 3;
              return (
                <div
                  key={name}
                  style={{
                    position: "relative",
                    height: 160,
                    borderRadius: 22,
                    background: bill && hot > 0.5 ? C.redSoft : C.blueSoft,
                    border: `7px solid ${bill ? `rgba(255,194,14,${focus})` : "transparent"}`,
                    scale: bill ? String(1 + 0.04 * focus) : undefined,
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: 8,
                    fontSize: 38,
                    fontWeight: 700,
                  }}
                >
                  {name}
                  {bill && (
                    <div style={{ display: "flex", gap: 20, height: 60 }}>
                      {[0, 1, 2].map((b) => (
                        <Pop key={b} at={tFailures + b * 8} rotate={(b - 1) * 20}>
                          <BugIcon size={60} />
                        </Pop>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </Card>
      </Reveal>

      <div style={{ position: "absolute", left: 120, width: 1680, top: 840, display: "flex", gap: 30 }}>
        {actions.map((a) => (
          <Reveal key={a.text} at={a.at} style={{ flex: 1 }}>
            <Card style={{ height: 140, boxSizing: "border-box", padding: "0 30px", display: "flex", alignItems: "center", gap: 22 }}>
              <Tick at={a.at + 6} size={60} color={C.green} tickColor={C.white} />
              <div style={{ fontSize: 36, fontWeight: 700, lineHeight: 1.2 }}>{a.text}</div>
            </Card>
          </Reveal>
        ))}
      </div>
    </Stage>
  );
};
