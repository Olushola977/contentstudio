// Renders a project video exported by the app.
// Usage (from studio/):
//   node scripts/render-project.mjs <projectId> <videoId> [--quality draft|high|master]
// Reads ../projects/<projectId>/videos/<videoId>/video.json and durations.json, and writes
// ../projects/<projectId>/out/<videoId>[-draft|-master].mp4 (.mov for master).
// The project folder is the public folder, so the video finds assets/<image> and videos/<videoId>/voiceover/*.wav.
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { levelMusic } from "./level-music.mjs";
import { makeTone } from "./make-tone.mjs";

const STUDIO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const ROOT = path.resolve(STUDIO, "..");
const ID = /^[a-z0-9][a-z0-9-]{0,63}$/;

const args = process.argv.slice(2);
const take = (flag, def) => {
  const i = args.indexOf(flag);
  if (i < 0) return def;
  const v = args[i + 1];
  args.splice(i, 2);
  return v;
};
const quality = take("--quality", "high");
const [project, video] = args;
if (!ID.test(project ?? "") || !ID.test(video ?? "") || !["draft", "high", "master"].includes(quality)) {
  console.error("usage: node scripts/render-project.mjs <projectId> <videoId> [--quality draft|high|master]");
  process.exit(2);
}

const projectDir = path.join(ROOT, "projects", project);
const videoDir = path.join(projectDir, "videos", video);
const specPath = path.join(videoDir, "video.json");
if (!existsSync(specPath)) {
  console.error(`No ${path.relative(ROOT, specPath)}. Export the video from the app first.`);
  process.exit(1);
}
const spec = JSON.parse(readFileSync(specPath, "utf8"));
const durPath = path.join(videoDir, "durations.json");
spec.durations = existsSync(durPath) ? JSON.parse(readFileSync(durPath, "utf8")) : {};
// Only use clips that exist, so a missing file renders silent instead of failing.
for (const k of Object.keys(spec.durations)) if (!existsSync(path.join(videoDir, "voiceover", `${k}.wav`))) delete spec.durations[k];
const unvoiced = spec.scenes.filter((s) => s.text.trim() && spec.durations[s.id] === undefined).map((s) => s.id);
if (unvoiced.length) console.log(`Not voiced yet, rendered silent with estimated timing: ${unvoiced.join(", ")}`);

/** The video's length in seconds, planned as src/project/spec.ts does: 12 frames lead, 24 tail (60 on the last scene), 15 cross-fade, 3 s for a silent scene. */
function videoSeconds() {
  const n = spec.scenes.length;
  const frames = spec.scenes.reduce((a, s, i) => {
    const last = i === n - 1;
    if (!s.text.trim()) return a + 90 + (last ? 60 : 0);
    const secs = spec.durations[s.id] ?? s.text.length / 15;
    return a + 12 + Math.ceil(secs * 30) + (last ? 60 : 24);
  }, 0);
  return Math.max(1, frames - 15 * Math.max(0, n - 1)) / 30;
}

if (spec.music?.tone) {
  // A built-in tone is composed to this video's exact length, then levelled like any song.
  const source = path.join(videoDir, "music-source.wav");
  try {
    console.log("Composing music...");
    makeTone(spec.music.tone, videoSeconds().toFixed(2), source);
    console.log("Levelling music...");
    levelMusic(source, path.join(videoDir, "music-leveled.wav"));
  } catch (e) { console.error(e.message); process.exit(1); }
} else if (spec.music) {
  // The song comes from the project's music/ folder; it is levelled first so the volume setting means the same for every song.
  const song = path.join(projectDir, "music", path.basename(spec.music.file ?? ""));
  if (!existsSync(song)) {
    console.log(`Music file ${spec.music.file} is missing from projects/${project}/music/, rendering without music.`);
    delete spec.music;
  } else {
    console.log("Levelling music...");
    try { levelMusic(song, path.join(videoDir, "music-leveled.wav")); } catch (e) { console.error(e.message); process.exit(1); }
  }
}

const propsPath = path.join(videoDir, "render-props.json");
writeFileSync(propsPath, JSON.stringify(spec));
const outDir = path.join(projectDir, "out");
mkdirSync(outDir, { recursive: true });
const out = path.join(outDir, `${video}${quality === "high" ? "" : `-${quality}`}.${quality === "master" ? "mov" : "mp4"}`);
const extra = {
  draft: ["--scale=0.5", "--crf=28"], // half size: 960×540 or 540×960
  high: ["--crf=18"],
  master: ["--scale=2", "--codec=prores", "--prores-profile=hq"],
}[quality];

console.log(`Rendering ${spec.title} (${spec.format}, ${quality}) to ${path.relative(ROOT, out)}`);
const cli = path.join(STUDIO, "node_modules", "@remotion", "cli", "remotion-cli.js");
const child = spawn(process.execPath, [cli, "render", "src/index.ts", "ProjectVideo", out, `--props=${propsPath}`, `--public-dir=${projectDir}`, ...extra], {
  cwd: STUDIO, stdio: "inherit",
});
child.on("exit", (code) => {
  if (code === 0) console.log(`Done: ${path.relative(ROOT, out)}`);
  process.exit(code ?? 1);
});
