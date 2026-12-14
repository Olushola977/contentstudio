import React from "react";
import { useCurrentFrame } from "remotion";
import { Arrow, Card, Heading, PersonIcon, Pill, Pop, Reveal, ScreenIcon, Stage, Tick, window01 } from "../../kit";
import { C } from "../../theme";
import { LABEL, scene } from "../plan";

const TESTS = ["Log in", "Top up", "Pay bill"];

export const Scene01: React.FC = () => {
  const frame = useCurrentFrame();
  const { cue } = scene("scene-01");
  const tStart = cue("Picture this");
  const tRun = cue("runs its tests");
  const tPass = cue("every single one passes");
  const tGreat = cue("You feel great");
  const tRelease = cue("you release");
  const tMessages = cue("Then the messages");
  const tFirst = cue("customer can't pay");
  const tSecond = cue("Another one");
  const tHow = cue("How can a product");
  const tSeven = cue("Seven testing principles");

  const shake =
    Math.sin(frame * 1.8) * 8 * (window01(frame, tMessages, tMessages + 30, 8) + window01(frame, tSecond, tSecond + 26, 8));

  const messages = [
    { at: tFirst, text: "I can't pay my bill!", top: 350, color: C.blue },
    { at: tSecond, text: "Me neither!", top: 540, color: C.blueMid },
  ];

  return (
    <Stage label={LABEL}>
      <Heading>All tests passed. Users complain.</Heading>

      <Reveal at={tStart} style={{ position: "absolute", left: 120, top: 290 }}>
        <Card accent={C.blue} style={{ width: 620, height: 520, boxSizing: "border-box" }}>
          <div style={{ fontSize: 44, fontWeight: 800, color: C.blue, marginBottom: 24 }}>Test run</div>
          {TESTS.map((t, i) => (
            <Reveal key={t} at={tRun + i * 8} from="left">
              <div style={{ display: "flex", alignItems: "center", gap: 24, height: 84, fontSize: 40, fontWeight: 600 }}>
                <div style={{ width: 56, height: 56, borderRadius: 28, background: C.greyLight }}>
                  <Tick at={tPass + i * 9} size={56} color={C.green} tickColor={C.white} />
                </div>
                {t}
              </div>
            </Reveal>
          ))}
          <Pop at={tGreat} style={{ display: "flex", justifyContent: "center", marginTop: 26 }}>
            <Pill bg={C.greenSoft} color={C.green} size={44}>All passed ✓</Pill>
          </Pop>
        </Card>
      </Reveal>

      {[
        { x: 640, y: 290, c: C.yellow },
        { x: 710, y: 350, c: C.green },
        { x: 570, y: 330, c: C.blueMid },
        { x: 720, y: 270, c: C.yellow },
      ].map((d, i) => (
        <Pop key={i} at={tGreat + i * 4} rotate={45} style={{ position: "absolute", left: d.x, top: d.y }}>
          <div style={{ width: 24, height: 24, borderRadius: 6, background: d.c }} />
        </Pop>
      ))}

      <Pop at={tRelease} style={{ position: "absolute", left: 760, top: 440, width: 230, textAlign: "center" }}>
        <Pill size={36}>Released</Pill>
      </Pop>
      <div style={{ position: "absolute", left: 780, top: 520 }}>
        <Arrow at={tRelease} width={200} />
      </div>

      <Reveal at={tRelease + 8} from="right" style={{ position: "absolute", left: 880, top: 300 }}>
        <div style={{ position: "relative", width: 500, height: 500, translate: `${shake}px 0px` }}>
          <ScreenIcon size={500} broken={false} />
          <div style={{ position: "absolute", left: 0, top: 0, opacity: frame >= tFirst ? 1 : 0 }}>
            <ScreenIcon size={500} broken />
          </div>
          <Pop at={tMessages} style={{ position: "absolute", left: 330, top: 10 }}>
            <div
              style={{
                width: 80,
                height: 80,
                borderRadius: 40,
                background: C.red,
                color: C.white,
                fontSize: 48,
                fontWeight: 800,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              !
            </div>
          </Pop>
        </div>
      </Reveal>

      {messages.map((m) => (
        <Reveal key={m.text} at={m.at} from="right" style={{ position: "absolute", left: 1280, top: m.top }}>
          <Card style={{ width: 520, height: 150, boxSizing: "border-box", padding: "24px 24px", display: "flex", alignItems: "center", gap: 20 }}>
            <PersonIcon size={90} color={m.color} />
            <div style={{ fontSize: 36, fontWeight: 700, whiteSpace: "nowrap" }}>{m.text}</div>
          </Card>
        </Reveal>
      ))}

      <Reveal at={tHow} style={{ position: "absolute", left: 120, top: 880 }}>
        <div style={{ fontSize: 56, fontWeight: 800, color: C.ink }}>
          Tests pass, people <span style={{ background: C.yellow, padding: "0 12px", borderRadius: 10 }}>fail</span>?
        </div>
      </Reveal>

      <Reveal at={tSeven} style={{ position: "absolute", left: 1080, top: 836 }}>
        <div style={{ fontSize: 36, fontWeight: 700, color: C.blue, marginBottom: 14 }}>7 testing principles</div>
        <div style={{ display: "flex", gap: 16 }}>
          {Array.from({ length: 7 }, (_, i) => (
            <Pop key={i} at={tSeven + i * 5}>
              <div
                style={{
                  width: 72,
                  height: 72,
                  borderRadius: 36,
                  background: C.blue,
                  color: C.white,
                  fontSize: 36,
                  fontWeight: 800,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                {i + 1}
              </div>
            </Pop>
          ))}
        </div>
      </Reveal>
    </Stage>
  );
};
