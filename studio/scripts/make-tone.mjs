// Composes one of the built-in tones (voice-tools/tones.json) to an exact length.
// Usage: node scripts/make-tone.mjs <tone id> <seconds> <out.wav>
// Runs voice-tools/make_tone.py in the offline Python environment (voice-tools/.venv-clone).
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const TOOLS = path.join(ROOT, "voice-tools");
const PYTHON = path.join(TOOLS, ".venv-clone", process.platform === "win32" ? "Scripts/python.exe" : "bin/python");

export function makeTone(id, seconds, out) {
  if (!/^[a-z0-9-]+$/.test(id)) throw new Error(`Unknown tone ${id}.`);
  if (!existsSync(PYTHON)) throw new Error("The tone generator needs voice-tools/.venv-clone.");
  const r = spawnSync(PYTHON, ["make_tone.py", id, String(seconds), out], { cwd: TOOLS, encoding: "utf8", maxBuffer: 16 * 1024 * 1024 });
  if (r.status !== 0) throw new Error(`Couldn't compose ${id}: ${(r.stderr || r.stdout || "").trim().split("\n").slice(-2).join(" ")}`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [id, seconds, out] = process.argv.slice(2);
  if (!id || !Number(seconds) || !out) { console.error("usage: node scripts/make-tone.mjs <tone id> <seconds> <out.wav>"); process.exit(2); }
  try { console.log(`Composing ${id}...`); makeTone(id, Number(seconds), out); console.log(`Composed ${id} (${Number(seconds).toFixed(1)} s).`); } catch (e) { console.error(e.message); process.exit(1); }
}
