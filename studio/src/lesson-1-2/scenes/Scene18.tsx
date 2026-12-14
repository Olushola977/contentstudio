import React from "react";
import { useCurrentFrame } from "remotion";
import { Card, Heading, Pill, Pop, Reveal, ScreenIcon, Stage, prog } from "../../kit";
import { C } from "../../theme";
import { LABEL, scene } from "../plan";

const TransferIcon: React.FC = () => (
  <svg width={140} height={140} viewBox="0 0 100 100">
    <path d="M14 34 H78 M64 18 L82 34 L64 50" fill="none" stroke={C.blue} strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M86 70 H22 M36 54 L18 70 L36 86" fill="none" stroke={C.yellow} strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const WalletIcon: React.FC = () => (
  <svg width={140} height={140} viewBox="0 0 100 100">
    <rect x="18" y="12" width="56" height="30" rx="6" fill={C.yellow} />
    <rect x="8" y="26" width="84" height="62" rx="12" fill={C.blue} />
    <rect x="58" y="44" width="38" height="26" rx="9" fill={C.blueSoft} stroke={C.blue} strokeWidth="4" />
    <circle cx="70" cy="57" r="5" fill={C.yellow} />
  </svg>
);

const BillIcon: React.FC = () => (
  <svg width={140} height={140} viewBox="0 0 100 100">
    <path d="M20 8 H74 V92 L65 85 L56 92 L47 85 L38 92 L29 85 L20 92 Z" fill={C.white} stroke={C.blue} strokeWidth="5" strokeLinejoin="round" />
    <path d="M32 26 H62 M32 40 H62 M32 54 H48" stroke={C.blue} strokeWidth="5" strokeLinecap="round" />
    <circle cx="72" cy="66" r="18" fill={C.yellow} />
    <path d="M64 66 L70 72 L81 60" fill="none" stroke={C.blue} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const Scene18: React.FC = () => {
  const frame = useCurrentFrame();
  const { cue } = scene("scene-18");
  const tHome = cue("Now for your homework");
  const tSeven = cue("the seven principles");
  const tWrite = cue("write one sentence");
  const tFintech = cue("a fintech product");
  const tSimple = cue("simple and specific");
  const tNext = cue("Next up is Lesson");
  const tBye = cue("See you there");
  const examples = [
    { at: cue("like a transfer"), label: "Transfer", icon: <TransferIcon /> },
    { at: cue("a wallet"), label: "Wallet", icon: <WalletIcon /> },
    { at: cue("a bill payment"), label: "Bill payment", icon: <BillIcon /> },
  ];
  const write = prog(frame, tWrite, 60);

  return (
    <Stage label={LABEL}>
      <Heading>Your Turn</Heading>

      <Reveal at={tHome} from="left" style={{ position: "absolute", left: 120, top: 290, width: 820 }}>
        <Card accent={C.blue} style={{ height: 550, boxSizing: "border-box", padding: "30px 36px" }}>
          <div style={{ fontSize: 44, fontWeight: 800, color: C.blue, height: 56, marginBottom: 16 }}>One sentence each</div>
          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            {Array.from({ length: 7 }, (_, i) => (
              <Reveal key={i} at={tSeven + i * 6} from="left">
                <div style={{ display: "flex", alignItems: "center", gap: 22, height: 52 }}>
                  <div style={{ width: 52, height: 52, borderRadius: 26, background: C.yellow, color: C.blueDark, fontSize: 36, fontWeight: 800, display: "flex", alignItems: "center", justifyContent: "center" }}>
                    {i + 1}
                  </div>
                  <svg width={660} height={52} viewBox="0 0 660 52" style={{ overflow: "visible" }}>
                    <line x1="0" y1="42" x2="660" y2="42" stroke={C.blueMid} strokeWidth="4" strokeDasharray="12 12" opacity={0.45} />
                    {i === 0 && (
                      <>
                        <path
                          d={`M6 30 ${"q10 -18 20 0 t20 0 ".repeat(14)}`}
                          fill="none"
                          stroke={C.blue}
                          strokeWidth="5"
                          strokeLinecap="round"
                          pathLength={1}
                          strokeDasharray={1}
                          strokeDashoffset={1 - write}
                          opacity={write > 0 ? 1 : 0}
                        />
                        <g transform={`translate(${6 + 560 * write} 30) rotate(35)`} opacity={prog(frame, tWrite - 8, 8)}>
                          <path d="M0 0 L-9 -18 H9 Z" fill={C.ink} />
                          <rect x="-9" y="-62" width="18" height="44" fill={C.yellow} />
                          <rect x="-9" y="-74" width="18" height="12" rx="4" fill={C.red} />
                        </g>
                      </>
                    )}
                  </svg>
                </div>
              </Reveal>
            ))}
          </div>
        </Card>
      </Reveal>

      <Reveal at={tFintech} from="right" style={{ position: "absolute", left: 1000, top: 300, width: 800 }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 20, fontSize: 46, fontWeight: 800, color: C.blue }}>
          <ScreenIcon size={100} broken={false} />
          Fintech situations
        </div>
      </Reveal>

      <div style={{ position: "absolute", left: 1000, top: 430, width: 800, display: "flex", gap: 31 }}>
        {examples.map((e) => (
          <Pop key={e.label} at={e.at}>
            <Card accent={C.yellow} style={{ width: 246, height: 280, boxSizing: "border-box", padding: "34px 10px", display: "flex", flexDirection: "column", alignItems: "center", gap: 28 }}>
              {e.icon}
              <div style={{ fontSize: 36, fontWeight: 700, whiteSpace: "nowrap" }}>{e.label}</div>
            </Card>
          </Pop>
        ))}
      </div>

      <Reveal at={tSimple} from="scale" style={{ position: "absolute", left: 1000, top: 750, width: 800, textAlign: "center" }}>
        <Pill size={40}>Simple + specific</Pill>
      </Reveal>

      <Reveal at={tNext} style={{ position: "absolute", left: 120, top: 870, width: 1680 }}>
        <div style={{ height: 120, boxSizing: "border-box", background: C.blue, borderRadius: 28, padding: "0 40px", display: "flex", alignItems: "center", gap: 30 }}>
          <Pill size={36}>Next</Pill>
          <div style={{ flex: 1, color: C.white, fontSize: 42, fontWeight: 700, whiteSpace: "nowrap" }}>
            Lesson 1.3: SDLC, STLC and Development Models
          </div>
          <Pop at={tBye} rotate={-3}>
            <Pill bg={C.white} color={C.blue} size={36}>See you there!</Pill>
          </Pop>
        </div>
      </Reveal>
    </Stage>
  );
};
