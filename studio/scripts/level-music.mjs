// Levels a music file to a steady loudness, so the volume slider in the app means the same for every song.
// Usage: node scripts/level-music.mjs <input audio> <output.wav> [--target -18]
// Two passes of ffmpeg's loudnorm (EBU R128) through Remotion's bundled ffmpeg; output is 44.1 kHz stereo 16-bit.
// -18 LUFS puts a song at full slider about 2 LU under narration levelled to -16 LUFS; the default slider (25%)
// then sits about 14 LU under the voice, a normal background level.
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, renameSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const STUDIO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const CLI = path.join(STUDIO, "node_modules", "@remotion", "cli", "remotion-cli.js");
export const MUSIC_TARGET = -18;

const ffmpeg = (args) => spawnSync(process.execPath, [CLI, "ffmpeg", "-hide_banner", "-nostats", ...args], { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });

/** Returns true when out was (re)made, false when it was already up to date. Throws if the file can't be read. */
export function levelMusic(input, output, target = MUSIC_TARGET) {
  // A note beside the output says which song, version and target it was made from, so a new choice is never skipped.
  const key = `${path.resolve(input)}|${statSync(input).mtimeMs}|${statSync(input).size}|${target}`;
  const note = `${output}.meta`;
  if (existsSync(output) && existsSync(note) && readFileSync(note, "utf8") === key) return false;
  const TP = -1.5;
  const pass1 = ffmpeg(["-i", input, "-vn", "-af", `loudnorm=I=${target}:TP=${TP}:LRA=11:print_format=json`, "-f", "null", "-"]);
  const m = /\{[^{}]*"input_i"[^{}]*\}/s.exec(pass1.stderr);
  if (!m) throw new Error(`Couldn't read ${path.basename(input)} as audio.`);
  const j = JSON.parse(m[0]);
  mkdirSync(path.dirname(output), { recursive: true });
  const tmp = `${output}.tmp.wav`;
  const af = Number.isFinite(Number(j.input_i)) && Number(j.input_i) > -70
    ? `loudnorm=I=${target}:TP=${TP}:LRA=11:measured_I=${j.input_i}:measured_TP=${j.input_tp}:measured_LRA=${j.input_lra}:measured_thresh=${j.input_thresh}:offset=${j.target_offset}:linear=true`
    : "anull";
  const pass2 = ffmpeg(["-y", "-i", input, "-vn", "-af", af, "-map_metadata", "-1", "-bitexact", "-ar", "44100", "-ac", "2", "-c:a", "pcm_s16le", tmp]);
  if (pass2.status !== 0) throw new Error(`Levelling ${path.basename(input)} failed.`);
  renameSync(tmp, output);
  writeFileSync(note, key);
  return true;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = process.argv.slice(2);
  const ti = args.indexOf("--target");
  const target = ti >= 0 ? Number(args.splice(ti, 2)[1]) : MUSIC_TARGET;
  const [input, output] = args;
  if (!input || !output || !existsSync(input) || !Number.isFinite(target)) {
    console.error("usage: node scripts/level-music.mjs <input audio> <output.wav> [--target -18]");
    process.exit(2);
  }
  try {
    console.log("Levelling music...");
    console.log(levelMusic(input, output, target) ? `Levelled ${path.basename(input)} to ${target} LUFS.` : "Music already levelled.");
  } catch (e) {
    console.error(e.message);
    process.exit(1);
  }
}
