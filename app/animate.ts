/*
 * "Animate with AI": turns a lesson's script into a Remotion lesson like studio/src/lesson-1-1, one scene at a time.
 *
 * What the app server does, in order:
 *   1. Scaffolds studio/src/lesson-N-M/ (narration, plan, Lesson.tsx and a plain stand-in for every scene) and
 *      registers it in studio/src/generated/registry.ts. It never touches a lesson that was built by hand (such as 1.1).
 *   2. Asks Claude Code to write each scene as a component. Claude gets the building blocks (kit.tsx), three finished
 *      scenes from lesson 1.1 and the scene's narration. It has NO tools: it only returns text, and this server writes
 *      the file, at a path the server chooses.
 *   3. Checks every file: allowed imports only, no network or random code, every cue("...") phrase really in the
 *      narration, then the TypeScript compiler. Files that fail go back to Claude once or twice with the errors;
 *      files that still fail are replaced by the plain stand-in. The lesson always builds.
 *   4. Renders a preview image of every scene (this also catches scenes that crash), and falls back to the plain
 *      stand-in for any scene that does.
 */
import fs from 'node:fs';
import path from 'node:path';
import { draftDir } from './ai-draft';

export type AnimScene = { id: string; name: string; title: string; sub: string; template: string; text: string };
export type AnimReq = {
  number: string; title: string; scenes: AnimScene[]; pronunciations: Record<string, string>;
  /** all: every scene; scenes: only `only`; sync: just update the script and timing, keep the animations; stills: only re-render the preview images of `only`. */
  mode: 'all' | 'scenes' | 'sync' | 'stills'; only: string[]; note: string; style: 'match' | 'simple' | 'lively';
  /** Earlier requests the author made for this scene in the chat (already applied), oldest first. */
  history: string[];
};
export type Proc = (cmd: string, args: string[], o?: { input?: string; cwd?: string; timeoutMs?: number; dropEnv?: string[] }) => Promise<{ code: number; stdout: string; stderr: string }>;
export type Ctx = {
  proc: Proc; cancelled: () => boolean; step: (label: string, progress: number) => void; log: (line: string) => void; result: (r: unknown) => void;
  node: string; claude: string; studio: string; root: string;
};

const s = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const nn = (i: number) => String(i + 1).padStart(2, '0');
export const lessonDirName = (number: string) => `lesson-${number.replace('.', '-')}`;

export function cleanAnimReq(raw: Record<string, unknown>): AnimReq | string {
  const number = s(raw.number, 12);
  if (!/^\d{1,3}\.\d{1,3}$/.test(number)) return 'Only numbered lessons (like 1.2) can be animated.';
  const scenes = Array.isArray(raw.scenes) ? (raw.scenes as Record<string, unknown>[]).slice(0, 60).map((x, i) => ({
    id: `scene-${nn(i)}`, name: s(x.name, 80) || `Scene ${i + 1}`, title: s(x.title, 120), sub: s(x.sub, 300), template: s(x.template, 60), text: s(x.text, 4000),
  })) : [];
  if (!scenes.length || scenes.some((x) => !x.text)) return 'Every scene needs narration before the lesson can be animated.';
  const pron: Record<string, string> = {};
  for (const [k, v] of Object.entries((raw.pronunciations ?? {}) as Record<string, unknown>)) if (typeof v === 'string' && k.length < 100) pron[k] = v.slice(0, 200);
  const only = Array.isArray(raw.only) ? (raw.only as unknown[]).map((x) => s(x, 12)).filter((x) => /^scene-\d\d$/.test(x)) : [];
  const mode = raw.mode === 'scenes' && only.length ? 'scenes' : raw.mode === 'stills' && only.length ? 'stills' : raw.mode === 'sync' ? 'sync' : 'all';
  const history = Array.isArray(raw.history) ? (raw.history as unknown[]).map((x) => s(x, 500)).filter(Boolean).slice(-6) : [];
  const style = raw.style === 'simple' || raw.style === 'lively' ? raw.style : 'match';
  return { number, title: s(raw.title, 200) || `Lesson ${number}`, scenes, pronunciations: pron, mode, only, note: s(raw.note, 1000), style, history };
}

/* ------------------------------------------------------------------ the lesson folder */

type Marker = { scenes: Record<string, 'ai' | 'stub'>; updated: string };

const readMarker = (dir: string): Marker | undefined => { try { return JSON.parse(fs.readFileSync(path.join(dir, '.animate.json'), 'utf8')); } catch { return undefined; } };

/** Splits a quiz scene the way studio/scripts/extract-narration.mjs does: "One: ... Two: ..." so each question gets a silent countdown. */
const segmentsOf = (name: string, text: string) => (/check yourself/i.test(name) ? text.split(/(?=\b(?:Two|Three|Four|Five): )/).map((x) => x.trim()).filter(Boolean) : [text]);

const q = (x: string) => JSON.stringify(x);

function stub(i: number, sc: AnimScene) {
  const bullets = sc.sub.split(/\s*(?:[·;|•]|\n)\s*/).map((x) => x.trim()).filter(Boolean).slice(0, 4);
  return `import React from "react";
import { Heading, Reveal, Stage, Tick } from "../../kit";
import { C } from "../../theme";
import { LABEL, scene } from "../plan";

// A plain stand-in scene: the heading, then each point as it comes. "Animate with AI" replaces it.
export const Scene${nn(i)}: React.FC = () => {
  const { dur } = scene("scene-${nn(i)}");
  const points: string[] = ${JSON.stringify(bullets)};
  return (
    <Stage label={LABEL}>
      <Heading>{${q(sc.title || sc.name)}}</Heading>
      <div style={{ position: "absolute", left: 160, top: 320, display: "flex", flexDirection: "column", gap: 34 }}>
        {points.map((p, k) => (
          <Reveal key={k} at={Math.round(dur * 0.12 + (k * dur * 0.6) / Math.max(1, points.length))} from="left">
            <div style={{ display: "flex", alignItems: "center", gap: 28, fontSize: 48, color: C.ink }}>
              <Tick at={Math.round(dur * 0.12 + (k * dur * 0.6) / Math.max(1, points.length)) + 4} size={64} />
              <div>{p}</div>
            </div>
          </Reveal>
        ))}
      </div>
    </Stage>
  );
};
`;
}

const planTs = (number: string, title: string) => `import narration from "./narration.json";
import durations from "./durations.json";
import { buildPlan, makeCue } from "../timeline";

export const LESSON_ID = ${q(number)};
export const LABEL = ${q(`Lesson ${number} · ${title}`)};
export const PLAN = buildPlan(LESSON_ID, narration, durations);

export const scene = (id: string) => {
  const plan = PLAN.scenes.find((s) => s.id === id);
  if (!plan) throw new Error(\`Unknown scene \${id}\`);
  // Lenient cues: if the narration is edited and a phrase disappears, the animation starts with the scene instead of failing.
  return { plan, cue: makeCue(plan, true), dur: plan.durationInFrames };
};
`;

const lessonTsx = (count: number) => `import React from "react";
import { AbsoluteFill, Sequence, staticFile } from "remotion";
import { Audio } from "@remotion/media";
import { TransitionSeries, linearTiming } from "@remotion/transitions";
import { fade } from "@remotion/transitions/fade";
import { FADE } from "../timeline";
import { MusicBed, type MusicProp } from "../music";
import { PLAN, scene } from "./plan";
${Array.from({ length: count }, (_, i) => `import { Scene${nn(i)} } from "./scenes/Scene${nn(i)}";`).join('\n')}

export const SCENE_COMPONENTS: Record<string, React.FC> = {
${Array.from({ length: count }, (_, i) => `  "scene-${nn(i)}": Scene${nn(i)},`).join('\n')}
};

/** One scene with its narration audio. */
export const SceneWithAudio: React.FC<{ id: string }> = ({ id }) => {
  const Comp = SCENE_COMPONENTS[id];
  const { plan } = scene(id);
  return (
    <AbsoluteFill>
      <Comp />
      {plan.segments.filter((seg) => seg.hasAudio).map((seg) => (
        <Sequence key={seg.file} from={seg.start} durationInFrames={seg.dur} layout="none">
          <Audio src={staticFile(seg.file)} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};

/** Frames where narration plays, for ducking the music. */
const SPEECH = (() => {
  let start = 0;
  const out: [number, number][] = [];
  for (const s of PLAN.scenes) {
    for (const seg of s.segments) if (seg.hasAudio) out.push([start + seg.start, start + seg.start + seg.dur]);
    start += s.durationInFrames - FADE;
  }
  return out;
})();

export const Lesson: React.FC<{ music?: MusicProp }> = ({ music }) => (
  <AbsoluteFill>
    <MusicBed music={music} speech={SPEECH} />
    <TransitionSeries>
      {PLAN.scenes.map((s, i) => (
        <React.Fragment key={s.id}>
          {i > 0 && <TransitionSeries.Transition presentation={fade()} timing={linearTiming({ durationInFrames: FADE })} />}
          <TransitionSeries.Sequence name={s.title} durationInFrames={s.durationInFrames}>
            <SceneWithAudio id={s.id} />
          </TransitionSeries.Sequence>
        </React.Fragment>
      ))}
    </TransitionSeries>
  </AbsoluteFill>
);
`;

/** Rewrites studio/src/generated/registry.ts from the lessons that have an .animate.json marker. */
export function writeRegistry(studio: string) {
  const src = path.join(studio, 'src');
  const dirs = fs.readdirSync(src).filter((d) => /^lesson-\d+-\d+$/.test(d) && fs.existsSync(path.join(src, d, '.animate.json'))).sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
  const id = (d: string) => d.replace('lesson-', '');
  const lines = [
    '// Lessons made with "Animate with AI" in the app. Rewritten by the app each time one is animated: don\'t edit by hand.',
    'import type React from "react";', 'import type { ScenePlan } from "../timeline";',
    ...dirs.flatMap((d) => [`import { Lesson as Lesson_${id(d).replace('-', '_')}, SceneWithAudio as Scenes_${id(d).replace('-', '_')} } from "../${d}/Lesson";`, `import { PLAN as Plan_${id(d).replace('-', '_')} } from "../${d}/plan";`]),
    '', 'export type GeneratedLesson = {', '  /** "1-2" for lesson 1.2 */', '  id: string;', '  number: string;', '  Lesson: React.FC;', '  SceneWithAudio: React.FC<{ id: string }>;', '  PLAN: { scenes: ScenePlan[]; total: number };', '};', '',
    'export const GENERATED: GeneratedLesson[] = [',
    ...dirs.map((d) => `  { id: "${id(d)}", number: "${id(d).replace('-', '.')}", Lesson: Lesson_${id(d).replace('-', '_')}, SceneWithAudio: Scenes_${id(d).replace('-', '_')}, PLAN: Plan_${id(d).replace('-', '_')} },`),
    '];', '',
  ];
  fs.mkdirSync(path.join(src, 'generated'), { recursive: true });
  fs.writeFileSync(path.join(src, 'generated', 'registry.ts'), lines.join('\n'));
}

/** Creates or updates the lesson folder. Throws a plain message if the lesson was built by hand. */
function scaffold(ctx: Ctx, req: AnimReq) {
  const dir = path.join(ctx.studio, 'src', lessonDirName(req.number));
  if (fs.existsSync(dir) && !fs.existsSync(path.join(dir, '.animate.json'))) throw new Error(`Lesson ${req.number} was built by hand in studio/src, so the app won't change it.`);
  const scenesDir = path.join(dir, 'scenes');
  fs.mkdirSync(scenesDir, { recursive: true });
  const narration = req.scenes.map((x) => ({ id: x.id, title: x.name || x.title, segments: segmentsOf(x.name, x.text) }));
  const before = (() => { try { return JSON.parse(fs.readFileSync(path.join(dir, 'narration.json'), 'utf8')) as { id: string; segments: string[] }[]; } catch { return []; } })();
  fs.writeFileSync(path.join(dir, 'narration.json'), JSON.stringify(narration, null, 2));
  fs.writeFileSync(path.join(dir, 'pronunciations.json'), JSON.stringify(req.pronunciations, null, 2));
  if (!fs.existsSync(path.join(dir, 'durations.json'))) fs.writeFileSync(path.join(dir, 'durations.json'), '{}');
  fs.writeFileSync(path.join(dir, 'plan.ts'), planTs(req.number, req.title));
  fs.writeFileSync(path.join(dir, 'Lesson.tsx'), lessonTsx(req.scenes.length));
  const marker = readMarker(dir) ?? { scenes: {}, updated: '' };
  req.scenes.forEach((x, i) => {
    const f = path.join(scenesDir, `Scene${nn(i)}.tsx`);
    if (!fs.existsSync(f)) { fs.writeFileSync(f, stub(i, x)); marker.scenes[x.id] = 'stub'; }
  });
  // Scenes that no longer exist (the script got shorter): remove their status; the files stay as backups.
  for (const id of Object.keys(marker.scenes)) if (!req.scenes.some((x) => x.id === id)) delete marker.scenes[id];
  marker.updated = new Date().toISOString();
  fs.writeFileSync(path.join(dir, '.animate.json'), JSON.stringify(marker, null, 1));
  writeRegistry(ctx.studio);
  const changed = req.scenes.filter((x) => { const old = before.find((b) => b.id === x.id); return old && old.segments.join(' ') !== segmentsOf(x.name, x.text).join(' '); }).map((x) => x.id);
  return { dir, scenesDir, marker, changed, narration };
}

/* ------------------------------------------------------------------ prompts and checks */

const SYSTEM_ANIM = 'You are an expert motion designer who writes Remotion (React, TypeScript) components. You reply with the complete source file and nothing else: no explanation, no markdown fences.';
const STYLES = {
  match: 'Match the look and feel of the finished lesson 1.1 scenes below: the white stage with blue and yellow brand colours, card layouts, simple flat illustrations built from shapes.',
  simple: 'Keep it minimal and calm: one clear diagram or layout per scene, very little text, gentle motion.',
  lively: 'Make it lively: more motion, bouncy pops, strong visual metaphors, while staying clean and readable.',
} as const;

const read = (f: string) => { try { return fs.readFileSync(f, 'utf8'); } catch { return ''; } };

function sceneRules(number: string, i: number, quiz: boolean) {
  return [
    `1. Reply with ONLY the complete contents of scenes/Scene${nn(i)}.tsx. No explanation, no markdown fences.`,
    '2. Imports: only "react", "remotion", "../../kit", "../../theme" and { LABEL, scene } from "../plan". Nothing else: no images, fonts, network, Math.random or Date.',
    `3. Export \`export const Scene${nn(i)}: React.FC = () => {\`. Get timing with \`const { cue } = scene("scene-${nn(i)}");\` (add plan, dur when you need them). Wrap everything in <Stage label={LABEL}> with a <Heading> like the examples.`,
    '4. Sync to the narration: every animation start time comes from cue("exact words"), copied EXACTLY (same capitalisation and punctuation) from the narration above, 2 to 5 distinctive words, each phrase appearing in the narration. Reveal each idea when the narrator says it, as the examples do. Use `Reveal`, `Pop`, `Typewriter`, `prog`, `window01` from the kit.',
    '5. Make it visual, not a wall of text: diagrams, icons built from simple shapes or the kit icons, flows, comparisons, charts, checklists with ticks. At most about 25 words of on-screen text besides the heading. Body text at least 36 px, heading size as in the examples.',
    '6. Everything must fit inside 1920 x 1080 with margins (left and right at least 120 px, bottom at least 80 px, content below the heading starts around y = 290). Nothing may overflow the stage or overlap by accident.',
    '7. The heading is visible from the first frame; other elements appear at their cues and stay until the end (no fade-outs).',
    '8. TypeScript strict mode: no unused variables or imports, no `any`. Keep it to roughly 60 to 150 lines.',
    ...(quiz ? ['9. This scene is read in parts ("One: ...", "Two: ..."), each followed by a silent 5-second countdown. Use plan.segments[i] and plan.pauses[i] for timing, show one question at a time, and add a countdown ring during each pause, as in the "Check yourself" example.'] : []),
  ].join('\n');
}

function scenePrompt(ctx: Ctx, req: AnimReq, i: number, narration: { id: string; title: string; segments: string[] }[], previous?: { code: string; errors?: string[] }) {
  const sc = req.scenes[i];
  const quiz = /check yourself/i.test(sc.name);
  const ex = path.join(ctx.studio, 'src', 'lesson-1-1', 'scenes');
  const examples = [['S12Recap.tsx', 'a list of points that tick off as the narrator says them'], ['S08VerVal.tsx', 'two cards compared side by side'], ['S10CostCurve.tsx', 'a chart that draws itself'], ...(quiz ? [['S13CheckYourself.tsx', 'a quiz scene with countdown rings']] : [])];
  const outline = narration.map((n, k) => `${k + 1}. ${n.title}: ${n.segments.join(' ').slice(0, 110)}…`).join('\n');
  return [
    `Write ONE scene of an animated explainer video: ${`Lesson ${req.number}: ${req.title}`}. It is a React component for Remotion 4 (1920x1080, 30 fps) built with the project's own building blocks. ${STYLES[req.style]}`,
    '', '## The scene', `Scene ${i + 1} of ${req.scenes.length}, "${sc.name}". File: scenes/Scene${nn(i)}.tsx, component Scene${nn(i)}, scene id "scene-${nn(i)}".`,
    sc.title || sc.sub ? `The author's on-screen text for it: ${[sc.title, sc.sub].filter(Boolean).join(' · ')}. Use it as a starting point; you may improve it.` : '',
    '', 'Narration for this scene (spoken aloud; the animation must follow it):', '"""', ...narration[i].segments.map((seg, k) => (narration[i].segments.length > 1 ? `[part ${k + 1}] ${seg}` : seg)), '"""',
    '', 'The whole lesson, for context (scene number, name, start of the narration):', outline,
    '', '## Rules', sceneRules(req.number, i, quiz),
    req.note ? `\n${previous && !previous.errors ? "The author's request for this scene" : "The author's note for this lesson"}: ${req.note}` : '',
    req.history.length && previous && !previous.errors ? `Earlier requests for this scene, already applied (the code below includes them): ${req.history.map((h, k) => `${k + 1}. ${h}`).join(' ')}` : '',
    '', '## The building blocks: src/kit.tsx (use these; do not rewrite them)', '```tsx', read(path.join(ctx.studio, 'src', 'kit.tsx')), '```',
    '', '## src/theme.ts', '```ts', read(path.join(ctx.studio, 'src', 'theme.ts')), '```',
    '', '## What "scene()" gives you (src/lesson-N-M/plan.ts)',
    '`scene(id)` returns { plan, cue, dur }. `cue(phrase, offsetSeconds?)` is the frame, within the scene, where the narrator says that phrase. `dur` is the scene length in frames. `plan.segments[k]` has { start, dur, text } in frames; `plan.pauses[k]` has { start, dur } for the quiz countdowns.',
    '', '## Finished scenes from lesson 1.1, to match in quality and style',
    ...examples.flatMap(([f, what]) => [`### ${f}: ${what}`, '```tsx', read(path.join(ex, f)), '```']),
    ...(previous ? ['', '## The current code of this file', '```tsx', previous.code, '```', previous.errors ? `It had these problems. Fix them all and reply with the complete corrected file:\n${previous.errors.join('\n')}` : "The author wants this changed. Make exactly the change they asked for and keep everything else working. Reply with the complete file, and make its FIRST line a comment of the form `// Changed: <one plain sentence saying what you changed>`."] : []),
  ].filter((l) => l !== '').join('\n');
}

const ALLOWED_IMPORTS = new Set(['react', 'remotion', '../../kit', '../../theme', '../plan']);
const FORBIDDEN = /\b(eval|Function)\s*\(|\bfetch\s*\(|XMLHttpRequest|WebSocket|localStorage|sessionStorage|document\.|window\.|globalThis|process\.|require\s*\(|import\s*\(|Math\.random|Date\.now|new Date\b|dangerouslySetInnerHTML/;

/** Reads the code out of Claude Code's JSON answer. */
function extractCode(stdout: string): string {
  let outer: Record<string, unknown>;
  try { outer = JSON.parse(stdout.slice(stdout.indexOf('{'))); } catch { throw new Error('no readable answer'); }
  if (outer.is_error) throw new Error(String(outer.result ?? 'Claude Code reported a problem').slice(0, 200));
  let t = String(outer.result ?? '').trim();
  const fence = /```(?:tsx|typescript|ts)?\s*\n([\s\S]*?)```/.exec(t);
  if (fence) t = fence[1];
  // Drop any chatter before the code, but keep leading comment lines (the "// Changed: ..." note the chat shows).
  const at = t.search(/^import\s/m);
  const head = at > 0 ? t.slice(0, at) : '';
  return (at > 0 && !/^(?:\s|\/\/[^\n]*\n)*$/.test(head) ? t.slice(at) : t).trim() + '\n';
}

/** Problems that can be found without compiling. */
function check(code: string, i: number, text: string): string[] {
  const errs: string[] = [];
  if (!new RegExp(`export const Scene${nn(i)}\\s*:\\s*React\\.FC`).test(code)) errs.push(`The file must export \`export const Scene${nn(i)}: React.FC\`.`);
  for (const m of code.matchAll(/from\s+["']([^"']+)["']/g)) if (!ALLOWED_IMPORTS.has(m[1])) errs.push(`Import "${m[1]}" is not allowed. Allowed: react, remotion, ../../kit, ../../theme, ../plan.`);
  const bad = FORBIDDEN.exec(code);
  if (bad) errs.push(`"${bad[0]}" is not allowed in a scene.`);
  for (const m of code.matchAll(/\bcue\(\s*(["'`])((?:\\.|(?!\1).)*)\1/g)) {
    const phrase = m[2].replace(/\\(["'`\\])/g, '$1');
    if (!text.includes(phrase)) errs.push(`cue("${phrase}") is not an exact phrase from the narration. Copy words exactly as written there.`);
  }
  return errs;
}

/** TypeScript errors by scene file name (and anything else that is broken). */
async function compile(ctx: Ctx, number: string) {
  const tsc = path.join(ctx.studio, 'node_modules', 'typescript', 'lib', 'tsc.js');
  const r = await ctx.proc(ctx.node, [tsc, '--noEmit'], { cwd: ctx.studio, timeoutMs: 240_000 });
  const byFile = new Map<string, string[]>();
  const other: string[] = [];
  const dir = lessonDirName(number);
  for (const line of (r.stdout + r.stderr).split(/\r?\n/)) {
    const m = /^(.+?)\((\d+),(\d+)\): error (TS\d+): (.*)$/.exec(line.trim());
    if (!m) continue;
    const file = m[1].replace(/\\/g, '/');
    const sc = new RegExp(`${dir}/scenes/(Scene\\d\\d)\\.tsx$`).exec(file);
    if (sc) (byFile.get(sc[1]) ?? byFile.set(sc[1], []).get(sc[1])!).push(`line ${m[2]}: ${m[4]} ${m[5]}`.slice(0, 260));
    else other.push(line.trim().slice(0, 260));
  }
  return { byFile, other };
}

/* ------------------------------------------------------------------ the run */

export async function runAnimate(ctx: Ctx, req: AnimReq) {
  const warnings: string[] = [];
  ctx.step('Setting up the lesson folder', 0.02);
  const sc = scaffold(ctx, req);
  if (sc.changed.length && fs.existsSync(path.join(ctx.studio, 'public', 'voiceover', req.number))) warnings.push(`The script changed in ${sc.changed.length} scene${sc.changed.length === 1 ? '' : 's'} that already have voiced clips (${sc.changed.join(', ')}). Those scenes need re-voicing from voice-tools/.`);
  const status = sc.marker.scenes;
  if (req.mode === 'stills') {
    ctx.step('Rendering the preview image', 0.3);
    const idDash = req.number.replace('.', '-');
    await ctx.proc(ctx.node, [path.join(ctx.studio, 'scripts', 'stills.mjs'), idDash, path.join(ctx.root, 'previews'), ...req.only], { cwd: ctx.studio, timeoutMs: 10 * 60_000 });
    ctx.result({ number: req.number, scenes: Object.entries(status).map(([id, st]) => ({ id, status: st })), warnings });
    return;
  }
  if (req.mode === 'sync') {
    ctx.result({ number: req.number, scenes: Object.entries(status).map(([id, st]) => ({ id, status: st })), warnings });
    return;
  }
  const targets = req.scenes.map((_, i) => i).filter((i) => req.mode === 'all' || req.only.includes(`scene-${nn(i)}`));
  const total = targets.length;
  const file = (i: number) => path.join(sc.scenesDir, `Scene${nn(i)}.tsx`);
  const stamp = new Date().toISOString().replace(/[-:T]/g, '').slice(0, 12);
  const saveMarker = () => fs.writeFileSync(path.join(sc.dir, '.animate.json'), JSON.stringify({ scenes: status, updated: new Date().toISOString() }, null, 1));
  const fallback = (i: number, why: string) => { fs.writeFileSync(file(i), stub(i, req.scenes[i])); status[`scene-${nn(i)}`] = 'stub'; warnings.push(`Scene ${i + 1} (${req.scenes[i].name}): ${why} A plain scene was used instead.`); saveMarker(); };
  const ask = async (prompt: string) => {
    const r = await ctx.proc(ctx.claude, ['-p', '--tools', '', '--no-session-persistence', '--output-format', 'json', '--system-prompt', SYSTEM_ANIM], { input: prompt, cwd: draftDir(), timeoutMs: 6 * 60_000, dropEnv: ['ANTHROPIC_API_KEY', 'ANTHROPIC_AUTH_TOKEN'] });
    if (ctx.cancelled()) throw new Error('cancelled');
    if (r.code !== 0) throw new Error(`Claude Code stopped (${(r.stderr || r.stdout).trim().split('\n').slice(-1)[0]?.slice(0, 160)})`);
    return extractCode(r.stdout);
  };
  const keep = new Map<number, string>(); // the code each scene had before this run: it goes to the model as the starting point (only if it was animated) and into backups
  const before = new Map<number, string>();
  for (const i of targets) { before.set(i, read(file(i))); keep.set(i, status[`scene-${nn(i)}`] === 'ai' ? before.get(i)! : ''); }
  const summaries: Record<string, string> = {};

  /* 1. write every scene */
  for (const [n, i] of targets.entries()) {
    ctx.step(`Animating scene ${n + 1} of ${total}: ${req.scenes[i].name}`, 0.04 + 0.66 * (n / total));
    try {
      const prev = keep.get(i);
      const code = await ask(scenePrompt(ctx, req, i, sc.narration, prev && req.note ? { code: prev } : undefined));
      const errs = check(code, i, sc.narration[i].segments.join(' '));
      let final = code;
      if (errs.length) {
        ctx.log(`Scene ${i + 1}: asking Claude to fix: ${errs[0]}`);
        final = await ask(scenePrompt(ctx, req, i, sc.narration, { code, errors: errs }));
        const again = check(final, i, sc.narration[i].segments.join(' '));
        if (again.length) { fallback(i, `Claude's code didn't pass the checks (${again[0]}).`); continue; }
      }
      const old = before.get(i);
      if (old) { fs.mkdirSync(path.join(sc.scenesDir, 'backups'), { recursive: true }); fs.writeFileSync(path.join(sc.scenesDir, 'backups', `Scene${nn(i)}-${stamp}.tsx.bak`), old); }
      fs.writeFileSync(file(i), final);
      const said = /^\s*\/\/\s*Changed:\s*(.+)$/m.exec(final);
      if (said) summaries[`scene-${nn(i)}`] = said[1].trim().slice(0, 300);
      status[`scene-${nn(i)}`] = 'ai';
      saveMarker();
    } catch (e) {
      if (ctx.cancelled()) throw e;
      fallback(i, `${(e as Error).message}.`);
    }
  }

  /* 2. compile; send broken files back, then fall back */
  for (let round = 1; round <= 3; round++) {
    ctx.step(round === 1 ? 'Checking the code' : `Fixing scenes that don't compile (round ${round - 1})`, 0.72 + 0.04 * round);
    const { byFile, other } = await compile(ctx, req.number);
    if (other.length) throw new Error(`The lesson folder has errors outside the scenes: ${other[0]}`);
    const bad = targets.filter((i) => byFile.has(`Scene${nn(i)}`));
    if (!bad.length) break;
    for (const i of bad) {
      const errors = byFile.get(`Scene${nn(i)}`)!.slice(0, 8);
      if (round === 3) { fallback(i, `it did not compile (${errors[0]}).`); continue; }
      try {
        const code = await ask(scenePrompt(ctx, req, i, sc.narration, { code: read(file(i)), errors }));
        if (check(code, i, sc.narration[i].segments.join(' ')).length) fallback(i, 'the fixed code still broke a rule.');
        else fs.writeFileSync(file(i), code);
      } catch (e) { if (ctx.cancelled()) throw e; fallback(i, `${(e as Error).message}.`); }
    }
  }

  /* 3. preview images, which also show scenes that crash */
  const idDash = req.number.replace('.', '-');
  const previews = path.join(ctx.root, 'previews');
  let redo: string[] = [];
  for (let pass = 1; pass <= 2; pass++) {
    ctx.step(pass === 1 ? 'Rendering a preview of every scene' : 'Re-rendering scenes that were replaced', 0.84 + 0.1 * (pass - 1));
    const ids = pass === 1 ? targets.map((i) => `scene-${nn(i)}`) : redo;
    if (!ids.length) break;
    const r = await ctx.proc(ctx.node, [path.join(ctx.studio, 'scripts', 'stills.mjs'), idDash, previews, ...ids], { cwd: ctx.studio, timeoutMs: 15 * 60_000 });
    if (ctx.cancelled()) throw new Error('cancelled');
    const failed = [...(r.stdout).matchAll(/STILL (scene-\d\d) FAIL (.*)/g)];
    if (r.code !== 0 && !failed.length) warnings.push(`Previews could not be rendered: ${(r.stderr || r.stdout).trim().split('\n').slice(-1)[0]?.slice(0, 160)}`);
    if (pass === 2) break;
    redo = [];
    for (const [, id, why] of failed) { const i = Number(id.slice(6)) - 1; if (status[id] === 'ai') { fallback(i, `it crashed when rendered (${why}).`); redo.push(id); } }
    if (!redo.length) break;
  }

  saveMarker();
  ctx.result({ number: req.number, scenes: Object.entries(status).map(([id, st]) => ({ id, status: st, summary: summaries[id] })), warnings });
}

/** Puts the previous version of a scene back (the newest backup), keeping the version being replaced so the undo can itself be undone. */
export function undoScene(studio: string, number: string, sceneId: string): string | undefined {
  if (!/^\d{1,3}\.\d{1,3}$/.test(number) || !/^scene-\d\d$/.test(sceneId)) return 'Unknown scene.';
  const dir = path.join(studio, 'src', lessonDirName(number));
  if (!fs.existsSync(path.join(dir, '.animate.json'))) return 'This lesson was not animated from the app.';
  const n = sceneId.slice(6);
  const backups = path.join(dir, 'scenes', 'backups');
  const names = fs.existsSync(backups) ? fs.readdirSync(backups).filter((f) => f.startsWith(`Scene${n}-`) && f.endsWith('.tsx.bak') && !f.includes('undone')).sort() : [];
  const latest = names[names.length - 1];
  if (!latest) return 'There is no earlier version of this scene.';
  const file = path.join(dir, 'scenes', `Scene${n}.tsx`);
  const stamp = new Date().toISOString().replace(/[-:T]/g, '').slice(0, 14);
  fs.writeFileSync(path.join(backups, `Scene${n}-undone-${stamp}.tsx.bak`), fs.readFileSync(file));
  fs.writeFileSync(file, fs.readFileSync(path.join(backups, latest)));
  fs.renameSync(path.join(backups, latest), path.join(backups, latest.replace('.tsx.bak', '.restored.tsx.bak')));
  const marker = readMarker(dir) ?? { scenes: {}, updated: '' };
  marker.scenes[sceneId] = /A plain stand-in scene/.test(fs.readFileSync(file, 'utf8')) ? 'stub' : 'ai';
  marker.updated = new Date().toISOString();
  fs.writeFileSync(path.join(dir, '.animate.json'), JSON.stringify(marker, null, 1));
  return undefined;
}

export { readMarker };
