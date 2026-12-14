// Verifies every cue("...") phrase in a lesson's scenes exists in its narration.
import { readFileSync, readdirSync } from "node:fs";
const dir = `src/lesson-${process.argv[2].replace(/\./g, "-")}`;
const narr = JSON.parse(readFileSync(`${dir}/narration.json`, "utf8"));
let bad = 0;
for (const f of readdirSync(`${dir}/scenes`)) {
  const src = readFileSync(`${dir}/scenes/${f}`, "utf8");
  const id = src.match(/scene\("(scene-\d+)"\)/)?.[1];
  const text = narr.find((s) => s.id === id).segments.join(" ");
  for (const m of src.matchAll(/cue\("([^"]+)"/g)) if (!text.includes(m[1])) { bad++; console.log(`${f}: missing "${m[1]}"`); }
}
console.log(bad ? `${bad} bad cues` : "all cues ok");
