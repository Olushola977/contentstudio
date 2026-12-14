import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { Arrow, Card, Cross, Heading, Pill, Pop, Reveal, Stage, Tick, prog, usePop } from "../../kit";
import { C } from "../../theme";
import { LABEL, scene } from "../plan";

const LEFTS = [120, 697, 1274];
const CARD_W = 526;
const CARD_TOP = 370;
const CARD_H = 500;

const grow = (s: number, x: number, y: number) => `translate(${x} ${y}) scale(${Math.max(0, s)}) translate(${-x} ${-y})`;

const Row: React.FC<{ at: number; text: string }> = ({ at, text }) => (
  <Reveal at={at} from="left">
    <div style={{ display: "flex", alignItems: "center", gap: 18, fontSize: 36, fontWeight: 600, marginTop: 16 }}>
      <Tick at={at + 4} size={52} />
      {text}
    </div>
  </Reveal>
);

const ContextCard: React.FC<{ i: number; at: number; accent: string; title: string; art: React.ReactNode; children: React.ReactNode }> = ({
  i,
  at,
  accent,
  title,
  art,
  children,
}) => (
  <Reveal at={at} style={{ position: "absolute", left: LEFTS[i], top: CARD_TOP, width: CARD_W }}>
    <Card accent={accent} style={{ height: CARD_H, boxSizing: "border-box", padding: "24px 34px" }}>
      <svg width={440} height={220} viewBox="0 0 440 220" style={{ display: "block", margin: "0 auto" }}>
        {art}
      </svg>
      <div style={{ fontSize: 42, fontWeight: 800, color: C.blue, marginTop: 14 }}>{title}</div>
      {children}
    </Card>
  </Reveal>
);

export const Scene08: React.FC = () => {
  const frame = useCurrentFrame();
  const { cue } = scene("scene-08");
  const tSix = cue("Principle six");
  const tRecipe = cue("no single recipe");
  const tPay = cue("With a payment system");
  const tMoney = cue("money moving correctly");
  const tSecure = cue("and securely");
  const tGame = cue("With a game");
  const tPerf = cue("focus on performance");
  const tFeel = cue("how it feels");
  const tMed = cue("With a medical device");
  const tSafety = cue("safety comes first");
  const tEvidence = cue("need careful evidence");
  const tRisks = cue("Different risks call");
  const tTesting = cue("different testing");

  const coin = prog(frame, tMoney, 36);
  const needle = interpolate(prog(frame, tPerf, 36), [0, 1], [-80, 55]);
  const ecg = prog(frame, tMed + 8, 60);
  const lock = usePop(tSecure);
  const heart = usePop(tFeel);
  const heart2 = usePop(tFeel + 8);
  const shield = usePop(tSafety);
  const clip = usePop(tEvidence);
  const wiggle = frame > tFeel ? Math.sin((frame - tFeel) / 4) * 6 * Math.max(0, 1 - (frame - tFeel) / 60) : 0;
  const heartPath = (x: number, y: number) => `M${x} ${y + 18} C${x - 34} ${y - 4} ${x - 16} ${y - 28} ${x} ${y - 10} C${x + 16} ${y - 28} ${x + 34} ${y - 4} ${x} ${y + 18} Z`;

  return (
    <Stage label={LABEL}>
      <Heading>Testing Depends on Context</Heading>

      <div style={{ position: "absolute", left: 120, top: 282, display: "flex", alignItems: "center", gap: 28 }}>
        <Pop at={tSix}>
          <Pill size={34}>Principle 6</Pill>
        </Pop>
        <Reveal at={tRecipe} from="left">
          <div style={{ display: "flex", alignItems: "center", gap: 16, fontSize: 38, fontWeight: 700 }}>
            <Cross at={tRecipe + 6} size={50} />
            No single recipe
          </div>
        </Reveal>
      </div>

      {LEFTS.map((left, i) => (
        <Reveal
          key={left}
          at={tRecipe + 10 + i * 10}
          from="scale"
          style={{ position: "absolute", left, top: CARD_TOP, width: CARD_W, height: CARD_H }}
        >
          <div
            style={{
              width: "100%",
              height: "100%",
              boxSizing: "border-box",
              border: `6px dashed ${C.blueMid}`,
              borderRadius: 28,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 160,
              fontWeight: 800,
              color: C.blueMid,
            }}
          >
            ?
          </div>
        </Reveal>
      ))}

      <ContextCard
        i={0}
        at={tPay}
        accent={C.blue}
        title="Payment system"
        art={
          <>
            <rect x={10} y={80} width={170} height={110} rx={16} fill={C.blue} />
            <rect x={10} y={102} width={170} height={20} fill={C.blueDark} />
            <rect x={30} y={140} width={38} height={28} rx={6} fill={C.yellow} />
            <path d="M300 100 L365 60 L430 100 Z" fill={C.blue} />
            {[314, 354, 394].map((x) => (
              <rect key={x} x={x} y={108} width={22} height={66} fill={C.blueMid} />
            ))}
            <rect x={300} y={178} width={130} height={14} rx={4} fill={C.blue} />
            <line x1={192} y1={140} x2={288} y2={140} stroke={C.grey} strokeWidth={5} strokeDasharray="10 10" />
            <g transform={`translate(${204 + 72 * coin} 140)`}>
              <circle r={26} fill={C.yellow} stroke={C.blueDark} strokeWidth={4} />
              <text textAnchor="middle" y={11} fontSize={32} fontWeight={800} fill={C.blueDark}>
                $
              </text>
            </g>
            <g transform={grow(lock, 240, 55)}>
              <path d="M222 50 V35 C222 11 258 11 258 35 V50" fill="none" stroke={C.green} strokeWidth={10} />
              <rect x={208} y={46} width={64} height={50} rx={10} fill={C.green} />
              <circle cx={240} cy={67} r={7} fill="white" />
              <rect x={237} y={68} width={6} height={16} fill="white" />
            </g>
          </>
        }
      >
        <Row at={tMoney} text="Money is correct" />
        <Row at={tSecure} text="Secure" />
      </ContextCard>

      <ContextCard
        i={1}
        at={tGame}
        accent={C.yellow}
        title="Game"
        art={
          <>
            <g transform={`rotate(${wiggle} 130 140)`}>
              <rect x={20} y={85} width={220} height={110} rx={55} fill={C.blue} />
              <path d="M62 140 H110 M86 116 V164" stroke="white" strokeWidth={15} strokeLinecap="round" />
              <circle cx={172} cy={152} r={14} fill={C.yellow} />
              <circle cx={202} cy={127} r={14} fill={C.yellow} />
            </g>
            <g opacity={prog(frame, tPerf, 12)}>
              <path d="M280 170 A70 70 0 0 1 420 170" fill="none" stroke={C.blueSoft} strokeWidth={20} />
              <path d="M399 120 A70 70 0 0 1 420 170" fill="none" stroke={C.green} strokeWidth={20} />
              <line x1={350} y1={170} x2={350} y2={112} stroke={C.ink} strokeWidth={8} strokeLinecap="round" transform={`rotate(${needle} 350 170)`} />
              <circle cx={350} cy={170} r={12} fill={C.ink} />
            </g>
            <path d={heartPath(105, 45)} fill={C.red} transform={grow(heart, 105, 45)} />
            <path d={heartPath(175, 35)} fill={C.yellow} transform={grow(heart2, 175, 35)} />
          </>
        }
      >
        <Row at={tPerf} text="Performance" />
        <Row at={tFeel} text="Feel of play" />
      </ContextCard>

      <ContextCard
        i={2}
        at={tMed}
        accent={C.red}
        title="Medical device"
        art={
          <>
            <rect x={10} y={30} width={280} height={160} rx={20} fill={C.blueDark} />
            <rect x={28} y={48} width={244} height={124} rx={10} fill={C.white} />
            <path
              d="M36 116 H90 L106 90 L128 148 L150 66 L170 130 L184 116 H264"
              fill="none"
              stroke={C.red}
              strokeWidth={7}
              strokeLinejoin="round"
              strokeLinecap="round"
              pathLength={1}
              strokeDasharray={1}
              strokeDashoffset={1 - ecg}
            />
            <rect x={120} y={190} width={60} height={20} fill={C.blue} />
            <g transform={grow(shield, 370, 60)}>
              <path d="M370 8 L418 24 V62 C418 90 394 106 370 114 C346 106 322 90 322 62 V24 Z" fill={C.green} />
              <path d="M370 38 V82 M348 60 H392" stroke="white" strokeWidth={13} strokeLinecap="round" />
            </g>
            <g transform={grow(clip, 370, 170)}>
              <rect x={332} y={128} width={76} height={90} rx={10} fill={C.white} stroke={C.blue} strokeWidth={5} />
              <rect x={352} y={120} width={36} height={18} rx={5} fill={C.yellow} />
              {[156, 176, 196].map((y) => (
                <path key={y} d={`M344 ${y} l5 5 l9 -10 M366 ${y} H396`} fill="none" stroke={C.blue} strokeWidth={4.5} strokeLinecap="round" />
              ))}
            </g>
          </>
        }
      >
        <Row at={tSafety} text="Safety first" />
        <Row at={tEvidence} text="Careful evidence" />
      </ContextCard>

      <div style={{ position: "absolute", left: 120, right: 120, top: 902, display: "flex", justifyContent: "center", alignItems: "center", gap: 36 }}>
        <Reveal at={tRisks}>
          <Pill size={42}>Different risks</Pill>
        </Reveal>
        <Arrow at={tRisks + 15} width={150} />
        <Reveal at={tTesting} from="scale">
          <Pill bg={C.blue} color="white" size={42}>Different testing</Pill>
        </Reveal>
      </div>
    </Stage>
  );
};
