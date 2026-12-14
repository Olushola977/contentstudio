// Renders one preview image per scene of an app-made lesson, from a single bundle.
// Usage: node scripts/stills.mjs <lesson id like 1-2> <outDir> [scene-id ...]
// Prints one line per scene: "STILL scene-03 ok" or "STILL scene-03 FAIL <reason>".
// A scene that throws while rendering (a bug in AI-written code) is reported, not fatal.
import path from "node:path";
import { fileURLToPath } from "node:url";
import { mkdirSync, readFileSync } from "node:fs";
import { bundle } from "@remotion/bundler";
import { renderStill, selectComposition } from "@remotion/renderer";

const STUDIO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const [lesson, outDir, ...only] = process.argv.slice(2);
if (!/^\d+-\d+$/.test(lesson ?? "") || !outDir) { console.error("usage: node scripts/stills.mjs <lesson id> <outDir> [scene ...]"); process.exit(2); }
mkdirSync(outDir, { recursive: true });
const short = `L${lesson.replace("-", "")}`;

console.log("Bundling...");
const serveUrl = await bundle({ entryPoint: path.join(STUDIO, "src", "index.ts"), publicDir: path.join(STUDIO, "public"), onProgress: () => undefined });
// Scene ids come from the lesson's own narration.json, so this script needs no TypeScript.
const narration = JSON.parse(readFileSync(path.join(STUDIO, "src", `lesson-${lesson}`, "narration.json"), "utf8"));
const ids = narration.map((s) => s.id).filter((id) => !only.length || only.includes(id));
let n = 0;
for (const id of ids) {
  try {
    const comp = await selectComposition({ serveUrl, id: `${short}-${id}`, logLevel: "error" });
    // Late enough that the animations have appeared, early enough to stay clear of the tail.
    const frame = Math.max(0, Math.min(comp.durationInFrames - 1, Math.round(comp.durationInFrames * 0.78)));
    await renderStill({ composition: comp, serveUrl, frame, output: path.join(outDir, `${short}-${id}.png`), imageFormat: "png", logLevel: "error", timeoutInMilliseconds: 90_000 });
    console.log(`STILL ${id} ok`);
  } catch (e) {
    console.log(`STILL ${id} FAIL ${String(e?.message ?? e).split("\n")[0].slice(0, 200)}`);
  }
  n += 1;
  console.log(`PROGRESS ${n}/${ids.length}`);
}
