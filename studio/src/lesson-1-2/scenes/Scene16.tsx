import React from "react";
import { useCurrentFrame } from "remotion";
import { Arrow, BugIcon, Card, CodeIcon, DocIcon, Heading, MagnifierIcon, Pill, Pop, Reveal, Stage, prog, window01 } from "../../kit";
import { C, FPS, MONO } from "../../theme";
import { LABEL, scene } from "../plan";

const Ring: React.FC<{ start: number; dur: number }> = ({ start, dur }) => {
  const frame = useCurrentFrame();
  const t = Math.min(1, Math.max(0, (frame - start) / dur));
  const left = Math.max(1, Math.ceil((dur - (frame - start)) / FPS));
  const L = 2 * Math.PI * 80;
  return (
    <div style={{ position: "relative", width: 200, height: 200, flexShrink: 0, opacity: prog(frame, start, 8) }}>
      <svg width={200} height={200} style={{ rotate: "-90deg" }}>
        <circle cx={100} cy={100} r={80} fill="none" stroke={C.blueSoft} strokeWidth={18} />
        <circle cx={100} cy={100} r={80} fill="none" stroke={C.yellow} strokeWidth={18} strokeLinecap="round" strokeDasharray={L} strokeDashoffset={L * t} />
      </svg>
      <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 80, fontWeight: 800, color: C.blue }}>
        {left}
      </div>
    </div>
  );
};

const row: React.CSSProperties = { display: "flex", alignItems: "center", justifyContent: "center", gap: 60, height: 350 };
const caption: React.CSSProperties = { fontSize: 36, fontWeight: 700, textAlign: "center", marginTop: 10 };
const unknown: React.CSSProperties = { border: `6px dashed ${C.blueMid}`, background: C.blueSoft, borderRadius: 28, padding: "36px 60px", textAlign: "center", color: C.blue };

export const Scene16: React.FC = () => {
  const frame = useCurrentFrame();
  const { plan, cue, dur } = scene("scene-16");
  const tIntro = cue("Pause and think");
  const tQ1 = cue("which principle argues");
  const tReview = cue("reviewing requirements");
  const tCoding = cue("before coding starts");
  const tQ2 = cue("current ISTQB name");
  const tOld = cue("the pesticide paradox");
  const tForm = cue("a login form");
  const tField = cue("20-character password field");
  const tQ3 = cue("test every possible password");

  const visuals = [
    <div style={row}>
      <Reveal at={tReview}>
        <div style={{ position: "relative", display: "flex", flexDirection: "column", alignItems: "center" }}>
          <DocIcon size={230} />
          <Pop at={tReview + 12} style={{ position: "absolute", right: 0, top: 70 }}>
            <MagnifierIcon size={150} />
          </Pop>
          <div style={caption}>Requirements</div>
        </div>
      </Reveal>
      <Arrow at={tCoding} width={220} />
      <Reveal at={tCoding + 8}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
          <CodeIcon size={230} bugLine={false} />
          <div style={caption}>Coding</div>
        </div>
      </Reveal>
      <Pop at={tCoding + 20} style={{ marginLeft: 80 }}>
        <div style={{ ...unknown, fontSize: 52, fontWeight: 800 }}>Principle ?</div>
      </Pop>
    </div>,
    <div style={row}>
      <Reveal at={tOld} from="left">
        <div style={{ background: C.yellowSoft, border: `6px solid ${C.yellow}`, borderRadius: 28, padding: "24px 50px", display: "flex", flexDirection: "column", alignItems: "center" }}>
          <BugIcon size={130} />
          <div style={caption}>Pesticide paradox</div>
        </div>
      </Reveal>
      <Arrow at={tOld + 14} width={260} />
      <Pop at={tOld + 26}>
        <div style={{ ...unknown, width: 460 }}>
          <div style={{ fontSize: 120, fontWeight: 800, lineHeight: 1.1 }}>?</div>
          <div style={caption}>Current name</div>
        </div>
      </Pop>
    </div>,
    <div style={{ ...row, gap: 100 }}>
      <Reveal at={tForm} from="left">
        <div style={{ width: 760, background: C.greyLight, borderRadius: 28, padding: "30px 40px", boxSizing: "border-box" }}>
          <div style={{ fontSize: 36, fontWeight: 700, marginBottom: 14 }}>Password</div>
          <div style={{ height: 80, background: C.white, border: `5px solid ${C.blue}`, borderRadius: 16, display: "flex", alignItems: "center", justifyContent: "center", gap: 12 }}>
            {Array.from({ length: 20 }, (_, i) => (
              <div key={i} style={{ width: 20, height: 20, borderRadius: 10, background: C.ink, opacity: prog(frame, tField + i * 2, 6) }} />
            ))}
          </div>
          <Reveal at={tField + 30} style={{ textAlign: "center", marginTop: 22 }}>
            <Pill size={36}>20 characters</Pill>
          </Reveal>
        </div>
      </Reveal>
      <div style={{ width: 460, fontFamily: MONO, fontSize: 38, fontWeight: 700, color: C.blueMid, lineHeight: 1.45, textAlign: "center" }}>
        {["a", "b", "c"].map((ch, i) => (
          <Reveal key={ch} at={tQ3 + i * 8}>
            {"a".repeat(19) + ch}
          </Reveal>
        ))}
        <Pop at={tQ3 + 28}>
          <div style={{ fontSize: 80, color: C.blue }}>⋮ ?</div>
        </Pop>
      </div>
    </div>,
  ];

  const questions = [
    { text: "Which principle argues for reviewing requirements before coding?", at: tQ1 },
    { text: "What is the current ISTQB name for the pesticide paradox?", at: tQ2 },
    { text: "Why can't we test every possible password?", at: tQ3 },
  ];

  const qs = questions.map((q, i) => {
    const pause = plan.pauses[i];
    const from = i === 0 ? tIntro : plan.segments[i].start - 6;
    return { ...q, from, to: pause.start + pause.dur + 4, pause };
  });

  return (
    <Stage label={LABEL}>
      <Heading>Check yourself</Heading>
      <Reveal at={tIntro} from="right" style={{ position: "absolute", right: 120, top: 160 }}>
        <Pill size={36}>⏸ Pause and think</Pill>
      </Reveal>
      {qs.map((x, i) => (
        <div
          key={i}
          style={{
            position: "absolute",
            left: 120,
            right: 120,
            top: 290,
            opacity: window01(frame, x.from, i === qs.length - 1 ? dur + 100 : x.to),
            translate: `${(1 - prog(frame, x.from, 18)) * 60}px 0px`,
          }}
        >
          <Card accent={C.blue} style={{ height: 640, padding: "30px 56px", boxSizing: "border-box" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 50, height: 210, marginBottom: 20 }}>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 36, fontWeight: 800, color: C.blueMid, letterSpacing: 3 }}>QUESTION {i + 1} OF 3</div>
                <Reveal at={x.at}>
                  <div style={{ fontSize: 50, fontWeight: 700, lineHeight: 1.3, marginTop: 10 }}>{x.text}</div>
                </Reveal>
              </div>
              <div style={{ width: 200 }}>
                <Ring start={x.pause.start} dur={x.pause.dur} />
              </div>
            </div>
            {visuals[i]}
          </Card>
        </div>
      ))}
      <div style={{ position: "absolute", left: 0, right: 0, top: 960, display: "flex", justifyContent: "center", gap: 22 }}>
        {qs.map((x, i) => (
          <div key={i} style={{ width: 70, height: 14, borderRadius: 7, background: frame >= x.from ? C.blue : C.blueSoft }} />
        ))}
      </div>
    </Stage>
  );
};
