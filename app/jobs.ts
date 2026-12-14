/*
 * The local engine: voicing and rendering jobs started from the app, run one at a time on this machine.
 *   POST /project/api/export          writes a video's script and design to projects/<id>/videos/<video>/
 *   POST /project/api/jobs            queues { type: 'voice' | 'render', ... }
 *   GET  /project/api/jobs            the queue, with progress and the last lines of output
 *   POST /project/api/jobs/cancel?id=  stops a queued or running job
 * Commands are fixed scripts in voice-tools/ and studio/, started without a shell; every id is checked first.
 */
import { spawn, spawnSync, type ChildProcess } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type { Connect } from 'vite';
import type { ServerResponse } from 'node:http';
import { cleanAnimReq, runAnimate, undoScene, type Proc } from './animate';
import { buildPrompt, claudeStatus, cleanBrief, draftDir, findClaude, parseDraft, SYSTEM } from './ai-draft';

const ROOT = path.resolve(__dirname, '..');
const PROJECTS = path.join(ROOT, 'projects');
export const VOICE_TOOLS = path.join(ROOT, 'voice-tools');
const STUDIO = path.join(ROOT, 'studio');
const REMOTION = path.join(STUDIO, 'node_modules', '@remotion', 'cli', 'remotion-cli.js');
export const PYTHON = path.join(VOICE_TOOLS, '.venv-clone', process.platform === 'win32' ? 'Scripts/python.exe' : 'bin/python');
const CLONE_REF = path.join(ROOT, 'voice-samples', 'realvoice-ref.wav');

const ID = /^[a-z0-9][a-z0-9-]{0,63}$/;

export type ToneInfo = { id: string; name: string; type: string; blurb: string; bpm: number };
/** The built-in tones (voice-tools/tones.json), read fresh so edits to the catalog show up without a restart. */
export function loadTones(): { version: number; tones: ToneInfo[] } {
  try {
    const j = JSON.parse(fs.readFileSync(path.join(VOICE_TOOLS, 'tones.json'), 'utf8'));
    return { version: j.version ?? 1, tones: (j.tones ?? []).map((t: ToneInfo) => ({ id: t.id, name: t.name, type: t.type, blurb: t.blurb, bpm: t.bpm })) };
  } catch { return { version: 0, tones: [] }; }
}
const knownTone = (id: unknown) => typeof id === 'string' && loadTones().tones.some((t) => t.id === id);
const SCENE_ID = /^[A-Za-z0-9][A-Za-z0-9_-]{0,63}$/;
const IMAGE = /^[^/\\]+\.(png|jpe?g|webp|gif)$/i;
const AUDIO = /^[^/\\]+\.(mp3|wav|m4a|aac|ogg|flac)$/i;
const KOKORO: Record<string, string> = { michael: 'am_michael', bella: 'af_bella' };
const QUALITIES = ['draft', 'high', 'master'] as const;
type Quality = (typeof QUALITIES)[number];

export type Job = {
  id: string;
  type: 'voice' | 'render' | 'align' | 'compress' | 'draft' | 'animate';
  label: string;
  status: 'queued' | 'running' | 'done' | 'failed' | 'cancelled';
  progress: number;
  step: string;
  log: string[];
  created: number;
  started?: number;
  ended?: number;
  error?: string;
  /** Something that went wrong without stopping the job, such as captions that couldn't be aligned. */
  warning?: string;
  /** What the job was for, so the app can match it to a lesson or video. */
  project?: string;
  video?: string;
  lesson?: string;
  /** The finished file, relative to the project folder. */
  output?: string;
  /** compress: the video that is being made lighter (its /project/files/ URL). */
  source?: string;
  /** draft: set when a batch of drafts was started together. */
  batch?: string;
  /** animate: the single scene a chat turn is about ("scene-05"). */
  scene?: string;
  /** What the app tied the job to, such as a lesson id, so it can find the answer again. */
  ref?: string;
  /** draft: the script Claude wrote; compress: the sizes before and after; animate: which scenes were animated. */
  result?: unknown;
};

type Step = {
  label: string; cmd: string; args: string[]; cwd: string; weight: number; parse?: (line: string, job: Job) => number | undefined;
  /** A failure is noted, not fatal. */ soft?: boolean;
  /** Text sent to the program's stdin. */ input?: string;
  /** Keep the program's stdout and hand it to `after`. */ collect?: boolean;
  /** Environment variables to remove for this program. */ dropEnv?: string[];
  timeoutMs?: number;
  /** Runs in this server instead of starting a program (used by animate). */
  run?: (c: { proc: Proc; cancelled: () => boolean; setStep: (label: string, fraction: number) => void; log: (line: string) => void; result: (r: unknown) => void }) => Promise<void>;
};
type Plan = { job: Job; steps: Step[]; after?: (stdout: string) => void };

const jobs: Job[] = [];
const plans = new Map<string, Plan>();
let running: { id: string; child?: ChildProcess; cancelled?: boolean } | null = null;

const send = (res: ServerResponse, status: number, body: unknown) => {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Cache-Control', 'no-cache');
  res.end(JSON.stringify(body));
};

const readBody = (req: Connect.IncomingMessage, limit = 2 * 1024 * 1024) => new Promise<unknown>((resolve, reject) => {
  const chunks: Buffer[] = [];
  let size = 0;
  req.on('data', (c: Buffer) => { size += c.length; if (size > limit) reject(new Error('Too large')); else chunks.push(c); });
  req.on('end', () => { try { resolve(JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}')); } catch { reject(new Error('Bad JSON')); } });
  req.on('error', reject);
});

const videoDir = (project: string, video: string) => path.join(PROJECTS, project, 'videos', video);
const str = (v: unknown, max = 2000) => (typeof v === 'string' ? v.slice(0, max) : '');

/* ------------------------------------------------------------------ export */

type InScene = { id: string; template: string; title: string; sub: string; text: string; image?: string };

/** Checks and writes video.json, narration.json and pronunciations.json. Returns an error message or undefined. */
function writeExport(body: Record<string, unknown>): string | undefined {
  const project = str(body.project), video = str(body.video);
  if (!ID.test(project) || !ID.test(video)) return 'Unknown project or video.';
  const spec = body.spec as Record<string, unknown> | undefined;
  if (!spec || !Array.isArray(spec.scenes) || !spec.scenes.length || spec.scenes.length > 200) return 'The video needs at least one scene.';
  const assets = path.join(PROJECTS, project, 'assets');
  const scenes: InScene[] = [];
  for (const raw of spec.scenes as Record<string, unknown>[]) {
    const id = str(raw.id, 64);
    if (!SCENE_ID.test(id) || scenes.some((s) => s.id === id)) return `Bad scene id ${id}.`;
    const image = str(raw.image, 200) || undefined;
    if (image && (!IMAGE.test(image) || !fs.existsSync(path.join(assets, image)))) return `Image ${image} isn't in projects/${project}/assets/.`;
    scenes.push({ id, template: str(raw.template, 60), title: str(raw.title, 300), sub: str(raw.sub, 600), text: str(raw.text, 20000), image });
  }
  const logo = str(spec.logo, 200) || undefined;
  const colors = (spec.colors ?? {}) as Record<string, unknown>;
  const hex = (v: unknown, d: string) => (typeof v === 'string' && /^#[0-9a-fA-F]{6}$/.test(v) ? v : d);
  const cap = (spec.captions ?? {}) as Record<string, unknown>;
  const sceneIds = new Set(scenes.map((x) => x.id));
  const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(7200, Math.max(0, v)) : undefined);
  const lines = Array.isArray(cap.lines) ? (cap.lines as Record<string, unknown>[]).slice(0, 5000).flatMap((x) => {
    const from = num(x.from), to = num(x.to);
    return sceneIds.has(x.scene as string) && from !== undefined && to !== undefined && typeof x.text === 'string' ? [{ scene: x.scene, text: x.text.slice(0, 300), from, to: Math.max(to, from + 0.2) }] : [];
  }) : undefined;
  const mu = (spec.music ?? undefined) as Record<string, unknown> | undefined;
  const musicFile = mu ? path.basename(str(mu.file, 200)) : '';
  const level = { volume: Math.min(100, Math.max(0, Number(mu?.volume) || 0)), duck: mu?.duck !== false };
  const music = mu && knownTone(mu.tone) ? { tone: mu.tone as string, ...level }
    : mu && AUDIO.test(musicFile) && fs.existsSync(path.join(PROJECTS, project, 'music', musicFile)) ? { file: musicFile, ...level } : undefined;
  const clean = {
    id: video, project: str(spec.project, 200), kind: spec.kind === 'course' ? 'course' : 'brand', title: str(spec.title, 300),
    format: ['16:9', '9:16', '1:1'].includes(spec.format as string) ? spec.format : '16:9',
    colors: { ground: hex(colors.ground, '#070A2E'), primary: hex(colors.primary, '#0E13AF'), accent: hex(colors.accent, '#FFC20E'), secondary: hex(colors.secondary, '#5A5FD6') },
    logo: logo && IMAGE.test(logo) && fs.existsSync(path.join(assets, logo)) ? logo : undefined,
    mark: str(spec.mark, 4) || 'CS', cta: str(spec.cta, 200) || undefined, website: str(spec.website, 200) || undefined,
    captions: {
      show: !!cap.show, maxChars: Math.min(80, Math.max(16, Number(cap.maxChars) || 42)), size: Math.min(60, Math.max(12, Number(cap.size) || 24)),
      position: ['Lower safe zone', 'Center', 'Top'].includes(cap.position as string) ? cap.position : 'Lower safe zone',
      lines,
    },
    music,
    scenes,
  };
  const pron: Record<string, string> = {};
  for (const [k, v] of Object.entries((body.pronunciations ?? {}) as Record<string, unknown>)) if (typeof v === 'string' && k.length < 100) pron[k] = v.slice(0, 200);
  const dir = videoDir(project, video);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'video.json'), JSON.stringify(clean, null, 2));
  // The voice tools read narration.json: scenes with words only.
  fs.writeFileSync(path.join(dir, 'narration.json'), JSON.stringify(scenes.filter((s) => s.text.trim()).map((s) => ({ id: s.id, title: s.title || s.id, segments: [s.text.trim()] })), null, 2));
  fs.writeFileSync(path.join(dir, 'pronunciations.json'), JSON.stringify(pron, null, 2));
  return undefined;
}

/* ------------------------------------------------------------------ jobs */

const newJob = (type: Job['type'], label: string, extra: Partial<Job>): Job => ({
  id: Math.random().toString(36).slice(2, 10), type, label, status: 'queued', progress: 0, step: 'Waiting', log: [], created: Date.now(), ...extra,
});

const fraction = (re: RegExp) => (line: string) => { const m = re.exec(line); return m ? Number(m[1]) / Math.max(1, Number(m[2])) : undefined; };
const remotionParse = (line: string, job: Job) => {
  const r = fraction(/Rendered (\d+)\/(\d+)/)(line);
  if (r !== undefined) { job.step = 'Rendering frames'; return r * 0.85; }
  const e = fraction(/Encoded (\d+)\/(\d+)/)(line);
  if (e !== undefined) { job.step = 'Encoding'; return 0.85 + e * 0.15; }
  if (/Bundl/i.test(line)) job.step = 'Bundling';
  if (/Levelling music/i.test(line)) job.step = 'Levelling music';
  if (/Composing music/i.test(line)) job.step = 'Composing music';
  return undefined;
};

/** Finds when each word is spoken: narration.json and clips in `dir`'s voiceover/ (or the lesson's), result in align.json. */
function alignStep(dir: string, out: string, ids: string[], weight: number, clips = path.join(dir, 'voiceover')): Step {
  let done = 0;
  return {
    label: 'Aligning captions to the voice', cmd: PYTHON, cwd: VOICE_TOOLS, weight, soft: true,
    args: ['align_captions.py', '--narration', path.join(dir, 'narration.json'), '--clips', clips, '--out', path.join(out, 'align.json'), '--pron', path.join(dir, 'pronunciations.json'), ...ids],
    parse: (line, job) => {
      if (!/ \[aligned\] /.test(line)) return undefined;
      done += 1;
      job.step = `Aligned ${done} clip${done === 1 ? '' : 's'}`;
      let total = ids.length;
      if (!total) { try { total = (JSON.parse(fs.readFileSync(path.join(dir, 'narration.json'), 'utf8')) as { segments: unknown[] }[]).reduce((a, x) => a + x.segments.length, 0); } catch { total = 0; } }
      return Math.min(0.95, done / Math.max(1, total));
    },
  };
}

function alignPlan(body: Record<string, unknown>): Plan | string {
  if (!fs.existsSync(PYTHON)) return 'The speech tools are not installed (voice-tools/.venv-clone).';
  const scenes = Array.isArray(body.scenes) ? (body.scenes as unknown[]).map((x) => str(x, 64)).filter((x) => SCENE_ID.test(x)) : [];
  const lesson = str(body.lesson);
  if (lesson) {
    if (!/^\d+\.\d+$/.test(lesson)) return 'Unknown lesson.';
    const dir = path.join(STUDIO, 'src', `lesson-${lesson.replace('.', '-')}`);
    if (!fs.existsSync(path.join(dir, 'narration.json'))) return 'Unknown lesson.';
    const job = newJob('align', str(body.label, 200) || `Align captions for lesson ${lesson}`, { lesson });
    return { job, steps: [{ ...alignStep(dir, dir, scenes, 1, path.join(STUDIO, 'public', 'voiceover', lesson)), soft: false }] };
  }
  const project = str(body.project), video = str(body.video);
  if (!ID.test(project) || !ID.test(video)) return 'Unknown project or video.';
  const dir = videoDir(project, video);
  if (!fs.existsSync(path.join(dir, 'narration.json')) || !fs.existsSync(path.join(dir, 'voiceover'))) return 'Voice the video first.';
  const job = newJob('align', str(body.label, 200) || `Align captions for ${video}`, { project, video });
  return { job, steps: [{ ...alignStep(dir, dir, scenes, 1), soft: false }] };
}

function voicePlan(body: Record<string, unknown>): Plan | string {
  if (str(body.lesson)) return studioVoicePlan(body);
  const project = str(body.project), video = str(body.video), voice = str(body.voice);
  if (!ID.test(project) || !ID.test(video)) return 'Unknown project or video.';
  const dir = videoDir(project, video);
  const narrationPath = path.join(dir, 'narration.json');
  if (!fs.existsSync(narrationPath)) return 'Export the video first.';
  const narration = JSON.parse(fs.readFileSync(narrationPath, 'utf8')) as { id: string; segments: string[] }[];
  const wanted = Array.isArray(body.scenes) ? (body.scenes as unknown[]).map((x) => str(x, 64)).filter((x) => SCENE_ID.test(x)) : [];
  const scenes = narration.filter((s) => !wanted.length || wanted.includes(s.id));
  if (!scenes.length) return 'No scenes with narration to voice.';
  const ids = scenes.map((s) => s.id);
  let tool: Step;
  const counter = (line: string, job: Job) => {
    const m = /^([A-Za-z0-9_-]+) \[/.exec(line.trim());
    if (!m || !ids.includes(m[1])) return undefined;
    const done = job.log.filter((l) => ids.some((id) => l.trim().startsWith(`${id} [`))).length;
    job.step = `Voiced ${done} of ${ids.length} scenes`;
    return done / ids.length;
  };
  if (voice === 'clone') {
    if (!fs.existsSync(PYTHON)) return 'The voice-cloning tools are not installed (voice-tools/.venv-clone).';
    if (!fs.existsSync(CLONE_REF)) return 'Record a reference voice first: voice-samples/realvoice-ref.wav is missing.';
    tool = { label: 'Cloning your voice', cmd: PYTHON, args: ['clone_tts.py', video, CLONE_REF, '--lesson-dir', dir, ...ids], cwd: VOICE_TOOLS, weight: 0.92, parse: counter };
  } else if (KOKORO[voice]) {
    tool = { label: 'Voicing with Kokoro', cmd: process.execPath, args: ['kokoro-tts.mjs', video, KOKORO[voice], '--lesson-dir', dir, ...ids], cwd: VOICE_TOOLS, weight: 0.92, parse: counter };
  } else return 'Unknown voice.';
  const job = newJob('voice', str(body.label, 200) || `Voice ${video}`, { project, video });
  const texts = Object.fromEntries(scenes.map((s) => [s.id, s.segments.join(' ')]));
  const stamp = stampNow();
  const backup = backupStep(path.join(dir, 'voiceover'), ids, [path.join(dir, 'durations.json'), path.join(dir, 'align.json'), path.join(dir, 'voiced.json')], path.join(dir, 'voiceover-backups', stamp), `projects/${project}/videos/${video}/voiceover-backups/${stamp}`);
  return {
    job,
    steps: [
      ...(backup ? [backup] : []),
      { ...tool, weight: 0.8 },
      { label: 'Levelling loudness', cmd: process.execPath, args: ['level-clips.mjs', path.join(dir, 'voiceover'), ...ids], cwd: VOICE_TOOLS, weight: 0.05 },
      // Captions follow the voice because the app knows when each word is spoken. If this fails, the captions are estimated.
      ...(fs.existsSync(PYTHON) ? [alignStep(dir, dir, ids, 0.15)] : []),
    ],
    // Remember which words each clip says, so the app can tell when the script changes afterwards.
    after: () => {
      const p = path.join(dir, 'voiced.json');
      const old = fs.existsSync(p) ? JSON.parse(fs.readFileSync(p, 'utf8')) : {};
      fs.writeFileSync(p, JSON.stringify({ ...old, ...texts }, null, 2));
    },
  };
}

const QUALITY_FLAGS: Record<Quality, string[]> = {
  draft: ['--scale=0.5', '--crf=28'],
  high: ['--crf=18'],
  master: ['--scale=2', '--codec=prores', '--prores-profile=hq'],
};

function renderPlan(body: Record<string, unknown>): Plan | string {
  const quality = str(body.quality) as Quality;
  if (!QUALITIES.includes(quality)) return 'Unknown quality.';
  const composition = str(body.composition);
  if (composition) {
    // A course lesson built in studio/src (Lesson-1-1): writes a new file in out/, never replacing one.
    const lesson = str(body.lesson);
    if (!/^Lesson-\d+-\d+$/.test(composition) || !/^\d+\.\d+$/.test(lesson)) return 'Unknown lesson.';
    const stamp = new Date().toISOString().slice(0, 16).replace(/[-:]/g, '').replace('T', '-');
    const file = `lesson-${lesson}-${stamp}${quality === 'high' ? '' : `-${quality}`}.${quality === 'master' ? 'mov' : 'mp4'}`;
    const job = newJob('render', str(body.label, 200) || `Render lesson ${lesson}`, { lesson, output: `out/${file}` });
    const steps: Step[] = [];
    const flags = [...QUALITY_FLAGS[quality]];
    const mu = (body.music ?? undefined) as Record<string, unknown> | undefined;
    const mp = str(mu?.project), mf = path.basename(str(mu?.file, 200));
    const seconds = Math.min(3 * 3600, Math.max(2, Number(body.seconds) || 0));
    const song = mu && ID.test(mp) && AUDIO.test(mf) && fs.existsSync(path.join(PROJECTS, mp, 'music', mf)) ? path.join(PROJECTS, mp, 'music', mf) : undefined;
    const tone = mu && knownTone(mu.tone) && Number(body.seconds) > 0 ? (mu.tone as string) : undefined;
    if (song || tone) {
      // The music is levelled into studio/public/music/ and handed to the lesson as a prop.
      const bed = `music/lesson-${lesson}-bed.wav`;
      const props = path.join(os.tmpdir(), `content-studio-props-${job.id}.json`);
      fs.writeFileSync(props, JSON.stringify({ music: { src: bed, volume: Math.min(100, Math.max(0, Number(mu!.volume) || 0)) / 100, duck: mu!.duck !== false } }));
      let source = song!;
      if (tone) {
        // A built-in tone is composed to the lesson's length first.
        source = path.join(os.tmpdir(), `content-studio-tone-${job.id}.wav`);
        steps.push({ label: 'Composing music', cmd: process.execPath, args: [path.join(STUDIO, 'scripts', 'make-tone.mjs'), tone, seconds.toFixed(2), source], cwd: STUDIO, weight: 0.05 });
      }
      steps.push({ label: 'Levelling music', cmd: process.execPath, args: [path.join(STUDIO, 'scripts', 'level-music.mjs'), source, path.join(STUDIO, 'public', bed)], cwd: STUDIO, weight: 0.03 });
      flags.push(`--props=${props}`);
    }
    const compact = quality !== 'master' && str(body.compact) in COMPACT ? (str(body.compact) as CompactPreset) : undefined;
    const lighter = compact ? compressStep(path.join(ROOT, 'out', file), lighterName(path.join(ROOT, 'out', file), compact), compact, 0.12) : undefined;
    steps.push({ label: 'Rendering', cmd: process.execPath, args: [REMOTION, 'render', 'src/index.ts', composition, path.join(ROOT, 'out', file), ...flags], cwd: STUDIO, weight: 1 - steps.reduce((a, x) => a + x.weight, 0) - (lighter?.step.weight ?? 0), parse: remotionParse });
    if (lighter) steps.push(lighter.step);
    return { job, steps, after: lighter ? () => lighter.finish(job) : undefined };
  }
  const project = str(body.project), video = str(body.video);
  if (!ID.test(project) || !ID.test(video)) return 'Unknown project or video.';
  if (!fs.existsSync(path.join(videoDir(project, video), 'video.json'))) return 'Export the video first.';
  const ext = quality === 'master' ? 'mov' : 'mp4';
  const job = newJob('render', str(body.label, 200) || `Render ${video}`, { project, video, output: `out/${video}${quality === 'high' ? '' : `-${quality}`}.${ext}` });
  const compact = quality !== 'master' && str(body.compact) in COMPACT ? (str(body.compact) as CompactPreset) : undefined;
  const made = path.join(PROJECTS, project, 'out', `${video}${quality === 'high' ? '' : `-${quality}`}.mp4`);
  const lighter = compact ? compressStep(made, lighterName(made, compact), compact, 0.12) : undefined;
  return {
    job, after: lighter ? () => lighter.finish(job) : undefined,
    steps: [{ label: 'Rendering', cmd: process.execPath, args: [path.join(STUDIO, 'scripts', 'render-project.mjs'), project, video, '--quality', quality], cwd: STUDIO, weight: 1 - (lighter?.step.weight ?? 0), parse: remotionParse }, ...(lighter ? [lighter.step] : [])],
  };
}

/* ------------------------------------------------------------------ lighter videos */

export const COMPACT = {
  // H.264 stays playable everywhere (phones, browsers, social uploads). Flat graphics compress well with -tune animation.
  light: { crf: '24', audio: '112k', suffix: 'light', note: 'About half the size. The picture is visually the same as the original.' },
  smallest: { crf: '28', audio: '80k', suffix: 'smallest', note: 'Smaller still. Very slightly softer on fine detail.' },
} as const;
type CompactPreset = keyof typeof COMPACT;

/** Length in seconds of an .mp4, read from its header (0 if unreadable), so progress doesn't depend on ffmpeg's text. */
function mp4Seconds(file: string): number {
  let fd = -1;
  try {
    fd = fs.openSync(file, 'r');
    const size = fs.fstatSync(fd).size, head = Buffer.alloc(16);
    const find = (start: number, end: number, name: string): [number, number] | undefined => {
      for (let o = start; o + 8 <= end;) {
        fs.readSync(fd, head, 0, 16, o);
        let len = head.readUInt32BE(0), hdr = 8;
        if (len === 1) { len = Number(head.readBigUInt64BE(8)); hdr = 16; } else if (len === 0) len = end - o;
        if (len < hdr) return undefined;
        if (head.toString('latin1', 4, 8) === name) return [o + hdr, o + len];
        o += len;
      }
      return undefined;
    };
    const moov = find(0, size, 'moov');
    const mvhd = moov && find(moov[0], moov[1], 'mvhd');
    if (!mvhd) return 0;
    const b = Buffer.alloc(32);
    fs.readSync(fd, b, 0, 32, mvhd[0]);
    return b[0] === 1 ? Number(b.readBigUInt64BE(24)) / b.readUInt32BE(20) : b.readUInt32BE(16) / b.readUInt32BE(12);
  } catch { return 0; } finally { if (fd >= 0) fs.closeSync(fd); }
}

/** ffmpeg (the copy bundled with Remotion) re-encodes a finished video to `to`, which is renamed into place only when it succeeds. */
function compressStep(from: string, to: string, preset: CompactPreset, weight: number): { step: Step; finish: (job: Job) => void } {
  const c = COMPACT[preset];
  const part = `${to}.part.mp4`;
  let total = mp4Seconds(from);
  return {
    step: {
      label: 'Making it lighter', cmd: process.execPath, cwd: STUDIO, weight,
      args: [REMOTION, 'ffmpeg', '-hide_banner', '-y', '-i', from, '-c:v', 'libx264', '-preset', 'slow', '-crf', c.crf, '-tune', 'animation', '-pix_fmt', 'yuv420p',
        '-c:a', 'aac', '-b:a', c.audio, '-movflags', '+faststart', part],
      parse: (line) => {
        const d = /Duration: (\d+):(\d+):(\d+(?:\.\d+)?)/.exec(line);
        if (d) total = Number(d[1]) * 3600 + Number(d[2]) * 60 + Number(d[3]);
        const t = /time=(\d+):(\d+):(\d+(?:\.\d+)?)/.exec(line);
        return t && total ? (Number(t[1]) * 3600 + Number(t[2]) * 60 + Number(t[3])) / total : undefined;
      },
    },
    finish: (job) => {
      fs.renameSync(part, to);
      job.result = { before: fs.statSync(from).size, after: fs.statSync(to).size, preset };
    },
  };
}

/** The video behind a /project/files/ URL, only when it is a finished .mp4 in out/ or projects/<id>/out/. */
function finishedVideo(url: string): { file: string; project?: string } | undefined {
  const m = /^\/project\/files\/(out|projects)\/(.+)$/.exec(decodeURIComponent(url.split('?')[0]));
  if (!m) return undefined;
  const root = m[1] === 'out' ? path.join(ROOT, 'out') : PROJECTS;
  const file = path.resolve(root, m[2]);
  if (!file.startsWith(root + path.sep) || !/\.mp4$/i.test(file) || !fs.existsSync(file)) return undefined;
  const rel = path.relative(root, file).split(path.sep);
  if (m[1] === 'projects' && !(rel.length === 3 && rel[1] === 'out' && ID.test(rel[0]))) return undefined;
  return { file, project: m[1] === 'projects' ? rel[0] : undefined };
}

const lighterName = (file: string, preset: CompactPreset) => path.join(path.dirname(file), `${path.basename(file, '.mp4').replace(/-(light|smallest)$/, '')}-${COMPACT[preset].suffix}.mp4`);

function compressPlan(body: Record<string, unknown>): Plan | string {
  const preset = str(body.preset) as CompactPreset;
  if (!(preset in COMPACT)) return 'Unknown preset.';
  const src = finishedVideo(str(body.url, 600));
  if (!src) return 'That video is gone.';
  const to = lighterName(src.file, preset);
  const { step, finish } = compressStep(src.file, to, preset, 1);
  const job = newJob('compress', str(body.label, 200) || `Make ${path.basename(src.file)} lighter`, { project: src.project, source: str(body.url, 600), output: `out/${path.basename(to)}` });
  return { job, steps: [step], after: () => finish(job) };
}

/* ------------------------------------------------------------------ script drafts (Claude Code) */

function animatePlan(body: Record<string, unknown>): Plan | string {
  const req = cleanAnimReq((body.req ?? {}) as Record<string, unknown>);
  if (typeof req === 'string') return req;
  const claude = findClaude();
  if (!claude) return 'Claude Code is not installed. Install the Claude Code extension in VS Code (or the command-line tool), sign in, then try again.';
  if (!fs.existsSync(REMOTION)) return 'The studio is not installed (studio/node_modules).';
  const job = newJob('animate', str(body.label, 200) || `Animate lesson ${req.number}`, { ref: str(body.ref, 120), lesson: req.number, scene: req.mode === 'scenes' && req.only.length === 1 ? req.only[0] : undefined });
  return {
    job,
    steps: [{
      label: 'Animating', cmd: '', args: [], cwd: STUDIO, weight: 1,
      run: (c) => runAnimate({ proc: c.proc, cancelled: c.cancelled, step: c.setStep, log: c.log, result: c.result, node: process.execPath, claude: claude.file, studio: STUDIO, root: ROOT }, req),
    }],
  };
}

/** A step that copies the audio about to be replaced (and its timing files) to a new folder, so the old voice can be put back. */
function backupStep(srcDir: string, names: string[], extra: string[], dest: string, shown: string): Step | undefined {
  const have = names.filter((n) => fs.existsSync(path.join(srcDir, `${n}.wav`)));
  if (!have.length) return undefined;
  return {
    label: 'Saving the current audio', cmd: '', args: [], cwd: STUDIO, weight: 0,
    run: async (c) => {
      fs.mkdirSync(dest, { recursive: true });
      for (const n of have) fs.copyFileSync(path.join(srcDir, `${n}.wav`), path.join(dest, `${n}.wav`));
      for (const f of extra) if (fs.existsSync(f)) fs.copyFileSync(f, path.join(dest, path.basename(f)));
      c.log(`Saved ${have.length} clip${have.length === 1 ? '' : 's'} to ${shown}`);
      c.result({ backup: shown, clips: have.length });
    },
  };
}
const stampNow = () => new Date().toISOString().replace(/[-:T]/g, '').slice(0, 12);

/** Voices the scenes of a lesson built in studio/src. Scenes that already have audio are only redone when `replace` is set, and then the old audio is saved first. */
function studioVoicePlan(body: Record<string, unknown>): Plan | string {
  const number = str(body.lesson), voice = str(body.voice);
  if (!/^\d+\.\d+$/.test(number)) return 'Unknown lesson.';
  const dir = path.join(STUDIO, 'src', `lesson-${number.replace('.', '-')}`);
  const clips = path.join(STUDIO, 'public', 'voiceover', number);
  if (!fs.existsSync(path.join(dir, 'narration.json'))) return 'Unknown lesson.';
  const narration = JSON.parse(fs.readFileSync(path.join(dir, 'narration.json'), 'utf8')) as { id: string; segments: string[] }[];
  const wanted = Array.isArray(body.scenes) ? (body.scenes as unknown[]).map((x) => str(x, 64)).filter((x) => SCENE_ID.test(x)) : [];
  const keysOf = (n: { id: string; segments: string[] }) => (n.segments.length > 1 ? n.segments.map((_, i) => `${n.id}-${i}`) : [n.id]);
  const replace = body.replace === true;
  const todo = narration.filter((n) => (!wanted.length || wanted.includes(n.id)) && (replace || !keysOf(n).every((k) => fs.existsSync(path.join(clips, `${k}.wav`)))));
  if (!todo.length) return replace ? 'No scenes to voice.' : 'Every scene of this lesson already has its voice. Choose "Re-voice" to replace it with another voice; the current audio is saved first.';
  const ids = todo.map((n) => n.id);
  const keys = todo.flatMap(keysOf);
  const counter = (line: string, job: Job) => {
    const m = /^([A-Za-z0-9_-]+) \[/.exec(line.trim());
    if (!m || !keys.includes(m[1])) return undefined;
    const done = job.log.filter((l) => keys.some((k) => l.trim().startsWith(`${k} [`))).length;
    job.step = `Voiced ${done} of ${keys.length} clips`;
    return done / keys.length;
  };
  let tool: Step;
  if (voice === 'clone') {
    if (!fs.existsSync(PYTHON)) return 'The voice-cloning tools are not installed (voice-tools/.venv-clone).';
    if (!fs.existsSync(CLONE_REF)) return 'Record a reference voice first: voice-samples/realvoice-ref.wav is missing.';
    tool = { label: 'Cloning your voice', cmd: PYTHON, args: ['clone_tts.py', number, CLONE_REF, ...ids], cwd: VOICE_TOOLS, weight: 0.8, parse: counter };
  } else if (KOKORO[voice]) {
    tool = { label: 'Voicing with Kokoro', cmd: process.execPath, args: ['kokoro-tts.mjs', number, KOKORO[voice], ...ids], cwd: VOICE_TOOLS, weight: 0.8, parse: counter };
  } else return 'Unknown voice.';
  const job = newJob('voice', str(body.label, 200) || `Voice lesson ${number}`, { lesson: number, ref: str(body.ref, 120) || undefined });
  const stamp = stampNow();
  const backup = replace ? backupStep(clips, keys, [path.join(dir, 'durations.json'), path.join(dir, 'align.json')], path.join(ROOT, 'voiceover-sets', `${number}-replaced-${stamp}`), `voiceover-sets/${number}-replaced-${stamp}`) : undefined;
  return {
    job,
    steps: [
      ...(backup ? [backup] : []),
      tool,
      { label: 'Levelling loudness', cmd: process.execPath, args: ['level-clips.mjs', clips, ...keys], cwd: VOICE_TOOLS, weight: 0.05 },
      ...(fs.existsSync(PYTHON) ? [alignStep(dir, dir, ids, 0.15, clips)] : []),
    ],
  };
}

/** The author's notes for a lesson, from projects/<course>/lesson-notes.json. */
function lessonNotes(course: string, number: string): string | undefined {
  if (!course || !number) return undefined;
  try {
    const j = JSON.parse(fs.readFileSync(path.join(PROJECTS, course, 'lesson-notes.json'), 'utf8')) as { lessons?: Record<string, { notes?: string }> };
    return j.lessons?.[number]?.notes?.slice(0, 20_000);
  } catch { return undefined; }
}

/** Saves a draft as a script file in the project's format (scenes with On screen and Narration), without overwriting any file. */
function saveScript(brief: ReturnType<typeof cleanBrief> & object, draft: { scenes: { name: string; template: string; title: string; sub: string; text: string }[]; factChecks: string[] }) {
  if (typeof brief === 'string' || !brief.course || !fs.existsSync(path.join(PROJECTS, brief.course))) return;
  const dir = path.join(PROJECTS, brief.course, 'scripts');
  fs.mkdirSync(dir, { recursive: true });
  const slug = brief.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60) || 'script';
  const base = `${brief.number ? `${brief.number}-` : ''}${slug}`;
  let name = `${base}.md`;
  for (let n = 2; fs.existsSync(path.join(dir, name)); n++) name = `${base}-v${n}.md`;
  const words = draft.scenes.reduce((a, x) => a + x.text.split(/\s+/).filter(Boolean).length, 0);
  const md = [
    `# ${brief.number ? `Video ${brief.number}: ` : ''}${brief.title}`, '',
    `**AI draft, not yet reviewed.** Written by Claude from the lesson notes. About ${words} words, roughly ${Math.max(1, Math.round(words / 150))} minutes at a calm teaching pace.`, '', '---', '',
    ...draft.scenes.flatMap((x, i) => [`## Scene ${i + 1}: ${x.name}`, '', `**On screen:** ${[x.template, x.title, x.sub].filter(Boolean).join(' · ')}`, '', '**Narration:**', x.text, '']),
    ...(draft.factChecks.length ? ['---', '', '## Check before voicing', '', ...draft.factChecks.map((f) => `- ${f}`), ''] : []),
  ].join('\n');
  fs.writeFileSync(path.join(dir, name), md);
}

function draftPlan(body: Record<string, unknown>): Plan | string {
  const brief = cleanBrief((body.brief ?? {}) as Record<string, unknown>);
  if (typeof brief === 'string') return brief;
  const claude = findClaude();
  if (!claude) return 'Claude Code is not installed. Install the Claude Code extension in VS Code (or the command-line tool), sign in, then try again.';
  const job = newJob('draft', str(body.label, 200) || `Draft script: ${brief.title || 'video'}`, { ref: str(body.ref, 120), batch: str(body.batch, 60) || undefined });
  return {
    job,
    steps: [{
      label: 'Claude is writing', cmd: claude.file, cwd: draftDir(), weight: 1, collect: true, input: buildPrompt(brief, lessonNotes(brief.course, brief.number)), timeoutMs: 8 * 60_000,
      // Text in, text out: no tools, nothing saved, and never billed to an API key.
      args: ['-p', '--tools', '', '--no-session-persistence', '--output-format', 'json', '--system-prompt', SYSTEM],
      dropEnv: ['ANTHROPIC_API_KEY', 'ANTHROPIC_AUTH_TOKEN'],
    }],
    after: (out) => {
      const draft = parseDraft(out, brief.templates);
      job.result = draft;
      try { saveScript(brief, draft); } catch { /* the draft is still in the app */ }
    },
  };
}

function kill(child: ChildProcess) {
  if (!child.pid) return;
  // Renders start Chrome and ffmpeg: stop the whole tree.
  // Full path: the dev server's PATH may not include System32.
  if (process.platform === 'win32') {
    const r = spawnSync(path.join(process.env.SystemRoot ?? 'C:\\Windows', 'System32', 'taskkill.exe'), ['/pid', String(child.pid), '/T', '/F'], { stdio: 'ignore', windowsHide: true });
    if (r.status !== 0) child.kill();
  } else child.kill('SIGTERM');
}

async function runNext() {
  if (running) return;
  // Drafts are low priority: a render, voicing or compression that was queued later still goes first. A running job is never interrupted.
  const low = (j: Job) => j.type === 'draft' || j.type === 'animate';
  const job = jobs.find((j) => j.status === 'queued' && !low(j)) ?? jobs.find((j) => j.status === 'queued');
  if (!job) return;
  const plan = plans.get(job.id)!;
  running = { id: job.id };
  job.status = 'running';
  job.started = Date.now();
  let base = 0;
  let collected = '';
  try {
    for (const step of plan.steps) {
      job.step = step.label;
      if (step.run) {
        const proc: Proc = (cmd, args, o = {}) => new Promise((resolve) => {
          const env: NodeJS.ProcessEnv = { ...process.env, FORCE_COLOR: '0' };
          for (const k of o.dropEnv ?? []) delete env[k];
          const child = spawn(cmd, args, { cwd: o.cwd, shell: false, windowsHide: true, env });
          running!.child = child;
          let out = '', err = '';
          const timer = o.timeoutMs ? setTimeout(() => kill(child), o.timeoutMs) : undefined;
          child.stdin.on('error', () => undefined);
          child.stdin.end(o.input ?? '');
          child.stdout.on('data', (d: Buffer) => { if (out.length < 4_000_000) out += d.toString('utf8'); });
          child.stderr.on('data', (d: Buffer) => { if (err.length < 1_000_000) err += d.toString('utf8'); });
          child.on('error', (e) => { err += String(e); resolve({ code: -1, stdout: out, stderr: err }); });
          child.on('close', (c) => { if (timer) clearTimeout(timer); resolve({ code: c ?? -1, stdout: out, stderr: err }); });
        });
        const startBase = base;
        await step.run({
          proc, cancelled: () => !!running?.cancelled,
          setStep: (label, f) => { job.step = label; job.progress = Math.min(0.99, startBase + step.weight * f); },
          log: (line) => { job.log.push(line); if (job.log.length > 200) job.log.splice(0, 1); },
          result: (r) => { job.result = r; },
        });
        if (running?.cancelled) throw new Error('cancelled');
        base += step.weight;
        job.progress = Math.min(0.99, base);
        continue;
      }
      const code = await new Promise<number>((resolve) => {
        const env: NodeJS.ProcessEnv = { ...process.env, FORCE_COLOR: '0' };
        for (const k of step.dropEnv ?? []) delete env[k];
        const child = spawn(step.cmd, step.args, { cwd: step.cwd, shell: false, windowsHide: true, env });
        running!.child = child;
        child.stdin.on('error', () => undefined);
        child.stdin.end(step.input ?? '');
        const timer = step.timeoutMs ? setTimeout(() => { job.log.push(`Stopped after ${Math.round(step.timeoutMs! / 1000)} s.`); kill(child); }, step.timeoutMs) : undefined;
        const onData = (d: Buffer) => {
          for (const raw of d.toString('utf8').split(/[\r\n]+/)) {
            const line = raw.replace(/\x1b\[[0-9;]*m/g, '').trim();
            if (!line) continue;
            job.log.push(line);
            if (job.log.length > 200) job.log.splice(0, job.log.length - 200);
            const f = step.parse?.(line, job);
            if (f !== undefined) job.progress = Math.min(0.99, base + step.weight * Math.min(1, f));
          }
        };
        child.stdout.on('data', (d: Buffer) => { if (step.collect && collected.length < 2_000_000) collected += d.toString('utf8'); if (!step.collect) onData(d); });
        child.stderr.on('data', onData);
        child.on('error', (e) => { job.log.push(String(e)); resolve(-1); });
        child.on('close', (c) => { if (timer) clearTimeout(timer); resolve(c ?? -1); });
      });
      if (running?.cancelled) throw new Error('cancelled');
      if (code !== 0) {
        if (!step.soft) throw new Error(`${step.label} failed (exit ${code}). ${job.log.slice(-3).join(' ')}`);
        job.warning = `${step.label} didn't finish, so captions will use estimated timing. ${job.log.slice(-2).join(' ')}`.slice(0, 400);
      }
      base += step.weight;
      job.progress = Math.min(0.99, base);
    }
    plan.after?.(collected);
    job.status = 'done';
    job.progress = 1;
    job.step = 'Done';
  } catch (e) {
    const cancelled = running?.cancelled;
    job.status = cancelled ? 'cancelled' : 'failed';
    job.step = cancelled ? 'Cancelled' : 'Failed';
    if (!cancelled) job.error = (e as Error).message.slice(0, 600);
  } finally {
    job.ended = Date.now();
    plans.delete(job.id);
    running = null;
    // Keep the 150 most recent finished jobs (a batch of drafts can be 34 jobs whose answers the app still has to pick up).
    const finished = jobs.filter((j) => j.status !== 'queued' && j.status !== 'running');
    for (const old of finished.slice(0, Math.max(0, finished.length - 150))) jobs.splice(jobs.indexOf(old), 1);
    void runNext();
  }
}

/** Handles /project/api/export and /project/api/jobs*. Returns false for other URLs. */
export function jobsApi(req: Connect.IncomingMessage, res: ServerResponse, url: string, query: URLSearchParams): boolean {
  if (url === '/project/api/claude' && req.method === 'GET') { send(res, 200, claudeStatus(query.get('refresh') === '1')); return true; }
  if (url !== '/project/api/export' && url !== '/project/api/animate/undo' && !url.startsWith('/project/api/jobs')) return false;
  if (url === '/project/api/jobs' && req.method === 'GET') { send(res, 200, jobs); return true; }
  // Other web pages can't send a custom header here without a CORS preflight, so they can't start jobs.
  if (req.method !== 'POST' || req.headers['x-content-studio'] !== '1') { send(res, 405, { error: 'POST with x-content-studio: 1' }); return true; }
  if (url === '/project/api/animate/undo') {
    readBody(req).then((raw) => {
      const b = (raw ?? {}) as Record<string, unknown>;
      const err = running?.id && jobs.some((j) => j.id === running!.id && j.type === 'animate' && j.lesson === str(b.number, 12)) ? 'Wait for the current animation job to finish.' : undoScene(STUDIO, str(b.number, 12), str(b.scene, 12));
      send(res, err ? 400 : 200, err ? { error: err } : { ok: true });
    }).catch((e: Error) => send(res, 400, { error: e.message }));
    return true;
  }
  if (url === '/project/api/jobs/cancel') {
    const job = jobs.find((j) => j.id === query.get('id'));
    if (!job) { send(res, 404, { error: 'No such job' }); return true; }
    if (job.status === 'queued') { job.status = 'cancelled'; job.step = 'Cancelled'; job.ended = Date.now(); plans.delete(job.id); }
    else if (job.status === 'running' && running?.id === job.id) { running.cancelled = true; if (running.child) kill(running.child); }
    send(res, 200, job);
    return true;
  }
  readBody(req).then((raw) => {
    const body = (raw ?? {}) as Record<string, unknown>;
    if (url === '/project/api/export') {
      const err = writeExport(body);
      send(res, err ? 400 : 200, err ? { error: err } : { ok: true });
      return;
    }
    if (url !== '/project/api/jobs') { send(res, 404, { error: 'Not found' }); return; }
    const plan = body.type === 'voice' ? voicePlan(body) : body.type === 'render' ? renderPlan(body) : body.type === 'align' ? alignPlan(body)
      : body.type === 'compress' ? compressPlan(body) : body.type === 'draft' ? draftPlan(body) : body.type === 'animate' ? animatePlan(body) : 'Unknown job type.';
    if (typeof plan === 'string') { send(res, 400, { error: plan }); return; }
    jobs.push(plan.job);
    plans.set(plan.job.id, plan);
    send(res, 201, plan.job);
    void runNext();
  }).catch((e: Error) => send(res, 400, { error: e.message }));
  return true;
}
