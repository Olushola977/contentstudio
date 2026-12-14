/*
 * Script drafting with Claude Code, the command-line tool, signed in with the user's Claude subscription.
 * The app server runs it headless (`claude -p`) with every tool turned off, so it can only write text: it can't read
 * files or run commands. The brief goes in through stdin; the answer is JSON that the app shows for review.
 * ANTHROPIC_API_KEY is removed from its environment, so a drafting run is never billed to an API key by accident.
 */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

export type ClaudeStatus = { found: boolean; source?: string; version?: string; loggedIn?: boolean; method?: string; problem?: string };

const exe = process.platform === 'win32' ? 'claude.exe' : 'claude';
const semver = (v: string) => v.split('.').map((x) => Number(x) || 0);
const newer = (a: string, b: string) => { const x = semver(a), y = semver(b); for (let i = 0; i < 3; i++) if ((x[i] ?? 0) !== (y[i] ?? 0)) return (x[i] ?? 0) - (y[i] ?? 0); return 0; };

/** Where Claude Code is: CONTENT_STUDIO_CLAUDE, the PATH, or the VS Code extension's own copy (the newest one). */
export function findClaude(): { file: string; source: string } | undefined {
  const env = process.env.CONTENT_STUDIO_CLAUDE;
  if (env && fs.existsSync(env)) return { file: env, source: 'CONTENT_STUDIO_CLAUDE' };
  for (const dir of (process.env.PATH ?? '').split(path.delimiter).filter(Boolean)) {
    const f = path.join(dir, exe);
    if (fs.existsSync(f)) return { file: f, source: 'PATH' };
  }
  const found: { v: string; file: string }[] = [];
  for (const ext of ['.vscode', '.vscode-insiders', '.cursor', '.windsurf']) {
    const root = path.join(os.homedir(), ext, 'extensions');
    let names: string[] = [];
    try { names = fs.readdirSync(root); } catch { continue; }
    for (const n of names) {
      const m = /^anthropic\.claude-code-(\d+\.\d+\.\d+)/.exec(n);
      const f = m && path.join(root, n, 'resources', 'native-binary', exe);
      if (m && f && fs.existsSync(f)) found.push({ v: m[1], file: f });
    }
  }
  found.sort((a, b) => newer(b.v, a.v));
  return found[0] ? { file: found[0].file, source: 'the Claude Code extension in VS Code' } : undefined;
}

let cache: { at: number; status: ClaudeStatus } | undefined;

/** Whether Claude Code can be used right now (cached for 30 seconds). */
export function claudeStatus(force = false): ClaudeStatus {
  if (!force && cache && Date.now() - cache.at < 30_000) return cache.status;
  const c = findClaude();
  let status: ClaudeStatus;
  if (!c) status = { found: false, problem: 'Claude Code is not installed.' };
  else {
    const v = spawnSync(c.file, ['--version'], { encoding: 'utf8', timeout: 20_000, windowsHide: true });
    const a = spawnSync(c.file, ['auth', 'status'], { encoding: 'utf8', timeout: 20_000, windowsHide: true, cwd: os.tmpdir() });
    let loggedIn = false, method: string | undefined;
    try { const j = JSON.parse(a.stdout); loggedIn = !!j.loggedIn; method = j.authMethod; } catch { /* older versions have no `auth status` */ }
    status = { found: true, source: c.source, version: v.stdout.trim().split(' ')[0] || undefined, loggedIn, method, problem: loggedIn ? undefined : 'Claude Code is not signed in.' };
  }
  cache = { at: Date.now(), status };
  return status;
}

export type DraftBrief = {
  kind: 'course' | 'brand'; type: string; title: string; brief: string; audience: string; language: string; tone: string; minutes: number;
  mode: 'new' | 'improve'; description: string; cta: string; website: string; level: string; templates: string[];
  existing: { name: string; title: string; text: string }[];
  /** Course lessons: where this lesson sits, so scripts connect to each other. */
  course: string; number: string; module: string; previous: string; next: string;
  /** A finished lesson script from the same course, to match its structure, voice and pacing. */
  example?: { number: string; title: string; scenes: { name: string; text: string }[] };
};

const s = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

/** Checks the brief the app sent. Returns it cleaned, or a message. */
export function cleanBrief(raw: Record<string, unknown>): DraftBrief | string {
  const brief = s(raw.brief, 4000);
  const title = s(raw.title, 300);
  if (!brief && !title) return 'Say what the video is about.';
  const templates = Array.isArray(raw.templates) ? (raw.templates as unknown[]).map((t) => s(t, 60)).filter(Boolean).slice(0, 30) : [];
  const existing = Array.isArray(raw.existing)
    ? (raw.existing as Record<string, unknown>[]).slice(0, 80).map((e) => ({ name: s(e.name, 80), title: s(e.title, 120), text: s(e.text, 4000) })).filter((e) => e.text)
    : [];
  return {
    kind: raw.kind === 'brand' ? 'brand' : 'course', type: s(raw.type, 30) || 'Explainer', title, brief, audience: s(raw.audience, 300), language: s(raw.language, 40) || 'English',
    tone: s(raw.tone, 60) || 'Friendly', minutes: Math.min(30, Math.max(0.25, Number(raw.minutes) || 3)), mode: raw.mode === 'improve' && existing.length ? 'improve' : 'new',
    description: s(raw.description, 1000), cta: s(raw.cta, 200), website: s(raw.website, 200), level: s(raw.level, 40), templates: templates.length ? templates : ['Title and bullets'], existing,
    course: /^[a-z0-9][a-z0-9-]{0,63}$/.test(s(raw.course, 64)) ? s(raw.course, 64) : '', number: /^[\w.-]{1,12}$/.test(s(raw.number, 12)) ? s(raw.number, 12) : '',
    module: s(raw.module, 120), previous: s(raw.previous, 160), next: s(raw.next, 160), example: cleanExample(raw.example),
  };
}

function cleanExample(raw: unknown): DraftBrief['example'] {
  const e = raw as { number?: unknown; title?: unknown; scenes?: unknown } | undefined;
  if (!e || !Array.isArray(e.scenes)) return undefined;
  let budget = 12_000;
  const scenes = (e.scenes as Record<string, unknown>[]).slice(0, 30).map((x) => ({ name: s(x.name, 80), text: s(x.text, 1500) })).filter((x) => x.text).filter((x) => (budget -= x.text.length) > 0);
  return scenes.length ? { number: s(e.number, 12), title: s(e.title, 160), scenes } : undefined;
}

export const SYSTEM = 'You are a scriptwriter for short videos. You reply with one JSON object and nothing else: no markdown, no code fences, no commentary.';

export function buildPrompt(b: DraftBrief, notes?: string): string {
  const words = Math.round(b.minutes * 150);
  const perScene = b.type === 'Explainer' && b.kind === 'course' ? '30 to 70 words' : '12 to 35 words';
  const lines = [
    `Write the narration script for a ${b.type.toLowerCase()} video, split into scenes. A tool turns each scene into an animated slide with a voiceover, so every scene needs the words the narrator says, plus short on-screen text.`,
    '',
    'Reply with ONLY this JSON shape:',
    '{"scenes":[{"name":"short scene name","template":"one of the templates","title":"on-screen headline","sub":"optional short line, or up to 3 bullets separated by \' · \'","text":"the exact words the narrator speaks"}],"factChecks":["a claim a person must verify"]}',
    '',
    'Rules:',
    `- template must be exactly one of: ${b.templates.map((t) => `"${t}"`).join(', ')}.`,
    `- Total narration: about ${words} words (${b.minutes} minutes at a calm pace). Each scene's text is ${perScene}.`,
    '- text is spoken aloud: plain sentences, no markdown, no emoji, no stage directions, no scene numbers, nothing in brackets. Spell out symbols a voice would stumble on (write "percent", not "%").',
    '- title is at most 6 words. sub is optional (use "" if none).',
    b.kind === 'brand'
      ? '- Start with a hook that earns the next second. End with a clear call to action' + (b.cta ? ` ("${b.cta}")` : '') + '. Use only the facts given below: never invent prices, discounts, statistics, reviews or claims about the product.'
      : '- Open with a hook or a relatable problem, teach in a clear order with one idea per scene, and end with a short recap and a next step. Use plain words and an example where it helps.',
    '- factChecks: at most 6 items. Only statements the script makes as fact (a number, date, name, statistic, price or technical claim) that a person should verify before the voice is made, each one short sentence. Do not list missing information, wording opinions or suggestions. Use [] if there are none.',
    `- Language: ${b.language}. Tone: ${b.tone}.`,
    '',
    'About the video:',
    `- Title: ${b.title || '(none yet)'}`,
    b.brief ? `- What it covers: ${b.brief}` : '',
    b.audience ? `- Who it is for: ${b.audience}` : '',
    b.level ? `- Learner level: ${b.level}` : '',
    b.description ? `- About the ${b.kind === 'brand' ? 'brand' : 'course'}: ${b.description}` : '',
    b.website ? `- Website: ${b.website}` : '',
  ].filter((l) => l !== '');
  if (b.kind === 'course' && (b.module || b.previous || b.next)) {
    lines.push('', 'Where this lesson sits in the course:');
    if (b.module) lines.push(`- Module: ${b.module}`);
    if (b.previous) lines.push(`- The lesson before it: ${b.previous}`);
    if (b.next) lines.push(`- The next lesson: ${b.next}. Close by pointing to it in one sentence.`);
  }
  if (notes) {
    lines.push(
      '', 'LESSON NOTES. These are the course author\'s own notes for this lesson. Treat them as the source of truth and do not contradict them:', '<notes>', notes, '</notes>', '',
      'How to use the notes:',
      '- Cover every objective. Teach the lesson content in a clear order, one idea per scene.',
      '- Use the worked example and the real-world example as scenes of their own. Mention the "AI in practice" tip briefly. The exercise is homework: mention it once near the end.',
      '- "Check yourself": make a scene named "Check yourself" that reads each question aloud as "One: ...", "Two: ...", "Three: ...", telling the viewer to pause and think; then a scene named "Answers" where the narrator gives the answers (the "Answers for mentors" line is for you; speak it as the narrator).',
      '- Keep software names, menu and button labels, commands, file names, database names and numbers exactly as written in the notes. Say the platform is "Content Studio". Do not say "M4ace" unless it is inside a technical name such as m4ace_bank.',
      '- For setup and installation lessons, narrate each step briefly and put the key button label or command in the on-screen title or sub instead of reading it letter by letter. Cover Windows and Mac.',
      '- Never add facts, figures or claims that are not in the notes or standard, well-known material. List anything you were unsure of in factChecks.',
    );
  }
  if (b.example) {
    lines.push('', `A FINISHED SCRIPT from the same course (lesson ${b.example.number}: ${b.example.title}). Match its structure, voice and pacing (a cold-open hook, title and objectives, teaching scenes, worked example, recap, check yourself, outro), but write about the new lesson only. Do not copy its content:`);
    b.example.scenes.forEach((x, i) => lines.push(`Scene ${i + 1} (${x.name}): ${x.text}`));
  }
  if (b.mode === 'improve') {
    lines.push('', 'Improve this existing script. Keep its facts and structure where they work; fix clarity, flow and length. Return the full improved script in the same JSON shape.', 'Existing script:');
    b.existing.forEach((e, i) => lines.push(`Scene ${i + 1}${e.name ? ` (${e.name})` : ''}${e.title ? `, on-screen: ${e.title}` : ''}: ${e.text}`));
  }
  return lines.join('\n');
}

export type Draft = { scenes: { name: string; template: string; title: string; sub: string; text: string }[]; factChecks: string[] };

/** Reads Claude Code's JSON output and the script inside it. Throws a plain message when it isn't usable. */
export function parseDraft(stdout: string, templates: string[]): Draft {
  let outer: Record<string, unknown>;
  try { outer = JSON.parse(stdout.slice(stdout.indexOf('{'))); } catch { throw new Error('Claude Code did not return a readable answer.'); }
  if (outer.is_error) throw new Error(`Claude Code reported a problem: ${String(outer.result ?? 'unknown').slice(0, 300)}`);
  const text = String(outer.result ?? '').replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/, '');
  const a = text.indexOf('{'), z = text.lastIndexOf('}');
  let j: { scenes?: unknown; factChecks?: unknown };
  try { j = JSON.parse(text.slice(a, z + 1)); } catch { throw new Error('The draft was not in the expected format. Try again.'); }
  if (!Array.isArray(j.scenes) || !j.scenes.length) throw new Error('The draft had no scenes. Try again with more detail.');
  const fallback = templates.includes('Title and bullets') ? 'Title and bullets' : templates[0];
  const scenes = (j.scenes as Record<string, unknown>[]).slice(0, 80).map((x, i) => ({
    name: s(x.name, 80) || `Scene ${i + 1}`, template: templates.includes(s(x.template, 60)) ? s(x.template, 60) : fallback,
    title: s(x.title, 120), sub: s(x.sub, 300), text: s(x.text, 4000),
  })).filter((x) => x.text);
  if (!scenes.length) throw new Error('The draft had no narration. Try again.');
  const factChecks = Array.isArray(j.factChecks) ? (j.factChecks as unknown[]).map((f) => s(f, 200)).filter(Boolean).slice(0, 30) : [];
  return { scenes, factChecks };
}

/** A folder with nothing in it, so Claude Code starts without any project's files or instructions. */
export function draftDir() {
  const d = path.join(os.tmpdir(), 'content-studio-draft');
  fs.mkdirSync(d, { recursive: true });
  return d;
}
