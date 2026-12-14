import React from "react";
import { useCurrentFrame } from "remotion";
import { Arrow, BugIcon, Card, CodeIcon, Cross, Heading, MagnifierIcon, Pill, Pop, Reveal, Stage, Stamp, Tick, prog } from "../../kit";
import { C } from "../../theme";
import { LABEL, scene } from "../plan";

export const Scene03: React.FC = () => {
  const frame = useCurrentFrame();
  const { cue } = scene("scene-03");
  const tPrinciple = cue("testing shows the presence");
  const tFails = cue("When a test fails");
  const tBug = cue("because of a bug");
  const tThere = cue("a defect is there");
  const tPass = cue("all your tests pass");
  const tFree = cue("product is defect free");
  const tLowers = cue("Testing lowers the chance");
  const tHiding = cue("are still hiding");
  const tAvoid = cue("So avoid promising");
  const tNoBugs = cue("there are no bugs");
  const tTested = cue("Say what you tested");
  const tFound = cue("what you found");

  const risk = 1 - 0.82 * prog(frame, tLowers + 6, 50);
  const strike = prog(frame, tNoBugs + 20, 14);
  const cardStyle: React.CSSProperties = { height: 390, boxSizing: "border-box", position: "relative" };
  const title: React.CSSProperties = { fontSize: 46, fontWeight: 800, color: C.blue };

  return (
    <Stage label={LABEL}>
      <Heading>Testing Shows Defects Exist</Heading>
      <Pop at={tPrinciple} style={{ position: "absolute", right: 120, top: 156 }}>
        <Pill size={36}>Principle 1</Pill>
      </Pop>

      <div style={{ position: "absolute", left: 120, right: 120, top: 280, display: "flex", gap: 60 }}>
        <Reveal at={tFails} style={{ flex: 1 }}>
          <Card accent={C.red} style={cardStyle}>
            <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
              <Cross at={tFails + 10} size={60} />
              <div style={title}>A test fails</div>
            </div>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 50, marginTop: 36 }}>
              <div style={{ position: "relative" }}>
                <CodeIcon size={210} />
                <Pop at={tFails + 18} style={{ position: "absolute", right: -30, bottom: -10 }}>
                  <MagnifierIcon size={120} />
                </Pop>
              </div>
              <Arrow at={tBug} width={150} />
              <Pop at={tBug + 8}>
                <BugIcon size={190} />
              </Pop>
            </div>
            <Pop at={tThere} style={{ position: "absolute", right: 36, top: 36 }}>
              <Pill bg={C.red} color={C.white} size={36}>Defect shown</Pill>
            </Pop>
          </Card>
        </Reveal>

        <Reveal at={tPass} style={{ flex: 1 }}>
          <Card accent={C.green} style={cardStyle}>
            <div style={title}>All tests pass</div>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginTop: 40 }}>
              <div style={{ display: "grid", gridTemplateColumns: "90px 90px", gap: 24 }}>
                {[0, 1, 2, 3].map((i) => (
                  <Tick key={i} at={tPass + 8 + i * 7} size={90} color={C.green} tickColor={C.white} />
                ))}
              </div>
              <Reveal at={tFree} from="scale">
                <div
                  style={{
                    width: 420,
                    height: 204,
                    borderRadius: 24,
                    border: `5px dashed ${C.blueMid}`,
                    background: C.greyLight,
                    position: "relative",
                  }}
                >
                  {[
                    { x: 34, y: 24, r: -25 },
                    { x: 290, y: 40, r: 30 },
                    { x: 70, y: 110, r: 15 },
                    { x: 300, y: 120, r: -10 },
                  ].map((b, i) => (
                    <div
                      key={i}
                      style={{ position: "absolute", left: b.x, top: b.y, rotate: `${b.r}deg`, opacity: 0.2 + 0.35 * prog(frame, tHiding + i * 5, 14) }}
                    >
                      <BugIcon size={70} color={C.grey} />
                    </div>
                  ))}
                  <div style={{ position: "absolute", width: "100%", top: 36, textAlign: "center", fontSize: 96, fontWeight: 800, color: C.blue }}>?</div>
                </div>
              </Reveal>
            </div>
            <div style={{ position: "absolute", right: 36, top: 30 }}>
              <Stamp at={tFree + 6} text="NOT PROVEN" size={36} rotate={-6} />
            </div>
          </Card>
        </Reveal>
      </div>

      <Reveal at={tLowers} style={{ position: "absolute", left: 120, right: 120, top: 705 }}>
        <Card style={{ padding: "26px 40px", display: "flex", alignItems: "center", gap: 36 }}>
          <div style={{ fontSize: 36, fontWeight: 700 }}>Risk of hidden defects</div>
          <div style={{ flex: 1, height: 40, borderRadius: 20, background: C.greyLight, overflow: "hidden" }}>
            <div style={{ width: `${risk * 100}%`, height: "100%", borderRadius: 20, background: C.yellow }} />
          </div>
          <Pop at={tHiding}>
            <Pill bg={C.blue} color={C.white} size={36}>&gt; 0</Pill>
          </Pop>
        </Card>
      </Reveal>

      <Reveal at={tAvoid} from="left" style={{ position: "absolute", left: 120, top: 860, width: 640 }}>
        <Card style={{ height: 120, boxSizing: "border-box", padding: "0 36px", display: "flex", alignItems: "center", gap: 24, background: C.redSoft }}>
          <Cross at={tNoBugs} size={60} />
          <div style={{ position: "relative", fontSize: 42, fontWeight: 700, whiteSpace: "nowrap" }}>
            “There are no bugs”
            <div style={{ position: "absolute", left: 0, top: "52%", height: 7, borderRadius: 4, background: C.red, width: `${strike * 100}%` }} />
          </div>
        </Card>
      </Reveal>

      <Reveal at={tTested} from="right" style={{ position: "absolute", left: 820, right: 120, top: 860 }}>
        <Card style={{ height: 120, boxSizing: "border-box", padding: "0 40px", display: "flex", alignItems: "center", gap: 28, background: C.greenSoft }}>
          <Tick at={tTested + 8} size={60} color={C.green} tickColor={C.white} />
          <div style={{ fontSize: 40, fontWeight: 700 }}>Tested: payments</div>
          <Reveal at={tFound} from="left" style={{ display: "flex", alignItems: "center", gap: 20, marginLeft: "auto" }}>
            <BugIcon size={60} />
            <div style={{ fontSize: 40, fontWeight: 700 }}>Found: 2 bugs</div>
          </Reveal>
        </Card>
      </Reveal>
    </Stage>
  );
};
