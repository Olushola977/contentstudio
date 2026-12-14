import React from "react";
import { Card, Cross, DocIcon, Heading, PersonIcon, Pill, Reveal, Stage, Tick } from "../../kit";
import { C } from "../../theme";
import { LABEL, scene } from "../plan";

export const S08VerVal: React.FC = () => {
  const { cue } = scene("scene-08");
  const tVer = cue("Verification checks");
  const tVerQ = cue("Did we build it right");
  const tVal = cue("Validation checks");
  const tValQ = cue("Did we build the right thing");
  const tEx = cue("For example");
  const tSpec = cue("the spec was met");
  const tUsers = cue("the users weren't served");

  return (
    <Stage label={LABEL}>
      <Heading>Verification vs validation</Heading>
      <div style={{ position: "absolute", left: 120, right: 120, top: 290, display: "flex", gap: 60 }}>
        <Reveal at={tVer} style={{ flex: 1 }}>
          <Card accent={C.blue} style={{ height: 430, boxSizing: "border-box" }}>
            <div style={{ fontSize: 52, fontWeight: 800, color: C.blue }}>Verification</div>
            <Reveal at={tVerQ} from="none">
              <div style={{ fontSize: 44, fontWeight: 700, marginTop: 6 }}>
                “Did we build it <span style={{ background: C.yellow, padding: "0 10px", borderRadius: 8 }}>right</span>?”
              </div>
            </Reveal>
            <div style={{ display: "flex", alignItems: "center", gap: 40, marginTop: 30 }}>
              <DocIcon size={170} />
              <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                {["Spec item 1", "Spec item 2", "Spec item 3"].map((s, i) => (
                  <div key={s} style={{ display: "flex", alignItems: "center", gap: 16, fontSize: 32, fontWeight: 600 }}>
                    <Tick at={tVer + 20 + i * 15} size={46} />
                    {s}
                  </div>
                ))}
              </div>
            </div>
          </Card>
        </Reveal>
        <Reveal at={tVal} style={{ flex: 1 }}>
          <Card accent={C.yellow} style={{ height: 430, boxSizing: "border-box" }}>
            <div style={{ fontSize: 52, fontWeight: 800, color: C.blue }}>Validation</div>
            <Reveal at={tValQ} from="none">
              <div style={{ fontSize: 44, fontWeight: 700, marginTop: 6 }}>
                “Did we build the <span style={{ background: C.yellow, padding: "0 10px", borderRadius: 8 }}>right thing</span>?”
              </div>
            </Reveal>
            <div style={{ display: "flex", alignItems: "flex-end", gap: 30, marginTop: 40 }}>
              {[C.blue, C.blueMid, C.blue].map((c, i) => (
                <Reveal key={i} at={tVal + 20 + i * 10} from="up">
                  <PersonIcon size={130} color={c} />
                </Reveal>
              ))}
              <div style={{ fontSize: 30, fontWeight: 600, color: C.grey, marginLeft: 10, marginBottom: 20 }}>
                Real users,
                <br />
                real environment
              </div>
            </div>
          </Card>
        </Reveal>
      </div>
      <Reveal at={tEx} style={{ position: "absolute", left: 120, right: 120, top: 770 }}>
        <Card style={{ padding: "26px 40px", display: "flex", alignItems: "center", gap: 26 }}>
          <div style={{ fontSize: 34, fontWeight: 600, flex: 1 }}>Every written requirement passes, but customers can't sign up on their phones.</div>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <Tick at={tSpec} size={50} color={C.green} tickColor="white" />
            <span style={{ fontSize: 30, fontWeight: 700 }}>Spec</span>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <Cross at={tUsers} size={50} />
            <span style={{ fontSize: 30, fontWeight: 700 }}>Users</span>
          </div>
          <Reveal at={tUsers + 15} from="scale">
            <Pill bg={C.yellow} size={30}>Validation problem</Pill>
          </Reveal>
        </Card>
      </Reveal>
    </Stage>
  );
};
