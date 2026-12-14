// Offline narration with Kokoro (no API key, no quota).
// Usage:
//   node kokoro-tts.mjs <lessonId> <voice> [--out <dir>] [--speed 1.0] [--lesson-dir <dir>] [sceneId ...]
// Default output is the video project: studio/public/voiceover/<lesson>/ (+ durations.json).
// With --lesson-dir (a project video exported by the app, projects/<id>/videos/<video>/), reads
// narration.json and pronunciations.json from there and writes <dir>/voiceover/*.wav and <dir>/durations.json.
// <lessonId> is then only a label.
// With --out, writes <dir>/<key>-<voice>.wav instead and leaves the project untouched.
import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { KokoroTTS } from "kokoro-js";

const args = process.argv.slice(2);
const take = (flag, def) => {
  const i = args.indexOf(flag);
  if (i < 0) return def;
  const v = args[i + 1];
  args.splice(i, 2);
  return v;
};
const outDirArg = take("--out", null);
const speed = Number(take("--speed", "1"));
const lessonDirArg = take("--lesson-dir", null);
const [lessonId, voice, ...only] = args;
if (!lessonId || !voice) throw new Error("usage: node kokoro-tts.mjs <lessonId> <voice> [--out dir] [sceneId ...]");

const STUDIO = new URL("../studio/", import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1");
const lessonDir = lessonDirArg ?? `${STUDIO}src/lesson-${lessonId.replace(/\./g, "-")}`;
const scenes = JSON.parse(readFileSync(`${lessonDir}/narration.json`, "utf8"));
// Spoken spellings applied before voicing, e.g. "Lesson 1.1" -> "Lesson one point one".
const pronPath = `${lessonDir}/pronunciations.json`;
const pron = existsSync(pronPath) ? JSON.parse(readFileSync(pronPath, "utf8")) : {};
const speakable = (t) => Object.entries(pron).reduce((acc, [w, s]) => acc.split(w).join(s), t);
const outDir = outDirArg ?? (lessonDirArg ? `${lessonDirArg}/voiceover` : `${STUDIO}public/voiceover/${lessonId}`);
mkdirSync(outDir, { recursive: true });
const durPath = `${lessonDir}/durations.json`;
const durations = !outDirArg && existsSync(durPath) ? JSON.parse(readFileSync(durPath, "utf8")) : {};

const SENTENCE_GAP = 0.28; // seconds of silence between sentences

function toWav16(samples, rate) {
  const pcm = Buffer.alloc(samples.length * 2);
  for (let i = 0; i < samples.length; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    pcm.writeInt16LE(Math.round(s * 32767), i * 2);
  }
  const h = Buffer.alloc(44);
  h.write("RIFF", 0); h.writeUInt32LE(36 + pcm.length, 4); h.write("WAVE", 8);
  h.write("fmt ", 12); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22);
  h.writeUInt32LE(rate, 24); h.writeUInt32LE(rate * 2, 28); h.writeUInt16LE(2, 32); h.writeUInt16LE(16, 34);
  h.write("data", 36); h.writeUInt32LE(pcm.length, 40);
  return Buffer.concat([h, pcm]);
}

// Split into sentences, keeping quoted phrases intact.
const sentences = (text) =>
  text
    .replace(/\s+/g, " ")
    .match(/[^.!?]+[.!?]+["”']?|[^.!?]+$/g)
    .map((s) => s.trim())
    .filter(Boolean);

console.log("Loading Kokoro model (first run downloads it)...");
const tts = await KokoroTTS.from_pretrained("onnx-community/Kokoro-82M-v1.0-ONNX", { dtype: "fp32", device: "cpu" });

const jobs = scenes.flatMap((s) =>
  s.segments.map((text, i) => ({ scene: s.id, key: s.segments.length > 1 ? `${s.id}-${i}` : s.id, text })),
);
for (const job of jobs) {
  if (only.length && !only.includes(job.scene) && !only.includes(job.key)) continue;
  const t0 = Date.now();
  let rate = 24000;
  const parts = [];
  for (const s of sentences(speakable(job.text))) {
    const audio = await tts.generate(s, { voice, speed });
    rate = audio.sampling_rate;
    parts.push(audio.audio, new Float32Array(Math.round(SENTENCE_GAP * rate)));
  }
  const total = parts.reduce((a, p) => a + p.length, 0);
  const all = new Float32Array(total);
  let o = 0;
  for (const p of parts) { all.set(p, o); o += p.length; }
  const file = outDirArg ? `${outDir}/${job.key}-${voice}.wav` : `${outDir}/${job.key}.wav`;
  writeFileSync(file, toWav16(all, rate));
  const secs = +(total / rate).toFixed(3);
  if (!outDirArg) {
    durations[job.key] = secs;
    writeFileSync(durPath, JSON.stringify(durations, null, 2));
  }
  console.log(`${job.key} [${voice}] ${secs}s audio in ${((Date.now() - t0) / 1000).toFixed(1)}s`);
}
