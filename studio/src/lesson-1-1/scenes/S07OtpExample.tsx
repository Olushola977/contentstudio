import React from "react";
import { useCurrentFrame } from "remotion";
import { Arrow, Card, Heading, Pill, Pop, Reveal, Stage, Stamp, Tick, Typewriter, prog } from "../../kit";
import { C, MONO } from "../../theme";
import { LABEL, scene } from "../plan";

const CODE = "if (amount > 5000000) {";

export const S07OtpExample: React.FC = () => {
  const frame = useCurrentFrame();
  const { cue } = scene("scene-07");
  const tReq = cue("The requirement says");
  const tDev = cue("The developer writes");
  const tZero = cue("types an extra zero");
  const tError = cue("That slip is the error");
  const tDefect = cue("and the wrong number");
  const tCustomer = cue("Now a customer sends");
  const tNoOtp = cue("No OTP is requested");
  const tGoes = cue("The money just goes");
  const tFailure = cue("That is the failure");
  const tNext = cue("Here's what happens next");
  const steps = [
    { at: cue("The tester reports"), who: "Tester", t: "Reports the failure" },
    { at: cue("The developer debugs"), who: "Developer", t: "Debugs: finds the cause, fixes it, checks the fix" },
    { at: cue("confirmation test"), who: "Tester", t: "Confirmation test: send ₦600,000 again → OTP appears" },
    { at: cue("regression tests"), who: "Tester", t: "Regression test: the whole transfer flow still works" },
  ];
  const tDebugNote = cue("Notice that debugging");

  const glow = prog(frame, tZero, 10);
  const phoneOut = 1 - prog(frame, tNext, 14);

  return (
    <Stage label={LABEL}>
      <Heading>Worked example: the OTP bug</Heading>

      {/* Left column: requirement + code */}
      <div style={{ position: "absolute", left: 120, top: 290, width: 720 }}>
        <Reveal at={tReq}>
          <Card accent={C.blue} style={{ padding: "26px 34px" }}>
            <div style={{ fontSize: 24, fontWeight: 700, letterSpacing: 3, color: C.grey }}>REQUIREMENT</div>
            <div style={{ fontSize: 38, fontWeight: 600, lineHeight: 1.3, marginTop: 8 }}>
              A transfer above <span style={{ background: C.yellow, padding: "0 8px", borderRadius: 8, fontWeight: 800 }}>₦500,000</span> needs a
              one-time password (OTP).
            </div>
          </Card>
        </Reveal>
        <Reveal at={tDev} style={{ marginTop: 34 }}>
          <div style={{ background: C.ink, borderRadius: 24, padding: "26px 32px", fontFamily: MONO, fontSize: 38, color: "#E6E8FF", lineHeight: 1.55, whiteSpace: "pre" }}>
            <div style={{ color: "#7F86C9" }}>{"// OTP rule"}</div>
            <Typewriter
              text={CODE}
              at={tDev + 6}
              cps={18}
              mono
              render={(s) => (
                <>
                  {s.slice(0, 19)}
                  <span
                    style={{
                      color: frame >= tZero ? "white" : undefined,
                      background: `rgba(229,56,59,${glow})`,
                      borderRadius: 6,
                      boxShadow: glow > 0 ? `0 0 ${24 * glow}px ${C.red}` : undefined,
                    }}
                  >
                    {s.slice(19, 20)}
                  </span>
                  {s.slice(20)}
                </>
              )}
            />
            <div style={{ opacity: prog(frame, tDev + 50, 10) }}>{"  requireOTP();"}</div>
            <div style={{ opacity: prog(frame, tDev + 55, 10) }}>{"}"}</div>
          </div>
        </Reveal>
        <div style={{ display: "flex", gap: 20, marginTop: 26 }}>
          <Pop at={tError}>
            <Pill bg={C.blue} color="white" size={32}>Error: the slip</Pill>
          </Pop>
          <Pop at={tDefect}>
            <Pill bg={C.yellow} size={32}>Defect: the wrong number in code</Pill>
          </Pop>
        </div>
      </div>

      {/* Right column, phase C: phone transfer */}
      <div style={{ position: "absolute", left: 1150, top: 270, opacity: phoneOut }}>
        <Reveal at={tCustomer}>
          <div style={{ width: 380, height: 680, borderRadius: 54, background: C.ink, padding: 16, boxSizing: "border-box" }}>
            <div style={{ width: "100%", height: "100%", borderRadius: 40, background: "#F4F6FF", padding: 30, boxSizing: "border-box", position: "relative" }}>
              <div style={{ fontSize: 30, fontWeight: 700, color: C.blue }}>Send money</div>
              <div style={{ fontSize: 22, color: C.grey, marginTop: 30 }}>Amount</div>
              <div style={{ fontSize: 50, fontWeight: 800, color: C.ink }}>
                <Typewriter text="₦600,000" at={tCustomer + 10} cps={12} />
              </div>
              <div
                style={{
                  marginTop: 30,
                  background: frame > tNoOtp ? C.redSoft : "white",
                  borderRadius: 16,
                  padding: 18,
                  fontSize: 26,
                  fontWeight: 700,
                  color: frame > tNoOtp ? C.red : C.grey,
                }}
              >
                {frame > tNoOtp ? "No OTP requested!" : "Checking…"}
              </div>
              <div
                style={{
                  marginTop: 30,
                  borderRadius: 18,
                  padding: 20,
                  textAlign: "center",
                  fontSize: 30,
                  fontWeight: 800,
                  color: "white",
                  background: frame > tGoes ? C.green : C.blue,
                }}
              >
                {frame > tGoes ? "Transfer successful" : "Send"}
              </div>
              <div style={{ position: "absolute", left: 30, top: 470 }}>
                <Stamp at={tFailure} text="FAILURE" size={58} />
              </div>
            </div>
          </div>
        </Reveal>
      </div>

      {/* Right column, phase D: the fix cycle */}
      <div style={{ position: "absolute", left: 930, top: 290, width: 870, display: "flex", flexDirection: "column", gap: 18 }}>
        {steps.map((s, i) => (
          <Reveal key={i} at={Math.max(s.at, tNext + 10)} from="right">
            <div style={{ display: "flex", alignItems: "center", gap: 22 }}>
              <div
                style={{
                  width: 74,
                  height: 74,
                  borderRadius: 37,
                  background: C.blue,
                  color: "white",
                  fontSize: 36,
                  fontWeight: 800,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  flexShrink: 0,
                }}
              >
                {i + 1}
              </div>
              <Card style={{ padding: "18px 26px", flex: 1 }}>
                <div style={{ fontSize: 24, fontWeight: 700, letterSpacing: 2, color: s.who === "Developer" ? "#C99200" : C.blueMid }}>
                  {s.who.toUpperCase()}
                </div>
                <div style={{ fontSize: 32, fontWeight: 600, lineHeight: 1.25 }}>{s.t}</div>
              </Card>
              {i === 2 && <Tick at={s.at + 40} size={60} color={C.green} tickColor="white" />}
            </div>
            {i < steps.length - 1 && (
              <div style={{ marginLeft: 14, height: 0 }}>
                <div style={{ position: "relative", top: -6, left: -4 }}>
                  <Arrow at={steps[i + 1].at - 8} width={50} dir="down" color={C.yellow} />
                </div>
              </div>
            )}
          </Reveal>
        ))}
        <Pop at={tDebugNote} style={{ alignSelf: "flex-end", marginTop: 6 }}>
          <Pill bg={C.yellow} size={30}>Debugging is the developer's job, not the tester's</Pill>
        </Pop>
      </div>
    </Stage>
  );
};
