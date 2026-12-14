import { readFileSync } from "node:fs";
const b = readFileSync(process.argv[2]); const rate = b.readUInt32LE(24); const pcm = b.subarray(44);
const win = rate / 2; let line = "";
for (let i = 0; i + win * 2 <= pcm.length; i += win * 2) {
  let s = 0; for (let j = 0; j < win; j++) { const v = pcm.readInt16LE(i + j * 2); s += v * v; }
  const rms = Math.sqrt(s / win); line += rms < 300 ? "." : rms < 2000 ? "-" : "#";
}
console.log(line);
