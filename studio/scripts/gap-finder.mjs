// Prints silent gaps (>= minGap s) in the first `limit` seconds of a 16-bit mono WAV.
import { readFileSync } from "node:fs";
const [, , file, limit = "18", minGap = "0.35"] = process.argv;
const b = readFileSync(file); const rate = b.readUInt32LE(24); const pcm = b.subarray(44);
const win = Math.round(rate * 0.02); const gaps = []; let start = null;
for (let i = 0, t = 0; i + win * 2 <= pcm.length && t < +limit; i += win * 2, t += 0.02) {
  let s = 0; for (let j = 0; j < win; j++) { const v = pcm.readInt16LE(i + j * 2); s += v * v; }
  const quiet = Math.sqrt(s / win) < 250;
  if (quiet && start === null) start = t;
  if (!quiet && start !== null) { if (t - start >= +minGap) gaps.push(`${start.toFixed(2)}-${t.toFixed(2)}`); start = null; }
}
console.log(file.split("/").pop(), gaps.join("  "));
