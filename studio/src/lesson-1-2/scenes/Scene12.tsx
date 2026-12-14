import React from "react";
import { useCurrentFrame } from "remotion";
import { Card, Heading, PersonIcon, Pill, Reveal, Stage, Stamp, prog } from "../../kit";
import { C } from "../../theme";
import { LABEL, scene } from "../plan";

const cardStyle: React.CSSProperties = { height: 410, boxSizing: "border-box", position: "relative", textAlign: "center" };
const titleStyle: React.CSSProperties = { fontSize: 44, fontWeight: 800, color: C.blue, lineHeight: 1.2 };

export const Scene12: React.FC = () => {
  const frame = useCurrentFrame();
  const { cue } = scene("scene-12");
  const tStory = cue("real and serious story");
  const tFrom = cue("From 1999");
  const tHorizon = cue("Horizon accounting software");
  const tShort = cue("Horizon reported cash shortfalls");
  const tFalse = cue("did not exist");
  const tInsist = cue("the Post Office insisted");
  const tRobust = cue("system was robust");
  const tYears = cue("Between 1999 and 2015");
  const tCount = cue("more than 900");
  const tPeople = cue("people running those branches");
  const tPros = cue("were prosecuted");
  const tJail = cue("many were jailed");

  const count = Math.round(prog(frame, tCount, 30) * 900);
  const bar = prog(frame, tShort + 8, 20);
  const bars = prog(frame, tJail + 4, 18);

  return (
    <Stage label={LABEL}>
      <Heading>The Post Office Horizon Scandal</Heading>
      <div style={{ position: "absolute", left: 120, right: 120, top: 290, display: "flex", gap: 40 }}>
        <Reveal at={tStory} style={{ flex: 1 }}>
          <Card accent={C.blue} style={cardStyle}>
            <Reveal at={tHorizon}>
              <div style={titleStyle}>Horizon</div>
              <div style={{ fontSize: 36, fontWeight: 600, color: C.grey }}>Fujitsu software</div>
              <svg width={240} height={170} viewBox="0 0 240 170" style={{ marginTop: 8 }}>
                <rect x="20" y="4" width="200" height="126" rx="14" fill={C.blueSoft} stroke={C.blue} strokeWidth="8" />
                {[34, 60, 86].map((y, i) => (
                  <rect key={y} x="44" y={y} width={(i === 1 ? 110 : 150) * prog(frame, tHorizon + 10 + i * 8, 14)} height="12" rx="6" fill={C.blue} />
                ))}
                <path d="M100 130 L92 158 H148 L140 130 Z" fill={C.blue} />
                <rect x="70" y="154" width="100" height="12" rx="6" fill={C.blue} />
              </svg>
            </Reveal>
            <Reveal at={tFrom} from="scale" style={{ position: "absolute", left: 0, right: 0, bottom: 22 }}>
              <Pill size={36}>From 1999</Pill>
            </Reveal>
          </Card>
        </Reveal>

        <Reveal at={tShort} style={{ flex: 1 }}>
          <Card accent={C.red} style={cardStyle}>
            <div style={titleStyle}>Cash shortfalls</div>
            <svg width={440} height={270} viewBox="0 0 440 270" style={{ marginTop: 10 }}>
              <rect x="80" y={220 - 180 * bar} width="110" height={180 * bar} rx="10" fill={C.blue} />
              <rect x="250" y={220 - 100 * bar} width="110" height={100 * bar} rx="10" fill={C.blueMid} />
              <rect x="254" y="44" width="102" height="70" rx="10" fill={C.redSoft} stroke={C.red} strokeWidth="5" strokeDasharray="14 10" opacity={bar} />
              <line x1="50" y1="222" x2="390" y2="222" stroke={C.grey} strokeWidth="4" />
              <text x="135" y="264" textAnchor="middle" fontSize="36" fontWeight="600" fill={C.ink}>Horizon</text>
              <text x="305" y="264" textAnchor="middle" fontSize="36" fontWeight="600" fill={C.ink}>Cash</text>
            </svg>
            <div style={{ position: "absolute", left: 0, right: 0, top: 190 }}>
              <Stamp at={tFalse} text="NOT REAL" size={60} />
            </div>
          </Card>
        </Reveal>

        <Reveal at={tInsist} style={{ flex: 1 }}>
          <Card accent={C.yellow} style={cardStyle}>
            <div style={titleStyle}>Post Office</div>
            <Reveal at={tRobust} from="scale" style={{ marginTop: 20 }}>
              <div style={{ position: "relative", background: C.yellowSoft, borderRadius: 24, padding: "18px 10px", fontSize: 38, fontWeight: 700 }}>
                “The system is robust.”
                <div style={{ position: "absolute", left: "50%", marginLeft: -18, bottom: -22, borderLeft: "18px solid transparent", borderRight: "18px solid transparent", borderTop: `24px solid ${C.yellowSoft}` }} />
              </div>
            </Reveal>
            <svg width={220} height={160} viewBox="0 0 220 160" style={{ position: "absolute", left: "50%", marginLeft: -110, bottom: 20 }}>
              <path d="M10 56 L110 6 L210 56 Z" fill={C.blue} />
              {[30, 76, 122, 168].map((x) => (
                <rect key={x} x={x} y="66" width="22" height="70" fill={C.blueMid} />
              ))}
              <rect x="12" y="140" width="196" height="16" rx="6" fill={C.blue} />
            </svg>
          </Card>
        </Reveal>
      </div>

      <Reveal at={tYears} style={{ position: "absolute", left: 120, right: 120, top: 740 }}>
        <Card style={{ height: 250, boxSizing: "border-box", padding: "20px 40px", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ width: 560 }}>
            <Pill bg={C.blueSoft} size={36}>1999–2015</Pill>
            <Reveal at={tCount}>
              <div style={{ fontSize: 100, fontWeight: 800, color: C.red, lineHeight: 1.1 }}>{count}+</div>
            </Reveal>
            <Reveal at={tPros}>
              <div style={{ fontSize: 36, fontWeight: 700 }}>sub-postmasters prosecuted</div>
            </Reveal>
          </div>
          <div style={{ width: 640, display: "flex", flexWrap: "wrap" }}>
            {Array.from({ length: 16 }, (_, i) => (
              <Reveal key={i} at={tPeople + i * 2} from="scale">
                <PersonIcon size={80} color={i % 2 ? C.blueMid : C.blue} />
              </Reveal>
            ))}
          </div>
          <Reveal at={tJail} style={{ width: 260, display: "flex", flexDirection: "column", alignItems: "center" }}>
            <svg width={150} height={140} viewBox="0 0 150 140">
              <rect x="5" y="5" width="140" height="130" rx="12" fill={C.greyLight} />
              <circle cx="75" cy="52" r="24" fill={C.blue} />
              <path d="M32 135 C32 98 52 84 75 84 C98 84 118 98 118 135 Z" fill={C.blue} />
              {[30, 60, 90, 120].map((x) => (
                <line key={x} x1={x} y1="8" x2={x} y2={8 + 124 * bars} stroke={C.ink} strokeWidth="8" strokeLinecap="round" />
              ))}
              <rect x="5" y="5" width="140" height="130" rx="12" fill="none" stroke={C.ink} strokeWidth="8" />
            </svg>
            <div style={{ fontSize: 36, fontWeight: 800, color: C.red, marginTop: 6 }}>Many jailed</div>
          </Reveal>
        </Card>
      </Reveal>
    </Stage>
  );
};
