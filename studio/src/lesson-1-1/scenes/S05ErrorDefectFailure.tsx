import React from "react";
import { Arrow, Card, CodeIcon, Heading, PersonIcon, Pill, Reveal, ScreenIcon, Stage } from "../../kit";
import { C } from "../../theme";
import { LABEL, scene } from "../plan";

export const S05ErrorDefectFailure: React.FC = () => {
  const { cue } = scene("scene-05");
  const cols = [
    {
      at: cue("An error, or mistake"),
      ex: cue("For example, a developer"),
      color: C.blue,
      title: "Error",
      icon: <PersonIcon size={150} />,
      def: "A human mistake",
      note: "Developer misreads the requirement",
    },
    {
      at: cue("leaves a defect"),
      ex: cue("also called a bug"),
      color: C.yellow,
      title: "Defect",
      icon: <CodeIcon size={150} />,
      def: "The flaw left in the work product",
      note: "Also called a bug or fault",
    },
    {
      at: cue("And a failure"),
      ex: cue("the system does something"),
      color: C.red,
      title: "Failure",
      icon: <ScreenIcon size={150} />,
      def: "What users see when the defective code runs",
      note: "Does what it shouldn't, or doesn't do what it should",
    },
  ];
  const tSum = cue("A person makes a mistake");
  const tSum2 = cue("the mistake lives");
  const tSum3 = cue("the product misbehaves");

  return (
    <Stage label={LABEL}>
      <Heading>Error, defect, failure</Heading>
      <div style={{ position: "absolute", left: 110, right: 110, top: 290, display: "flex", alignItems: "center", gap: 10 }}>
        {cols.map((c, i) => (
          <React.Fragment key={c.title}>
            {i > 0 && (
              <div style={{ width: 110 }}>
                <Arrow at={c.at - 6} width={110} />
              </div>
            )}
            <Reveal at={c.at} style={{ flex: 1 }}>
              <Card accent={c.color} style={{ height: 510, boxSizing: "border-box", textAlign: "center", padding: "30px 30px" }}>
                <div>{c.icon}</div>
                <div style={{ fontSize: 60, fontWeight: 800, color: c.color === C.yellow ? "#C99200" : c.color, marginTop: 6 }}>{c.title}</div>
                <div style={{ fontSize: 34, fontWeight: 600, lineHeight: 1.25, marginTop: 10 }}>{c.def}</div>
                <Reveal at={c.ex} from="up" dist={20}>
                  <div
                    style={{
                      fontSize: 28,
                      color: C.blueDark,
                      background: C.blueSoft,
                      borderRadius: 16,
                      padding: "12px 16px",
                      marginTop: 18,
                      lineHeight: 1.25,
                    }}
                  >
                    {c.note}
                  </div>
                </Reveal>
              </Card>
            </Reveal>
          </React.Fragment>
        ))}
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 870, display: "flex", justifyContent: "center", alignItems: "center", gap: 20 }}>
        <Reveal at={tSum} from="scale">
          <Pill bg={C.blue} color="white" size={34}>A person makes a mistake</Pill>
        </Reveal>
        <Reveal at={tSum2} from="none"><Arrow at={tSum2} width={80} /></Reveal>
        <Reveal at={tSum2} from="scale">
          <Pill size={34}>it lives in the product</Pill>
        </Reveal>
        <Reveal at={tSum3} from="none"><Arrow at={tSum3} width={80} /></Reveal>
        <Reveal at={tSum3} from="scale">
          <Pill bg={C.red} color="white" size={34}>the product misbehaves</Pill>
        </Reveal>
      </div>
    </Stage>
  );
};
