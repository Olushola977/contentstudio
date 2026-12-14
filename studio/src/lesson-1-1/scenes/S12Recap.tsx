import React from "react";
import { Heading, Reveal, Stage, Tick } from "../../kit";
import { C } from "../../theme";
import { LABEL, scene } from "../plan";

export const S12Recap: React.FC = () => {
  const { cue } = scene("scene-12");
  const points = [
    { at: cue("Testing is a set"), t: <>Testing = activities to <b>find defects</b> and <b>evaluate quality</b>: static and dynamic</> },
    { at: cue("An error leads"), t: <><b>Error</b> → <b>defect</b> → <b>failure</b></> },
    { at: cue("Testing finds problems"), t: <>Testing <b>finds</b> problems; debugging <b>fixes</b> them</> },
    { at: cue("Verification asks"), t: <>Verification: <i>built it right?</i> · Validation: <i>built the right thing?</i></> },
    { at: cue("And testing is not"), t: <>Testing <b>≠</b> quality assurance</> },
  ];
  return (
    <Stage label={LABEL}>
      <Heading>Recap</Heading>
      <div style={{ position: "absolute", left: 160, top: 300, display: "flex", flexDirection: "column", gap: 34 }}>
        {points.map((p, i) => (
          <Reveal key={i} at={p.at} from="left">
            <div style={{ display: "flex", alignItems: "center", gap: 30, fontSize: 46, color: C.ink }}>
              <Tick at={p.at + 4} size={66} />
              <div>{p.t}</div>
            </div>
          </Reveal>
        ))}
      </div>
    </Stage>
  );
};
