import React from "react";
import { useCurrentFrame } from "remotion";
import { Arrow, BugIcon, Card, Heading, MagnifierIcon, PersonIcon, Pill, Pop, Reveal, ScreenIcon, Stage, Tick, prog } from "../../kit";
import { C } from "../../theme";
import { LABEL, scene } from "../plan";

export const Scene13: React.FC = () => {
  const frame = useCurrentFrame();
  const { cue } = scene("scene-13");
  const tYear = cue("In 2019");
  const tJudge = cue("High Court judge");
  const tQuote = cue("bugs, errors and defects");
  const tStark = cue("starkest example");
  const tPrinciple = cue("principle one");
  const tPast = cue("No amount of");
  const tNone = cue("has no defects");
  const tUsers = cue("users report something");
  const tSerious = cue("take it seriously");
  const tInvest = cue("and investigate");
  const tBehind = cue("Behind the screen");
  const tPeople = cue("real people");
  const tLives = cue("lives can be affected");

  const bang = prog(frame, tJudge + 14, 8);
  const sweep = Math.sin(prog(frame, tInvest, 45) * Math.PI * 2) * 22;

  return (
    <Stage label={LABEL}>
      <Heading>Bugs, Errors and Defects</Heading>

      <Reveal at={tYear} style={{ position: "absolute", left: 120, top: 290, width: 800 }}>
        <Card accent={C.blue} style={{ height: 370, boxSizing: "border-box" }}>
          <Pill size={36}>2019 · High Court</Pill>
          <div style={{ display: "flex", alignItems: "center", gap: 36, marginTop: 30 }}>
            <Pop at={tJudge}>
              <svg width={180} height={180} viewBox="0 0 100 100">
                <g transform={`rotate(${-35 * (1 - bang)} 82 62)`}>
                  <rect x="16" y="28" width="44" height="26" rx="6" fill={C.blue} />
                  <rect x="24" y="28" width="6" height="26" fill={C.yellow} />
                  <rect x="46" y="28" width="6" height="26" fill={C.yellow} />
                  <line x1="42" y1="52" x2="82" y2="66" stroke={C.blue} strokeWidth="9" strokeLinecap="round" />
                </g>
                <rect x="12" y="78" width="54" height="12" rx="5" fill={C.blueMid} />
              </svg>
            </Pop>
            <Reveal at={tQuote} from="right" style={{ flex: 1 }}>
              <div style={{ fontSize: 46, fontWeight: 700, lineHeight: 1.35 }}>
                Horizon <span style={{ background: C.yellow, borderRadius: 8, padding: "0 8px" }}>“contained bugs, errors and defects”</span>
              </div>
            </Reveal>
          </div>
        </Card>
      </Reveal>

      <Reveal at={tStark} style={{ position: "absolute", left: 970, top: 290, width: 830 }}>
        <Card accent={C.yellow} style={{ height: 370, boxSizing: "border-box" }}>
          <Reveal at={tPrinciple} from="scale">
            <Pill bg={C.blue} color={C.white} size={36}>Principle 1</Pill>
          </Reveal>
          <div style={{ display: "flex", alignItems: "center", gap: 22, marginTop: 34, height: 110 }}>
            {[0, 1, 2, 3, 4].map((i) => (
              <Tick key={i} at={tPast + i * 7} size={76} color={C.green} tickColor={C.white} />
            ))}
            <Pop at={tNone} style={{ marginLeft: 20, position: "relative" }}>
              <BugIcon size={96} />
              <div style={{ position: "absolute", left: -12, top: -10 }}>
                <MagnifierIcon size={140} />
              </div>
            </Pop>
          </div>
          <Reveal at={tNone}>
            <div style={{ fontSize: 46, fontWeight: 800, color: C.blue, marginTop: 30 }}>
              Past passes <span style={{ color: C.red }}>≠</span> no defects
            </div>
          </Reveal>
        </Card>
      </Reveal>

      <Reveal at={tUsers} from="left" style={{ position: "absolute", left: 120, top: 710 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
          <PersonIcon size={160} />
          <div style={{ background: C.yellowSoft, border: `5px solid ${C.yellow}`, borderRadius: "36px 36px 36px 6px", padding: "24px 30px", fontSize: 38, fontWeight: 700, marginBottom: 60 }}>
            “That’s strange…”
          </div>
        </div>
      </Reveal>

      <div style={{ position: "absolute", left: 685, top: 760 }}>
        <Arrow at={tSerious} width={130} />
      </div>

      <Reveal at={tInvest} from="scale" style={{ position: "absolute", left: 830, top: 710, width: 280, textAlign: "center" }}>
        <div style={{ translate: `${sweep}px 0px` }}>
          <MagnifierIcon size={160} color={C.blue} />
        </div>
        <div style={{ fontSize: 42, fontWeight: 800, color: C.blue, marginTop: 8 }}>Investigate</div>
      </Reveal>

      <Reveal at={tBehind} from="right" style={{ position: "absolute", left: 1180, top: 700, width: 620 }}>
        <Card style={{ height: 290, boxSizing: "border-box", padding: "20px 30px" }}>
          <div style={{ position: "relative", height: 170 }}>
            {[30, 390, 120, 300].map((x, i) => (
              <Reveal key={x} at={tPeople + i * 6} from={x < 200 ? "right" : "left"} dist={90} style={{ position: "absolute", left: x, top: i < 2 ? 36 : 20 }}>
                <PersonIcon size={140} color={i < 2 ? C.blueMid : C.blue} />
              </Reveal>
            ))}
            <div style={{ position: "absolute", left: 195, top: 0 }}>
              <ScreenIcon size={170} />
            </div>
          </div>
          <Reveal at={tLives}>
            <div style={{ fontSize: 42, fontWeight: 800, textAlign: "center", marginTop: 18 }}>Real people, real lives</div>
          </Reveal>
        </Card>
      </Reveal>
    </Stage>
  );
};
