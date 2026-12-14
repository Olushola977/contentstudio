import React from "react";
import { useCurrentFrame } from "remotion";
import { BugIcon, Card, Heading, MagnifierIcon, Pill, Pop, Reveal, Stage, Tick, prog } from "../../kit";
import { C } from "../../theme";
import { LABEL, scene } from "../plan";

const MODULES = ["Login", "Payments", "Accounts", "Cards", "Settings", "Profile"];
const TW = 340;
const TH = 290;
const tileX = (i: number) => 120 + (i % 3) * 370;
const tileY = (i: number) => 330 + Math.floor(i / 3) * 320;

// Clustered spots as [tile, column, row]. Most bugs land in Payments (tile 1).
const CLUSTER: [number, number, number][] = [
  [1, 0, 0], [1, 1, 0], [1, 2, 0], [1, 3, 0], [1, 0, 1], [1, 1, 1],
  [1, 2, 1], [1, 3, 1], [3, 1, 0], [3, 2, 1], [0, 1, 0], [2, 2, 0],
];
const spot = (tile: number, col: number, row: number) => ({ x: tileX(tile) + 27 + col * 75, y: tileY(tile) + 85 + row * 65 });

export const Scene06: React.FC = () => {
  const frame = useCurrentFrame();
  const { cue } = scene("scene-06");
  const tPrinciple = cue("Principle four");
  const tSystem = cue("Defects usually aren't");
  const tEven = cue("spread evenly");
  const tSmall = cue("A small number");
  const tBank = cue("In a banking app");
  const tPay = cue("the payments module");
  const tMore = cue("keep producing bugs");
  const tQuiet = cue("profile page stays quiet");
  const tSignal = cue("That's a signal");
  const tFollow = cue("Follow the clusters");
  const tGuide = cue("use them to guide");
  const tRisk = cue("risk-based testing");

  const move = prog(frame, tSmall, 34);
  const hot = prog(frame, tPay, 14);
  const calm = prog(frame, tQuiet, 14);
  const ring = frame >= tSignal ? ((frame - tSignal) % 36) / 36 : 0;
  const look = prog(frame, tFollow, 24);

  const efforts = [
    { name: "Payments", w: 440, color: C.red },
    { name: "Cards", w: 200, color: C.yellow },
    { name: "Profile", w: 90, color: C.blueMid },
  ];

  return (
    <Stage label={LABEL}>
      <Heading>Defects Cluster Together</Heading>
      <Pop at={tPrinciple} style={{ position: "absolute", right: 120, top: 160 }}>
        <Pill size={36}>Principle 4</Pill>
      </Pop>

      {MODULES.map((name, i) => (
        <Reveal key={name} at={tSystem + i * 4} from="scale" style={{ position: "absolute", left: tileX(i), top: tileY(i) }}>
          <div style={{ position: "relative", width: TW, height: TH, borderRadius: 28, background: C.greyLight, overflow: "hidden" }}>
            {(i === 1 || i === 5) && (
              <div
                style={{
                  position: "absolute",
                  inset: 0,
                  borderRadius: 28,
                  boxSizing: "border-box",
                  background: i === 1 ? C.redSoft : C.greenSoft,
                  border: `8px solid ${i === 1 ? C.red : C.green}`,
                  opacity: i === 1 ? hot : calm,
                }}
              />
            )}
            <Reveal at={tBank + i * 3} style={{ position: "relative", textAlign: "center", marginTop: 18, fontSize: 40, fontWeight: 700, color: C.blueDark }}>
              {name}
            </Reveal>
          </div>
        </Reveal>
      ))}

      {frame >= tSignal && (
        <div
          style={{
            position: "absolute",
            left: tileX(1) - ring * 22,
            top: tileY(0) - ring * 22,
            width: TW + ring * 44,
            height: TH + ring * 44,
            boxSizing: "border-box",
            borderRadius: 36,
            border: `8px solid ${C.red}`,
            opacity: 1 - ring,
          }}
        />
      )}

      {CLUSTER.map(([tile, col, row], i) => {
        const from = spot(Math.floor(i / 2), 1 + (i % 2), 1);
        const to = spot(tile, col, row);
        return (
          <Pop
            key={i}
            at={tEven + i * 2}
            style={{ position: "absolute", left: from.x + (to.x - from.x) * move, top: from.y + (to.y - from.y) * move, height: 60 }}
          >
            <BugIcon size={60} />
          </Pop>
        );
      })}
      {[0, 1, 2].map((col) => {
        const p = spot(1, col, 2);
        return (
          <Pop key={col} at={tMore + col * 12} style={{ position: "absolute", left: p.x, top: p.y, height: 60 }}>
            <BugIcon size={60} />
          </Pop>
        );
      })}

      <div style={{ position: "absolute", left: tileX(5), width: TW, top: tileY(5) + 100, display: "flex", flexDirection: "column", alignItems: "center", gap: 14 }}>
        <Tick at={tQuiet} size={90} color={C.green} tickColor={C.white} />
        <Reveal at={tQuiet + 6} style={{ fontSize: 36, fontWeight: 700, color: C.green }}>
          Quiet
        </Reveal>
      </div>

      <Pop at={tSignal} style={{ position: "absolute", left: tileX(1) + 80, width: 180, top: 290, textAlign: "center" }}>
        <Pill bg={C.red} color={C.white} size={36}>Signal!</Pill>
      </Pop>

      <div style={{ position: "absolute", left: tileX(1) + 250 + (1 - look) * 260, top: 510 + (1 - look) * 120, opacity: look }}>
        <MagnifierIcon size={160} color={C.blue} />
      </div>

      <Reveal at={tFollow} from="right" style={{ position: "absolute", left: 1270, top: 330 }}>
        <Card accent={C.yellow} style={{ width: 530, height: 610, boxSizing: "border-box" }}>
          <div style={{ fontSize: 48, fontWeight: 800, color: C.blue }}>Test effort</div>
          {efforts.map((e, i) => (
            <div key={e.name} style={{ marginTop: 34 }}>
              <div style={{ fontSize: 36, fontWeight: 600, marginBottom: 8 }}>{e.name}</div>
              <div style={{ width: e.w * prog(frame, tGuide + i * 8, 24), height: 44, borderRadius: 22, background: e.color }} />
            </div>
          ))}
          <Pop at={tRisk} style={{ marginTop: 44, textAlign: "center" }}>
            <Pill bg={C.blue} color={C.white} size={36}>Risk-based testing</Pill>
          </Pop>
        </Card>
      </Reveal>
    </Stage>
  );
};
