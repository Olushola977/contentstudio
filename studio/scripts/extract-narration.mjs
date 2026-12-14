// Pulls "**Narration:**" blocks from a lesson script .md into narration.json.
// "Check yourself" scenes are split into segments at "One:", "Two:", ... so the
// video can insert a silent countdown after each question.
import { readFileSync, writeFileSync } from "node:fs";
const [, , mdPath, outPath] = process.argv;
const md = readFileSync(mdPath, "utf8");
const scenes = [];
for (const p of md.split(/^## Scene /m).slice(1)) {
  const title = p.split("\n")[0].replace(/\s*\(about.*\)\s*$/, "").trim();
  const text = p.match(/\*\*Narration:\*\*\s*\n([\s\S]*?)(?=\n## |\n---|$)/)[1].trim();
  const num = title.match(/^(\d+)/)[1].padStart(2, "0");
  const segments = /check yourself/i.test(title)
    ? text
        .split(/(?=\b(?:Two|Three|Four|Five): )/)
        .map((s) => s.trim())
    : [text];
  scenes.push({ id: `scene-${num}`, title: title.replace(/^\d+:\s*/, ""), segments });
}
writeFileSync(outPath, JSON.stringify(scenes, null, 2));
console.log(scenes.length, "scenes");
