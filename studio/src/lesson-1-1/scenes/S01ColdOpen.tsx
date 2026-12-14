import React from "react";
import { useCurrentFrame } from "remotion";
import { Arrow, Pill, Pop, Reveal, Stage, prog } from "../../kit";
import { C } from "../../theme";
import { LABEL, scene } from "../plan";

export const S01ColdOpen: React.FC = () => {
  const frame = useCurrentFrame();
  const { cue } = scene("scene-01");

  const tCard = cue("You pay by card");
  const tFail = cue("The POS terminal says");
  const tBuzz = cue("Then your phone buzzes");
  const tGone = cue("Your money is gone");
  const tFailure = cue("is a failure");
  const tDefect = cue("behind it is a defect");
  const tMistake = cue("a human mistake");
  const tTesting = cue("Finding those problems");

  const cardIn = prog(frame, tCard, 24);
  const failed = frame >= tFail;
  const buzzing = frame >= tBuzz && frame < tBuzz + 24;
  const shake = buzzing ? Math.sin(frame * 2.2) * 8 : 0;
  const notif = prog(frame, tBuzz, 18);
  const dim = 1 - 0.85 * prog(frame, tFailure - 10, 20);

  return (
    <Stage label={LABEL}>
      {/* POS terminal */}
      <div style={{ position: "absolute", left: 260, top: 250, opacity: dim }}>
        {/* card sliding in */}
        <div
          style={{
            position: "absolute",
            left: 90,
            top: -150 + cardIn * 110,
            width: 200,
            height: 128,
            borderRadius: 16,
            background: `linear-gradient(135deg, ${C.yellow}, #FFD966)`,
            boxShadow: "0 8px 20px rgba(0,0,0,0.15)",
            opacity: frame >= tCard ? 1 : 0,
          }}
        >
          <div style={{ margin: "28px 0 0 22px", width: 44, height: 32, borderRadius: 6, background: "#D9A400" }} />
        </div>
        <div
          style={{
            position: "relative",
            width: 380,
            height: 520,
            borderRadius: 40,
            background: C.blueDark,
            boxShadow: "0 24px 60px rgba(8,11,110,0.35)",
            padding: 30,
            boxSizing: "border-box",
          }}
        >
          <div style={{ height: 14, width: 230, margin: "0 auto 22px", background: "#000", borderRadius: 8 }} />
          <div
            style={{
              height: 170,
              borderRadius: 16,
              background: failed ? C.redSoft : "#DDE6FF",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              textAlign: "center",
              fontSize: failed ? 34 : 30,
              fontWeight: 800,
              color: failed ? C.red : C.blue,
              lineHeight: 1.15,
            }}
          >
            {failed ? "TRANSACTION\nFAILED".split("\n").map((l) => <div key={l}>{l}</div>) : frame >= tCard + 20 ? `Processing${".".repeat(1 + (Math.floor(frame / 10) % 3))}` : "Insert card"}
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 14, marginTop: 26 }}>
            {Array.from({ length: 9 }).map((_, i) => (
              <div key={i} style={{ height: 52, borderRadius: 12, background: i === 8 ? C.yellow : "rgba(255,255,255,0.18)" }} />
            ))}
          </div>
        </div>
        <div style={{ textAlign: "center", fontSize: 30, fontWeight: 600, color: C.grey, marginTop: 18 }}>POS terminal</div>
      </div>

      {/* Question mark between devices */}
      <Pop at={tGone} style={{ position: "absolute", left: 830, top: 380, opacity: dim }}>
        <div
          style={{
            width: 180,
            height: 180,
            borderRadius: 90,
            background: C.red,
            color: "white",
            fontSize: 130,
            fontWeight: 800,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          ?
        </div>
      </Pop>

      {/* Phone */}
      <div style={{ position: "absolute", left: 1180, top: 230, translate: `${shake}px 0px`, opacity: dim }}>
        <div
          style={{
            width: 330,
            height: 600,
            borderRadius: 50,
            background: C.ink,
            padding: 16,
            boxSizing: "border-box",
            boxShadow: "0 24px 60px rgba(20,22,51,0.35)",
          }}
        >
          <div style={{ width: "100%", height: "100%", borderRadius: 36, background: "#F4F6FF", overflow: "hidden", position: "relative" }}>
            <div style={{ textAlign: "center", fontSize: 64, fontWeight: 700, color: C.blue, marginTop: 70 }}>12:41</div>
            <div
              style={{
                position: "absolute",
                left: 14,
                right: 14,
                top: 190,
                opacity: notif,
                translate: `0px ${(1 - notif) * -60}px`,
                background: "white",
                borderRadius: 22,
                padding: 20,
                boxShadow: "0 8px 24px rgba(0,0,0,0.12)",
              }}
            >
              <div style={{ fontSize: 20, fontWeight: 600, color: C.grey }}>BANK ALERT · now</div>
              <div style={{ fontSize: 34, fontWeight: 800, color: C.red, marginTop: 6 }}>Debit: ₦25,000</div>
              <div style={{ fontSize: 20, color: C.grey, marginTop: 4 }}>Card payment · POS</div>
            </div>
          </div>
        </div>
      </div>
      {/* Buzz lines */}
      {buzzing && (
        <>
          <div style={{ position: "absolute", left: 1140, top: 420, width: 8, height: 90, borderRadius: 4, background: C.yellow }} />
          <div style={{ position: "absolute", left: 1540, top: 420, width: 8, height: 90, borderRadius: 4, background: C.yellow }} />
        </>
      )}

      {/* Chain: mistake -> defect -> failure (revealed right to left) */}
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: 560,
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          gap: 26,
        }}
      >
        <Reveal at={tMistake} from="scale">
          <Pill bg={C.blue} color="white" size={44}>Human mistake</Pill>
        </Reveal>
        <Reveal at={tMistake + 6} from="none">
          <Arrow at={tMistake + 6} />
        </Reveal>
        <Reveal at={tDefect} from="scale">
          <Pill bg={C.yellow} size={44}>Defect</Pill>
        </Reveal>
        <Reveal at={tDefect + 6} from="none">
          <Arrow at={tDefect + 6} />
        </Reveal>
        <Reveal at={tFailure} from="scale">
          <Pill bg={C.red} color="white" size={44}>Failure</Pill>
        </Reveal>
      </div>

      <Reveal at={tTesting} style={{ position: "absolute", left: 0, right: 0, top: 820, textAlign: "center" }}>
        <div style={{ fontSize: 56, fontWeight: 800, color: C.blue }}>
          Finding them <span style={{ background: C.yellow, padding: "0 14px", borderRadius: 10 }}>before customers do</span>
        </div>
        <div style={{ fontSize: 40, fontWeight: 600, color: C.ink, marginTop: 12 }}>= software testing</div>
      </Reveal>
    </Stage>
  );
};
