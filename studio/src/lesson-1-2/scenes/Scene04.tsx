import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { Card, Cross, Heading, MagnifierIcon, PersonIcon, Pill, Pop, Reveal, Stage, prog } from "../../kit";
import { C } from "../../theme";
import { LABEL, scene } from "../plan";

const AMOUNTS = ["0", "0.01", "-1", "999,999", "50.005", "abc"];

export const Scene04: React.FC = () => {
  const frame = useCurrentFrame();
  const { cue } = scene("scene-04");
  const tTwo = cue("Principle two");
  const tExcept = cue("Except in trivial cases");
  const tInput = cue("every input");
  const tPath = cue("every path");
  const tAmount = cue("amount field");
  const tAccount = cue("every account type");
  const tDevice = cue("device and network");
  const tNetwork = cue("network condition");
  const tExplode = cue("The combinations explode");
  const tChoose = cue("So we choose wisely");
  const tTech = cue("We use test techniques");
  const tPrio = cue("we set priorities");
  const tEffort = cue("we put most of our effort");
  const tRisk = cue("risk is highest");

  const boom = prog(frame, tExplode, 30);
  const total = Math.round(
    interpolate(
      frame,
      [tAccount, tAccount + 12, tDevice, tDevice + 12, tNetwork, tNetwork + 12],
      [1000000, 5000000, 5000000, 100000000, 100000000, 400000000],
      { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
    ),
  );
  const amount = AMOUNTS[Math.floor(Math.max(0, frame - tAmount) / 12) % AMOUNTS.length];
  const risk = prog(frame, tRisk, 20);

  const factors = [
    {
      at: tAmount,
      name: "Amount",
      count: "1,000,000",
      art: (
        <div style={{ width: 210, height: 78, boxSizing: "border-box", border: `5px solid ${C.blue}`, borderRadius: 16, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 40, fontWeight: 700 }}>
          {amount}
        </div>
      ),
    },
    {
      at: tAccount,
      name: "Accounts",
      count: "5",
      art: (
        <div style={{ display: "flex" }}>
          <PersonIcon size={76} />
          <PersonIcon size={76} color={C.yellow} />
          <PersonIcon size={76} color={C.blueMid} />
        </div>
      ),
    },
    {
      at: tDevice,
      name: "Devices",
      count: "20",
      art: (
        <svg width={200} height={120} viewBox="0 0 200 120" fill={C.blueSoft} stroke={C.blue} strokeWidth={6} strokeLinejoin="round">
          <rect x="6" y="28" width="42" height="80" rx="9" />
          <rect x="62" y="12" width="66" height="96" rx="10" />
          <rect x="142" y="48" width="52" height="46" rx="6" />
          <line x1="136" y1="106" x2="196" y2="106" strokeLinecap="round" />
        </svg>
      ),
    },
    {
      at: tNetwork,
      name: "Networks",
      count: "4",
      art: (
        <svg width={160} height={120} viewBox="0 0 160 120">
          {[30, 55, 80, 105].map((h, i) => (
            <rect key={h} x={8 + i * 40} y={112 - h} width={26} height={h} rx={7} fill={i < 3 ? C.blue : C.yellow} />
          ))}
        </svg>
      ),
    },
  ];

  const strategies = [
    {
      at: tTech,
      title: "Test techniques",
      art: (
        <svg width={120} height={120} viewBox="0 0 120 120">
          {[14, 37, 60, 83, 106].map((x) => (
            <circle key={x} cx={x} cy={14} r={9} fill={C.blueMid} />
          ))}
          <path d="M8 34 H112 L72 74 V92 H48 V74 Z" fill={C.blueSoft} stroke={C.blue} strokeWidth={5} strokeLinejoin="round" />
          <circle cx={60} cy={108} r={11} fill={C.yellow} />
        </svg>
      ),
    },
    {
      at: tPrio,
      title: "Priorities",
      art: (
        <svg width={120} height={120} viewBox="0 0 120 120">
          {[110, 80, 52].map((w, i) => (
            <g key={w}>
              <rect x={5} y={6 + i * 40} width={w * prog(frame, tPrio + i * 8, 14)} height={30} rx={8} fill={i === 0 ? C.yellow : C.blueSoft} />
              <text x={20} y={29 + i * 40} fontSize={24} fontWeight={800} fill={C.blueDark}>{i + 1}</text>
            </g>
          ))}
        </svg>
      ),
    },
    {
      at: tEffort,
      title: "Highest risk",
      art: (
        <div style={{ position: "relative", width: 120, height: 120 }}>
          <svg width={120} height={120} viewBox="0 0 120 120">
            <rect x={8} y={84} width={28} height={30} rx={6} fill={C.blueSoft} />
            <rect x={46} y={66} width={28} height={48} rx={6} fill={C.blueMid} />
            <rect x={84} y={114 - (40 + 66 * risk)} width={28} height={40 + 66 * risk} rx={6} fill={C.red} />
          </svg>
          <Pop at={tRisk} style={{ position: "absolute", left: 48, top: -10 }}>
            <MagnifierIcon size={84} />
          </Pop>
        </div>
      ),
    },
  ];

  return (
    <Stage label={LABEL}>
      <Heading>Exhaustive testing is impossible</Heading>
      <Pop at={tTwo} style={{ position: "absolute", left: 1530, top: 150 }}>
        <Pill size={34}>Principle 2</Pill>
      </Pop>

      <div style={{ position: "absolute", left: 120, top: 292, display: "flex", alignItems: "center", gap: 60, fontSize: 40, fontWeight: 700 }}>
        {[
          { at: tInput, t: "Every input" },
          { at: tPath, t: "Every path" },
        ].map((x) => (
          <Reveal key={x.t} at={x.at} from="left">
            <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
              <Cross at={x.at + 6} />
              {x.t}
            </div>
          </Reveal>
        ))}
        <Reveal at={tExcept} from="none">
          <span style={{ fontSize: 36, fontWeight: 500, color: C.grey }}>(except trivial cases)</span>
        </Reveal>
      </div>

      {factors.map((f, i) => (
        <React.Fragment key={f.name}>
          <Reveal at={f.at} style={{ position: "absolute", left: 120 + i * 330, top: 400 }}>
            <Card accent={C.blue} style={{ width: 270, height: 290, padding: "20px 0", boxSizing: "border-box", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "space-between" }}>
              <div style={{ height: 120, display: "flex", alignItems: "center" }}>{f.art}</div>
              <div style={{ fontSize: 36, fontWeight: 600 }}>{f.name}</div>
              <div style={{ fontSize: 42, fontWeight: 800, color: C.blue }}>{f.count}</div>
            </Card>
          </Reveal>
          {i > 0 && (
            <Pop at={f.at} style={{ position: "absolute", left: 60 + i * 330, width: 60, top: 505, textAlign: "center", fontSize: 60, fontWeight: 800, color: C.yellow }}>
              ×
            </Pop>
          )}
        </React.Fragment>
      ))}

      <Pop at={tAccount} style={{ position: "absolute", left: 1380, width: 50, top: 505, textAlign: "center", fontSize: 60, fontWeight: 800, color: C.yellow }}>
        =
      </Pop>
      {Array.from({ length: 36 }, (_, i) => {
        const a = (i / 36) * Math.PI * 2;
        const r = (0.82 + (i % 3) * 0.11) * boom;
        const size = 12 + (i % 4) * 4;
        return (
          <div
            key={i}
            style={{ position: "absolute", left: 1615 + Math.cos(a) * 175 * r - size / 2, top: 545 + Math.sin(a) * 150 * r - size / 2, width: size, height: size, borderRadius: size, background: i % 2 ? C.red : C.yellow, opacity: boom }}
          />
        );
      })}
      <Reveal at={tAccount} from="scale" style={{ position: "absolute", left: 1440, top: 450 }}>
        <div style={{ width: 350, height: 190, boxSizing: "border-box", borderRadius: 28, background: boom > 0 ? C.red : C.blue, color: C.white, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", scale: String(1 + 0.1 * Math.sin(boom * Math.PI)) }}>
          <div style={{ fontSize: 50, fontWeight: 800 }}>{total.toLocaleString("en-US")}</div>
          <div style={{ fontSize: 36, fontWeight: 600 }}>combinations</div>
        </div>
      </Reveal>

      <Reveal at={tChoose} from="left" style={{ position: "absolute", left: 120, top: 718 }}>
        <Pill size={36}>So, choose wisely</Pill>
      </Reveal>
      <div style={{ position: "absolute", left: 120, right: 120, top: 795, display: "flex", gap: 45 }}>
        {strategies.map((s) => (
          <Reveal key={s.title} at={s.at} style={{ flex: 1 }}>
            <Card style={{ height: 190, padding: "0 40px", boxSizing: "border-box", display: "flex", alignItems: "center", gap: 34 }}>
              {s.art}
              <div style={{ fontSize: 40, fontWeight: 800, color: C.blue }}>{s.title}</div>
            </Card>
          </Reveal>
        ))}
      </div>
    </Stage>
  );
};
