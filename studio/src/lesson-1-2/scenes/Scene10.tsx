import React from "react";
import { useCurrentFrame } from "remotion";
import { Card, Heading, MagnifierIcon, PersonIcon, Pill, Pop, Reveal, ScreenIcon, Stage, Tick, prog } from "../../kit";
import { C } from "../../theme";
import { LABEL, scene } from "../plan";

export const Scene10: React.FC = () => {
  const frame = useCurrentFrame();
  const { cue } = scene("scene-10");
  const tTeam = cue("A team has");
  const tTests = cue("200 regression tests");
  const tPassed = cue("passed for six releases");
  const tCustomers = cue("customers kept reporting");
  const tNew = cue("new bill-payment feature");
  const tWhat = cue("What's going on");
  const tPause = cue("Pause for a moment");
  const tWhich = cue("Which principles would");
  const tOld = cue("what those old tests");

  const count = Math.round(200 * prog(frame, tTests, 30));
  const focus = prog(frame, tOld, 16);
  const cardStyle: React.CSSProperties = { height: 440, boxSizing: "border-box" };

  return (
    <Stage label={LABEL}>
      <Heading>The Wallet App Puzzle</Heading>
      <div style={{ position: "absolute", left: 120, right: 120, top: 290, display: "flex", gap: 40 }}>
        <Reveal at={tTeam} style={{ flex: 1 }}>
          <Card accent={C.blue} style={{ ...cardStyle, outline: `${8 * focus}px solid ${C.yellow}` }}>
            <div style={{ fontSize: 90, fontWeight: 800, color: C.blue, lineHeight: 1.1 }}>{count}</div>
            <div style={{ fontSize: 40, fontWeight: 700, lineHeight: 1.2 }}>regression tests</div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(10, 28px)", gap: 9, marginTop: 24 }}>
              {Array.from({ length: 50 }, (_, i) => (
                <div
                  key={i}
                  style={{ width: 28, height: 28, borderRadius: 6, background: frame >= tPassed + i ? C.green : C.blueSoft }}
                />
              ))}
            </div>
          </Card>
        </Reveal>
        <Reveal at={tPassed} style={{ flex: 1 }}>
          <Card accent={C.green} style={cardStyle}>
            <div style={{ fontSize: 40, fontWeight: 700, lineHeight: 1.1 }}>
              <span style={{ fontSize: 90, fontWeight: 800, color: C.blue }}>6</span> releases
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", rowGap: 14, marginTop: 24 }}>
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <div key={n} style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
                  <Tick at={tPassed + n * 7} size={76} color={C.green} tickColor={C.white} />
                  <div style={{ fontSize: 36, fontWeight: 600, color: C.grey }}>v{n}</div>
                </div>
              ))}
            </div>
          </Card>
        </Reveal>
        <Reveal at={tCustomers} style={{ flex: 1 }}>
          <Card accent={C.red} style={cardStyle}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", height: 70 }}>
              <div style={{ fontSize: 46, fontWeight: 800, color: C.blue }}>Bill payment</div>
              <Pop at={tNew}>
                <Pill size={36}>NEW</Pill>
              </Pop>
            </div>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginTop: 20 }}>
              <ScreenIcon size={250} />
              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                {[0, 1, 2].map((i) => (
                  <Reveal key={i} at={tCustomers + 10 + i * 12} from="right">
                    <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
                      <PersonIcon size={82} color={i === 1 ? C.blueMid : C.blue} />
                      <div
                        style={{
                          fontSize: 40,
                          fontWeight: 800,
                          color: C.red,
                          background: C.redSoft,
                          padding: "0 30px",
                          borderRadius: "30px 30px 30px 4px",
                        }}
                      >
                        !
                      </div>
                    </div>
                  </Reveal>
                ))}
              </div>
            </div>
          </Card>
        </Reveal>
      </div>

      <Pop at={tOld} style={{ position: "absolute", left: 520, top: 630 }}>
        <MagnifierIcon size={130} />
      </Pop>

      <div style={{ position: "absolute", left: 120, top: 768, height: 80, display: "flex", alignItems: "center", gap: 36 }}>
        <Reveal at={tWhat} from="left">
          <div style={{ fontSize: 48, fontWeight: 800 }}>What's going on?</div>
        </Reveal>
        <Pop at={tPause}>
          <div style={{ width: 76, height: 76, borderRadius: 38, background: C.yellow, display: "flex", alignItems: "center", justifyContent: "center", gap: 12 }}>
            <div style={{ width: 11, height: 34, borderRadius: 4, background: C.blue }} />
            <div style={{ width: 11, height: 34, borderRadius: 4, background: C.blue }} />
          </div>
        </Pop>
        <Reveal at={tWhich} from="left">
          <div style={{ fontSize: 44, fontWeight: 700, color: C.blue }}>Which principles?</div>
        </Reveal>
        <div style={{ display: "flex", gap: 12 }}>
          {[1, 2, 3, 4, 5, 6, 7].map((n) => (
            <Pop key={n} at={tWhich + n * 5}>
              <div style={{ width: 64, height: 64, borderRadius: 32, background: C.blue, color: C.white, fontSize: 36, fontWeight: 700, display: "flex", alignItems: "center", justifyContent: "center" }}>
                {n}
              </div>
            </Pop>
          ))}
        </div>
      </div>

      <Reveal at={tOld} style={{ position: "absolute", left: 120, top: 878 }}>
        <Card style={{ padding: "22px 44px", background: C.yellowSoft, fontSize: 40, fontWeight: 600 }}>
          <b style={{ color: C.blue }}>Hint:</b> what were the old tests written to check?
        </Card>
      </Reveal>
    </Stage>
  );
};
