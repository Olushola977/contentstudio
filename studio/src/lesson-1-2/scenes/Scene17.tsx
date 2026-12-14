import React from "react";
import { useCurrentFrame } from "remotion";
import { Arrow, Card, Heading, Pop, Reveal, Stage, Tick, prog } from "../../kit";
import { C, MONO } from "../../theme";
import { LABEL, scene } from "../plan";

const CHARS = "aZ7#kQ2!m9$Rx4&Bt";
const COLS = 26;
const ROWS = 12;
const PICKED = [29, 48, 71, 115, 136, 174, 209, 231, 280];

const Badge: React.FC<{ n: number; at: number }> = ({ n, at }) => (
  <Pop at={at}>
    <div style={{ width: 72, height: 72, borderRadius: 36, background: C.blue, color: C.white, fontSize: 40, fontWeight: 800, display: "flex", alignItems: "center", justifyContent: "center" }}>
      {n}
    </div>
  </Pop>
);

export const Scene17: React.FC = () => {
  const frame = useCurrentFrame();
  const { cue } = scene("scene-17");
  const tOne = cue("it's principle three");
  const tEarly = cue("early testing saves");
  const tMoney = cue("time and money");
  const tTwo = cue("the current name is");
  const tWear = cue("tests wear out");
  const tThree = cue("exhaustive testing is impossible");
  const tCombos = cue("possible password combinations");
  const tHuge = cue("astronomically large");
  const tPick = cue("pick a smart set");
  const tTech = cue("using test techniques");
  const tRisk = cue("and risk");

  const fill = prog(frame, tCombos, Math.max(20, tHuge - tCombos + 20));
  const pick = prog(frame, tPick, 20);
  const step = Math.floor(Math.min(frame, tPick) / 4);
  const password = Array.from({ length: 8 }, (_, i) => CHARS[(step * (i + 3) + i * 5) % CHARS.length]).join("");
  const header: React.CSSProperties = { display: "flex", alignItems: "center", gap: 24, fontSize: 46, fontWeight: 800, color: C.blue };
  const nameBox: React.CSSProperties = { width: 270, height: 140, borderRadius: 22, display: "flex", alignItems: "center", justifyContent: "center", textAlign: "center", lineHeight: 1.2 };

  return (
    <Stage label={LABEL}>
      <Heading>Answers</Heading>

      <Reveal at={tOne} style={{ position: "absolute", left: 120, top: 290, width: 816 }}>
        <Card accent={C.blue} style={{ height: 325, boxSizing: "border-box", padding: "28px 36px" }}>
          <div style={header}>
            <Badge n={1} at={tOne} />
            Principle 3: Early testing
          </div>
          <div style={{ display: "flex", justifyContent: "center", gap: 110, marginTop: 36, fontSize: 40, fontWeight: 700 }}>
            <Reveal at={tEarly} from="scale" style={{ display: "flex", alignItems: "center", gap: 22 }}>
              <svg width={130} height={130} viewBox="0 0 100 100">
                <circle cx="50" cy="50" r="44" fill={C.blueSoft} stroke={C.blue} strokeWidth="7" />
                <path d="M50 24 V50 L68 60" fill="none" stroke={C.blue} strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              Time
            </Reveal>
            <Reveal at={tMoney} from="scale" style={{ display: "flex", alignItems: "center", gap: 22 }}>
              <svg width={130} height={130} viewBox="0 0 100 100">
                {[76, 60, 44, 28].map((y) => (
                  <ellipse key={y} cx="50" cy={y} rx="40" ry="15" fill={C.yellow} stroke={C.blue} strokeWidth="5" />
                ))}
              </svg>
              Money
            </Reveal>
          </div>
        </Card>
      </Reveal>

      <Reveal at={tTwo} style={{ position: "absolute", left: 984, top: 290, width: 816 }}>
        <Card accent={C.yellow} style={{ height: 325, boxSizing: "border-box", padding: "28px 36px" }}>
          <div style={header}>
            <Badge n={2} at={tTwo} />
            Current name
          </div>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 30, marginTop: 46 }}>
            <div style={{ ...nameBox, background: C.greyLight, color: C.grey, fontSize: 38, fontWeight: 600, textDecoration: frame >= tWear ? "line-through" : "none" }}>
              Pesticide
              <br />
              paradox
            </div>
            <Arrow at={tWear - 8} width={110} />
            <Pop at={tWear}>
              <div style={{ ...nameBox, background: C.yellow, color: C.blueDark, fontSize: 46, fontWeight: 800 }}>
                Tests
                <br />
                wear out
              </div>
            </Pop>
          </div>
        </Card>
      </Reveal>

      <Reveal at={tThree} style={{ position: "absolute", left: 120, top: 650, width: 1680 }}>
        <Card accent={C.blue} style={{ height: 340, boxSizing: "border-box", padding: "28px 36px", display: "flex", alignItems: "center", gap: 44 }}>
          <div style={{ width: 660 }}>
            <div style={header}>
              <Badge n={3} at={tThree} />
              <div style={{ fontSize: 42, lineHeight: 1.2 }}>Exhaustive testing is impossible</div>
            </div>
            <div style={{ marginTop: 28, border: `5px solid ${C.blue}`, borderRadius: 18, padding: "10px 30px", fontFamily: MONO, fontSize: 56, letterSpacing: 18, whiteSpace: "pre" }}>
              {password}
            </div>
            <Reveal at={tHuge} from="scale" style={{ marginTop: 18, fontSize: 36, fontWeight: 800, color: C.red, textAlign: "center" }}>
              Astronomically many
            </Reveal>
          </div>
          <svg width={COLS * 20} height={ROWS * 20} style={{ flexShrink: 0 }}>
            {Array.from({ length: COLS * ROWS }, (_, i) => {
              const shown = ((i * 37) % (COLS * ROWS)) / (COLS * ROWS) < fill;
              const chosen = PICKED.includes(i);
              return (
                <circle
                  key={i}
                  cx={(i % COLS) * 20 + 10}
                  cy={Math.floor(i / COLS) * 20 + 10}
                  r={chosen ? 6 + 4 * pick : 6}
                  fill={chosen && pick > 0 ? C.yellow : C.blueMid}
                  stroke={chosen && pick > 0 ? C.blue : "none"}
                  strokeWidth={3}
                  opacity={shown ? (chosen ? 1 : 1 - 0.8 * pick) : 0}
                />
              );
            })}
          </svg>
          <div style={{ display: "flex", flexDirection: "column", gap: 40, fontSize: 36, fontWeight: 700 }}>
            {[
              { at: tTech, text: "Test techniques" },
              { at: tRisk, text: "Risk" },
            ].map((item) => (
              <Reveal key={item.text} at={item.at} from="right" style={{ display: "flex", alignItems: "center", gap: 16, whiteSpace: "nowrap" }}>
                <Tick at={item.at + 4} />
                {item.text}
              </Reveal>
            ))}
          </div>
        </Card>
      </Reveal>
    </Stage>
  );
};
