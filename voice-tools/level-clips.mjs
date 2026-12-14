// Levels narration clips to the same loudness, so every scene sounds equally loud.
// Usage: node level-clips.mjs <folder with .wav clips> [--target -16] [clip names ...]
// Two passes of ffmpeg's loudnorm (EBU R128): measure, then apply one gain with true peaks kept
// under -1.5 dBFS. Rewrites each clip in place as 24 kHz mono 16-bit, the same length as before.
// -16 LUFS suits social video and web players; course lessons in studio/ use about -18.
import { spawnSync } from "node:child_process";
import { existsSync, readdirSync, renameSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const CLI = path.join(HERE, "..", "studio", "node_modules", "@remotion", "cli", "remotion-cli.js");
const args = process.argv.slice(2);
const ti = args.indexOf("--target");
const target = ti >= 0 ? Number(args.splice(ti, 2)[1]) : -16;
const [dir, ...only] = args;
if (!dir || !existsSync(dir) || !Number.isFinite(target)) {
  console.error("usage: node level-clips.mjs <folder> [--target -16] [clip ...]");
  process.exit(2);
}

const ffmpeg = (a) => spawnSync(process.execPath, [CLI, "ffmpeg", "-hide_banner", "-nostats", ...a], { encoding: "utf8" });
const files = readdirSync(dir).filter((f) => f.endsWith(".wav") && (!only.length || only.includes(f.replace(/\.wav$/, ""))));
const TP = -1.5, LRA = 11;

for (const f of files) {
  const file = path.join(dir, f);
  const pass1 = ffmpeg(["-i", file, "-af", `loudnorm=I=${target}:TP=${TP}:LRA=${LRA}:print_format=json`, "-f", "null", "-"]);
  const m = /\{[^{}]*"input_i"[^{}]*\}/s.exec(pass1.stderr);
  if (!m) { console.error(`${f}: could not measure (${pass1.stderr.split("\n").slice(-3).join(" ")})`); process.exitCode = 1; continue; }
  const j = JSON.parse(m[0]);
  if (!Number.isFinite(Number(j.input_i)) || Number(j.input_i) < -70) { console.log(`${f}: silent, left as is`); continue; }
  const tmp = file.replace(/\.wav$/, ".leveling.wav");
  const af = `loudnorm=I=${target}:TP=${TP}:LRA=${LRA}:measured_I=${j.input_i}:measured_TP=${j.input_tp}:measured_LRA=${j.input_lra}:measured_thresh=${j.input_thresh}:offset=${j.target_offset}:linear=true`;
  const pass2 = ffmpeg(["-y", "-i", file, "-af", af, "-map_metadata", "-1", "-bitexact", "-ar", "24000", "-ac", "1", "-c:a", "pcm_s16le", tmp]);
  if (pass2.status !== 0) { console.error(`${f}: leveling failed`); process.exitCode = 1; continue; }
  renameSync(tmp, file);
  console.log(`${f}: ${Number(j.input_i).toFixed(1)} -> ${target} LUFS (peak was ${Number(j.input_tp).toFixed(1)} dBTP)`);
}
