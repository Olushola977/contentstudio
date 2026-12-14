import React from "react";
import { useCurrentFrame } from "remotion";
import { Card, DocIcon, Heading, MagnifierIcon, Pill, Pop, Reveal, Stage, Tick, prog } from "../../kit";
import { C } from "../../theme";
import { LABEL, scene } from "../plan";

export const Scene02: React.FC = () => {
  const frame = useCurrentFrame();
  const { cue } = scene("scene-02");
  const tWelcome = cue("Welcome to Lesson");
  const tState = cue("state all seven");
  const tSyllabus = cue("current ISTQB syllabus");
  const tExample = cue("give an example");
  const tWisdom = cue("practical wisdom");
  const tWhat = cue("what to test");
  const tWhen = cue("when to test");
  const tResults = cue("your results really mean");

  const hand = prog(frame, tWhen + 8, 40) * 300;
  const cardStyle: React.CSSProperties = {
    height: 340,
    boxSizing: "border-box",
    padding: "30px 16px",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "space-between",
  };
  const caption: React.CSSProperties = { fontSize: 36, fontWeight: 700, color: C.blue, textAlign: "center", lineHeight: 1.25 };

  return (
    <Stage label={LABEL}>
      <Heading>The Seven Testing Principles</Heading>

      {/* seven slots that fill with numbers, then gain an example each */}
      <div style={{ position: "absolute", left: 120, top: 295, width: 1680, display: "flex", justifyContent: "space-between" }}>
        {Array.from({ length: 7 }, (_, i) => (
          <Reveal key={i} at={tWelcome + 8 + i * 5}>
            <div style={{ position: "relative", width: 204, height: 190, borderRadius: 26, boxSizing: "border-box", border: `5px dashed ${C.blueMid}`, background: C.white }}>
              <Pop at={tState + i * 7} style={{ position: "absolute", left: -5, top: -5, width: 204, height: 190 }}>
                <div style={{ width: "100%", height: "100%", borderRadius: 26, background: i % 2 ? C.blueMid : C.blue, color: C.white, fontSize: 96, fontWeight: 800, display: "flex", alignItems: "center", justifyContent: "center" }}>
                  {i + 1}
                </div>
              </Pop>
              <Pop at={tExample + i * 6} rotate={8} style={{ position: "absolute", right: -16, bottom: -22 }}>
                <div style={{ background: C.yellow, borderRadius: 18, padding: 8, display: "flex", boxShadow: "0 8px 20px rgba(14,19,175,0.2)" }}>
                  <DocIcon size={62} />
                </div>
              </Pop>
            </div>
          </Reveal>
        ))}
      </div>

      {/* learning goals */}
      <div style={{ position: "absolute", left: 120, right: 120, top: 535, display: "flex", alignItems: "center", gap: 60, fontSize: 40, fontWeight: 700 }}>
        <Reveal at={tState} from="left">
          <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
            <Tick at={tState + 6} />
            State all seven
          </div>
        </Reveal>
        <Reveal at={tExample} from="left">
          <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
            <Tick at={tExample + 6} />
            An example of each
          </div>
        </Reveal>
        <Reveal at={tSyllabus} from="right" style={{ marginLeft: "auto" }}>
          <Pill bg={C.blueSoft} color={C.blue} size={36}>ISTQB syllabus v4.0</Pill>
        </Reveal>
      </div>

      {/* practical wisdom: what, when, results */}
      <div style={{ position: "absolute", left: 120, top: 640, width: 1680, display: "flex", gap: 40 }}>
        <Reveal at={tWisdom} from="scale" style={{ width: 360 }}>
          <Card style={{ ...cardStyle, background: C.yellowSoft }}>
            <svg width={190} height={190} viewBox="0 0 100 100">
              {[-90, -45, 0, 180, 225].map((a) => (
                <line key={a} x1="80" y1="42" x2="92" y2="42" stroke={C.yellow} strokeWidth="5" strokeLinecap="round" transform={`rotate(${a} 50 42)`} opacity={prog(frame, tWisdom + 14, 16)} />
              ))}
              <circle cx="50" cy="42" r="23" fill={C.yellow} />
              <path d="M39 58 H61 L58 72 H42 Z" fill={C.yellow} />
              <rect x="40" y="74" width="20" height="6" rx="3" fill={C.blue} />
              <rect x="43" y="83" width="14" height="6" rx="3" fill={C.blue} />
              <path d="M42 42 L50 50 L58 42 M50 50 V64" fill="none" stroke={C.blue} strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <div style={caption}>Practical wisdom</div>
          </Card>
        </Reveal>

        <Reveal at={tWhat} style={{ width: 400 }}>
          <Card accent={C.blue} style={cardStyle}>
            <div style={{ position: "relative", width: 220, height: 190 }}>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 14, width: 190, paddingTop: 8 }}>
                {Array.from({ length: 9 }, (_, i) => (
                  <div key={i} style={{ width: 54, height: 46, borderRadius: 10, background: i === 4 ? C.yellow : C.blueSoft }} />
                ))}
              </div>
              <Pop at={tWhat + 12} style={{ position: "absolute", left: 62, top: 40 }}>
                <MagnifierIcon size={140} color={C.blue} />
              </Pop>
            </div>
            <div style={caption}>What to test</div>
          </Card>
        </Reveal>

        <Reveal at={tWhen} style={{ width: 400 }}>
          <Card accent={C.yellow} style={cardStyle}>
            <svg width={190} height={190} viewBox="0 0 100 100">
              <circle cx="50" cy="50" r="44" fill={C.blueSoft} stroke={C.blue} strokeWidth="6" />
              {[0, 90, 180, 270].map((a) => (
                <line key={a} x1="50" y1="12" x2="50" y2="19" stroke={C.blue} strokeWidth="4" strokeLinecap="round" transform={`rotate(${a} 50 50)`} />
              ))}
              <line x1="50" y1="50" x2="50" y2="22" stroke={C.blue} strokeWidth="6" strokeLinecap="round" transform={`rotate(${hand} 50 50)`} />
              <line x1="50" y1="50" x2="70" y2="50" stroke={C.yellow} strokeWidth="7" strokeLinecap="round" />
              <circle cx="50" cy="50" r="5" fill={C.blue} />
            </svg>
            <div style={caption}>When to test</div>
          </Card>
        </Reveal>

        <Reveal at={tResults} style={{ width: 400 }}>
          <Card accent={C.blue} style={cardStyle}>
            <div style={{ position: "relative", width: 240, height: 190, borderBottom: `6px solid ${C.grey}`, display: "flex", alignItems: "flex-end", justifyContent: "space-around" }}>
              {[80, 130, 60].map((h, i) => (
                <div key={h} style={{ width: 48, height: h * prog(frame, tResults + 8 + i * 6, 20), borderRadius: "10px 10px 0 0", background: i === 2 ? C.red : C.green }} />
              ))}
              <Pop at={tResults + 30} style={{ position: "absolute", right: -20, top: 0 }}>
                <div style={{ width: 76, height: 76, borderRadius: 38, background: C.yellow, color: C.blueDark, fontSize: 52, fontWeight: 800, display: "flex", alignItems: "center", justifyContent: "center" }}>
                  ?
                </div>
              </Pop>
            </div>
            <div style={caption}>What results mean</div>
          </Card>
        </Reveal>
      </div>
    </Stage>
  );
};
