import React from "react";
import { useCurrentFrame } from "remotion";
import { BugIcon, Card, Cross, Heading, PersonIcon, Pill, Pop, Reveal, Stage, Tick } from "../../kit";
import { C } from "../../theme";
import { LABEL, scene } from "../plan";

const SEARCH = [0, 4, 2, 7, 3, 8, 1, 5, 6];

export const Scene09: React.FC = () => {
  const frame = useCurrentFrame();
  const { cue } = scene("scene-09");
  const tSeven = cue("Principle seven");
  const tOlder = cue("Older material calls it");
  const tRemove = cue("Removing defects doesn't");
  const tSuccess = cue("make a product successful");
  const tNeeds = cue("meet users' needs");
  const tApp = cue("Imagine a savings app");
  const tSpec = cue("works exactly as specified");
  const tNobody = cue("nobody can figure out");
  const tWithdraw = cue("withdraw their money");
  const tValid = cue("validation matters");
  const tVerif = cue("as well as verification");

  const active = frame >= tNobody ? SEARCH[Math.floor((frame - tNobody) / 14) % SEARCH.length] : -1;

  return (
    <Stage label={LABEL}>
      <Heading>Absence-of-Defects Fallacy</Heading>

      <Reveal at={tSeven} from="left" style={{ position: "absolute", left: 120, top: 284 }}>
        <Pill size={36} bg={C.blue} color={C.white}>Principle 7</Pill>
      </Reveal>
      <Reveal at={tOlder} from="left" style={{ position: "absolute", left: 392, top: 284 }}>
        <Pill size={36} bg={C.greyLight} color={C.grey}>Older name: absence-of-errors</Pill>
      </Reveal>

      {/* No defects is not the same as success */}
      <Reveal at={tRemove} style={{ position: "absolute", left: 120, top: 380, width: 880 }}>
        <Card accent={C.blue} style={{ height: 320, boxSizing: "border-box", position: "relative" }}>
          <div style={{ position: "absolute", left: 50, top: 30, width: 260, display: "flex", flexDirection: "column", alignItems: "center" }}>
            <div style={{ position: "relative", width: 130, height: 130 }}>
              <BugIcon size={130} color={C.grey} />
              <div style={{ position: "absolute", right: -20, bottom: -4 }}>
                <Cross at={tRemove + 18} size={64} />
              </div>
            </div>
            <div style={{ fontSize: 36, fontWeight: 700, marginTop: 8 }}>No defects</div>
          </div>
          <Pop at={tSuccess} style={{ position: "absolute", left: 360, top: 35, width: 160, textAlign: "center" }}>
            <div style={{ fontSize: 130, fontWeight: 800, color: C.red, lineHeight: 1 }}>≠</div>
          </Pop>
          <Reveal at={tSuccess + 8} from="scale" style={{ position: "absolute", right: 50, top: 30, width: 260, display: "flex", flexDirection: "column", alignItems: "center" }}>
            <svg width={130} height={130} viewBox="0 0 100 100">
              <path d="M50 6 L63 35 L95 38 L71 60 L78 92 L50 75 L22 92 L29 60 L5 38 L37 35 Z" fill={C.yellow} stroke={C.yellow} strokeWidth={4} strokeLinejoin="round" />
            </svg>
            <div style={{ fontSize: 36, fontWeight: 700, marginTop: 8 }}>Success</div>
          </Reveal>
          <Reveal at={tNeeds} style={{ position: "absolute", left: 0, right: 0, top: 224, textAlign: "center" }}>
            <Pill size={36}>Meet users' needs!</Pill>
          </Reveal>
        </Card>
      </Reveal>

      {/* Savings app */}
      <Reveal at={tApp} from="up" style={{ position: "absolute", left: 1090, top: 370 }}>
        <div style={{ width: 360, height: 580, boxSizing: "border-box", border: `12px solid ${C.blueDark}`, borderRadius: 54, background: C.white, padding: 24, boxShadow: "0 18px 50px rgba(14,19,175,0.18)" }}>
          <div style={{ background: C.blue, color: C.white, borderRadius: 24, padding: "16px 0", textAlign: "center" }}>
            <div style={{ fontSize: 36, fontWeight: 600 }}>Savings</div>
            <div style={{ fontSize: 52, fontWeight: 800, color: C.yellow }}>$2,500</div>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 18, marginTop: 30 }}>
            {SEARCH.map((_, i) => (
              <div key={i} style={{ height: 88, borderRadius: 20, background: i === active ? C.yellow : C.blueSoft, display: "flex", alignItems: "center", justifyContent: "center" }}>
                <div style={{ width: 34, height: 34, borderRadius: i % 3 === 0 ? 17 : 6, rotate: i % 3 === 2 ? "45deg" : "0deg", background: C.blueMid }} />
              </div>
            ))}
          </div>
        </div>
      </Reveal>

      {/* Spec checklist */}
      <Reveal at={tSpec} from="right" style={{ position: "absolute", left: 1500, top: 370 }}>
        <Card accent={C.green} style={{ width: 300, boxSizing: "border-box", padding: 28 }}>
          <div style={{ fontSize: 36, fontWeight: 800, color: C.blue, marginBottom: 16 }}>Spec</div>
          {["Deposit", "Balance", "Withdraw"].map((s, i) => (
            <div key={s} style={{ display: "flex", alignItems: "center", gap: 14, fontSize: 36, fontWeight: 600, marginTop: 14 }}>
              <Tick at={tSpec + 8 + i * 10} size={44} color={C.green} tickColor={C.white} />
              {s}
            </div>
          ))}
        </Card>
      </Reveal>

      {/* Confused user */}
      <Reveal at={tNobody} from="right" style={{ position: "absolute", left: 1570, top: 780 }}>
        <PersonIcon size={170} color={C.blueMid} />
      </Reveal>
      <Pop at={tWithdraw} style={{ position: "absolute", left: 1500, top: 704, width: 300, textAlign: "center" }}>
        <Pill size={36} bg={C.redSoft} color={C.red}>Withdraw??</Pill>
      </Pop>

      {/* Verification and validation */}
      <Reveal at={tVerif} style={{ position: "absolute", left: 120, top: 740 }}>
        <Card accent={C.blue} style={{ width: 420, height: 200, boxSizing: "border-box", padding: "26px 30px" }}>
          <div style={{ fontSize: 44, fontWeight: 800, color: C.blue }}>Verification</div>
          <div style={{ display: "flex", alignItems: "center", gap: 16, marginTop: 14, fontSize: 36, fontWeight: 600 }}>
            <Tick at={tVerif + 10} size={50} />
            Built it right
          </div>
        </Card>
      </Reveal>
      <Reveal at={tValid} style={{ position: "absolute", left: 580, top: 740 }}>
        <Card accent={C.yellow} style={{ width: 420, height: 200, boxSizing: "border-box", padding: "26px 30px", background: C.yellowSoft }}>
          <div style={{ fontSize: 44, fontWeight: 800, color: C.blue }}>Validation</div>
          <div style={{ display: "flex", alignItems: "center", gap: 16, marginTop: 14, fontSize: 36, fontWeight: 600 }}>
            <PersonIcon size={50} />
            Right thing?
          </div>
        </Card>
      </Reveal>
    </Stage>
  );
};
