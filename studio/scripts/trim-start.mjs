// Usage: node scripts/trim-start.mjs <lessonId> <key>=<seconds> ...
// Cuts the first N seconds off public/voiceover/<lesson>/<key>.wav and updates durations.json.
import { readFileSync, writeFileSync } from "node:fs";
const [, , lessonId, ...cuts] = process.argv;
const durPath = `src/lesson-${lessonId.replace(/\./g, "-")}/durations.json`;
const durations = JSON.parse(readFileSync(durPath, "utf8"));
for (const c of cuts) {
  const [key, secs] = c.split("=");
  const file = `public/voiceover/${lessonId}/${key}.wav`;
  const b = readFileSync(file); const rate = b.readUInt32LE(24);
  const pcm = b.subarray(44).subarray(Math.floor(+secs * rate) * 2);
  const h = Buffer.from(b.subarray(0, 44)); h.writeUInt32LE(36 + pcm.length, 4); h.writeUInt32LE(pcm.length, 40);
  writeFileSync(file, Buffer.concat([h, pcm]));
  durations[key] = +(pcm.length / (rate * 2)).toFixed(3);
  console.log(key, "->", durations[key], "s");
}
writeFileSync(durPath, JSON.stringify(durations, null, 2));
