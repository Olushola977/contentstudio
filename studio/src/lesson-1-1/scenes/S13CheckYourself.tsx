import React from "react";
import { useCurrentFrame } from "remotion";
import { Card, Heading, Pill, Reveal, Stage, prog, window01 } from "../../kit";
import { C, FPS } from "../../theme";
import { LABEL, scene } from "../plan";

const QUESTIONS = [
  "A field accepts dates in the wrong format because the developer forgot a validation rule. What is the error, the defect and the failure?",
  "Is reviewing a requirements document testing? Why?",
  "An app meets every written requirement, but customers can't complete sign-up on their phones. Is that a verification or a validation problem?",
];

const Ring: React.FC<{ start: number; dur: number }> = ({ start, dur }) => {
  const frame = useCurrentFrame();
  const t = Math.min(1, Math.max(0, (frame - start) / dur));
  const left = Math.max(1, Math.ceil((dur - (frame - start)) / FPS));
  const R = 80;
  const L = 2 * Math.PI * R;
  return (
    <div style={{ position: "relative", width: 200, height: 200, opacity: prog(frame, start, 8) }}>
      <svg width={200} height={200} style={{ rotate: "-90deg" }}>
        <circle cx={100} cy={100} r={R} fill="none" stroke={C.blueSoft} strokeWidth={18} />
        <circle cx={100} cy={100} r={R} fill="none" stroke={C.yellow} strokeWidth={18} strokeLinecap="round" strokeDasharray={L} strokeDashoffset={L * t} />
      </svg>
      <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 80, fontWeight: 800, color: C.blue }}>
        {left}
      </div>
    </div>
  );
};

export const S13CheckYourself: React.FC = () => {
  const frame = useCurrentFrame();
  const { plan, dur } = scene("scene-13");
  // segments 0..2 = questions (segment 0 also has the intro); a pause follows each
  const qs = QUESTIONS.map((q, i) => {
    const seg = plan.segments[i];
    const pause = plan.pauses[i];
    const from = i === 0 ? seg.start + Math.round(seg.dur * 0.25) : seg.start - 6;
    return { q, from, to: pause.start + pause.dur + 4, pause };
  });

  return (
    <Stage label={LABEL}>
      <Heading>Check yourself</Heading>
      <Reveal at={6} from="right" style={{ position: "absolute", right: 120, top: 160 }}>
        <Pill size={34}>⏸ Pause the video and answer</Pill>
      </Reveal>
      {qs.map((x, i) => (
        <div
          key={i}
          style={{
            position: "absolute",
            left: 120,
            right: 120,
            top: 320,
            opacity: window01(frame, x.from, i === qs.length - 1 ? dur + 100 : x.to),
            translate: `${(1 - prog(frame, x.from, 18)) * 60}px 0px`,
          }}
        >
          <Card accent={C.blue} style={{ padding: "44px 56px", display: "flex", alignItems: "center", gap: 50, minHeight: 420, boxSizing: "border-box" }}>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 34, fontWeight: 800, color: C.blueMid, letterSpacing: 3 }}>QUESTION {i + 1} OF 3</div>
              <div style={{ fontSize: 54, fontWeight: 700, lineHeight: 1.3, marginTop: 16 }}>{x.q}</div>
            </div>
            <Ring start={x.pause.start} dur={x.pause.dur} />
          </Card>
        </div>
      ))}
      <div style={{ position: "absolute", left: 0, right: 0, top: 820, display: "flex", justifyContent: "center", gap: 22 }}>
        {qs.map((x, i) => (
          <div key={i} style={{ width: 70, height: 14, borderRadius: 7, background: frame >= x.from ? C.blue : C.blueSoft }} />
        ))}
      </div>
    </Stage>
  );
};
