import React from "react";
import { useCurrentFrame } from "remotion";
import { Arrow, BugIcon, Card, CodeIcon, DocIcon, Heading, Pill, Pop, Reveal, Stage, Tick, Typewriter, prog } from "../../kit";
import { C } from "../../theme";
import { LABEL, scene } from "../plan";

const Wrench: React.FC = () => (
  <svg width={64} height={64} viewBox="0 0 64 64">
    <circle cx="32" cy="32" r="32" fill={C.red} />
    <path d="M20 46 L34 32" stroke="white" strokeWidth="9" strokeLinecap="round" />
    <path d="M45 14 A12 12 0 1 0 51 27 L42 29 L36 23 Z" fill="white" />
  </svg>
);

export const Scene05: React.FC = () => {
  const frame = useCurrentFrame();
  const { cue } = scene("scene-05");
  const tPrinciple = cue("Principle three");
  const tReq = cue("Imagine a requirement");
  const tFee = cue("a fee applies");
  const tWhich = cue("never says which");
  const tCatch = cue("If you catch");
  const tSentence = cue("fix one sentence");
  const tMiss = cue("If you miss it");
  const tBuild = cue("developers build code");
  const tDefects = cue("carries new defects");
  const tThen = cue("Then you're fixing");
  const tFixReq = cue("the requirement, the code");
  const tFixCode = cue("the code and the tests");
  const tFixTests = cue("and the tests");

  const mark = prog(frame, tWhich, 14);
  const fixed = prog(frame, tSentence, 18);

  const steps = [
    { label: "Requirement", at: tMiss + 10, fix: tFixReq, icon: <DocIcon size={140} color={C.red} /> },
    { label: "Code", at: tBuild, fix: tFixCode, icon: <CodeIcon size={140} bugLine={frame >= tDefects} /> },
    { label: "Tests", at: tThen, fix: tFixTests, icon: <DocIcon size={140} /> },
  ];

  return (
    <Stage label={LABEL}>
      <Heading>Early testing saves time and money</Heading>

      <Reveal at={tReq} style={{ position: "absolute", left: 120, top: 290, width: 1360 }}>
        <Card accent={C.blue} style={{ height: 190, boxSizing: "border-box", display: "flex", alignItems: "center", gap: 34, padding: "20px 40px" }}>
          <DocIcon size={120} />
          <div style={{ fontSize: 46, fontWeight: 700, width: 670, whiteSpace: "nowrap" }}>
            <Typewriter
              text="A fee applies to transfers."
              at={tFee}
              render={(shown) => (
                <>
                  {shown.slice(0, 17)}
                  <span style={{ background: `linear-gradient(${C.yellow}, ${C.yellow}) left / ${mark * 100}% 100% no-repeat`, borderRadius: 8 }}>
                    {shown.slice(17)}
                  </span>
                </>
              )}
            />
          </div>
          <Pop at={tWhich} rotate={-4}>
            <Pill bg={C.red} color="white" size={38}>Which transfers?</Pill>
          </Pop>
        </Card>
      </Reveal>

      <Pop at={tPrinciple} style={{ position: "absolute", left: 1540, top: 350 }}>
        <Pill size={40}>Principle 3</Pill>
      </Pop>

      <Reveal at={tCatch} from="left" style={{ position: "absolute", left: 120, top: 530, width: 600 }}>
        <Card accent={C.green} style={{ height: 450, boxSizing: "border-box" }}>
          <div style={{ fontSize: 44, fontWeight: 800, color: C.blue }}>Caught in review</div>
          <div style={{ marginTop: 28, background: C.greyLight, borderRadius: 18, padding: "30px 36px", display: "flex", flexDirection: "column", gap: 24 }}>
            <div style={{ height: 14, width: "90%", borderRadius: 7, background: C.grey, opacity: 0.35 }} />
            <div style={{ height: 30, borderRadius: 10, background: C.redSoft, overflow: "hidden" }}>
              <div style={{ height: "100%", width: `${fixed * 100}%`, background: C.green }} />
            </div>
            <div style={{ height: 14, width: "70%", borderRadius: 7, background: C.grey, opacity: 0.35 }} />
          </div>
          <Reveal at={tSentence}>
            <div style={{ display: "flex", alignItems: "center", gap: 24, marginTop: 40, fontSize: 44, fontWeight: 700 }}>
              <Tick at={tSentence + 8} size={70} color={C.green} tickColor="white" />
              Fix 1 sentence
            </div>
          </Reveal>
        </Card>
      </Reveal>

      <Reveal at={tMiss} from="right" style={{ position: "absolute", left: 780, top: 530, width: 1020 }}>
        <Card accent={C.red} style={{ height: 450, boxSizing: "border-box" }}>
          <div style={{ fontSize: 44, fontWeight: 800, color: C.red }}>Missed</div>
          <div style={{ display: "flex", justifyContent: "center", alignItems: "flex-start", marginTop: 24 }}>
            {steps.map((s, i) => (
              <React.Fragment key={s.label}>
                {i > 0 && (
                  <Reveal at={s.at - 6} from="none" style={{ marginTop: 40 }}>
                    <Arrow at={s.at - 6} width={120} />
                  </Reveal>
                )}
                <div style={{ width: 230, display: "flex", flexDirection: "column", alignItems: "center" }}>
                  <Reveal at={s.at} from="scale" style={{ position: "relative", height: 140 }}>
                    {s.icon}
                    {s.label === "Code" &&
                      [0, 1, 2].map((b) => (
                        <Pop key={b} at={tDefects + b * 8} rotate={b * 25 - 25} style={{ position: "absolute", left: [-28, 108, 92][b], top: [20, -10, 90][b] }}>
                          <BugIcon size={60} />
                        </Pop>
                      ))}
                  </Reveal>
                  <Reveal at={s.at} from="none">
                    <div style={{ fontSize: 36, fontWeight: 700, marginTop: 12 }}>{s.label}</div>
                  </Reveal>
                  <Pop at={s.fix} style={{ marginTop: 18, height: 64 }}>
                    <Wrench />
                  </Pop>
                </div>
              </React.Fragment>
            ))}
          </div>
        </Card>
      </Reveal>
    </Stage>
  );
};
