import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { COURSE_NAME, OUTLINE } from './course';
import { exportLines } from './captions';

/* ------------------------------------------------------------------ types */

export type VideoType = 'Explainer' | 'Ad' | 'Social' | 'Product';
export const VIDEO_TYPES: VideoType[] = ['Explainer', 'Ad', 'Social', 'Product'];
/** A course teaches in modules and lessons; a brand project makes campaigns of videos from product images. */
export type ProjectKind = 'course' | 'brand';
export type Format = '16:9' | '9:16' | '1:1';
export const FORMATS: { value: Format; label: string; hint: string }[] = [
  { value: '16:9', label: '16:9', hint: 'YouTube, websites, courses' },
  { value: '9:16', label: '9:16', hint: 'Reels, TikTok, Shorts, Stories' },
  { value: '1:1', label: '1:1', hint: 'Feed posts' },
];
export type VideoStatus = 'Draft' | 'Script ready' | 'Voicing' | 'Voiced' | 'Needs review' | 'Rendered';
export type Stage = 'Script' | 'Voice' | 'Scenes' | 'Captions' | 'Render';
export const STAGES: Stage[] = ['Script', 'Voice', 'Scenes', 'Captions', 'Render'];

export type VoiceId = 'clone' | 'michael' | 'bella';
export type CaptionPreset = 'lesson' | 'ad' | 'karaoke';
export type CaptionMode = 'burned' | 'sidecar' | 'both';

export interface Scene {
  id: string;
  name: string;
  template: string;
  title: string;
  sub: string;
  text: string;
  /** Phrases in the narration that start this scene's animations. */
  triggers: string[];
  motion?: string;
  transition?: string;
  /** Narration audio found in studio/public/voiceover (refreshed from the project on every load). */
  clips?: Clip[];
  /** Scene length from the voiced clips, when every clip exists. */
  voicedSeconds?: number;
  /** The words the clip was voiced from (project videos). When the script changes, the clip is out of date. */
  voicedText?: string;
  /** A still of the rendered scene from previews/. */
  preview?: string;
  /** A product or brand image from the project's assets, shown in the scene. */
  image?: string;
  /** Word timings per clip key, when the voice has been aligned. */
  align?: Record<string, Aligned>;
}

export interface Clip { key: string; url: string; seconds: number }
/** When each word of a clip is spoken (seconds from the clip's start), from voice-tools/align_captions.py. */
export interface AlignWord { w: string; s: number; e: number }
export interface Aligned { text: string; dur: number; words: AlignWord[] }
/**
 * Background music: a song from the project's music/ folder (`file`), or one of the built-in tones (`tone`), which the
 * renderer composes to the exact length of the video. `volume` is 0 to 100: how loud it is next to the narration.
 */
export interface MusicSetting { file: string; tone?: string; volume: number; duck: boolean }
/** A built-in tone from voice-tools/tones.json. */
export interface ToneInfo { id: string; name: string; type: string; blurb: string; bpm: number }
export const DEFAULT_MUSIC = { volume: 25, duck: true };
/** An image saved in projects/<id>/assets/. */
export interface Asset { name: string; url: string; bytes: number; modified: number }
export interface Render { file: string; url: string; bytes: number; modified: number; lesson?: string }

export interface CaptionSettings {
  mode: CaptionMode;
  preset?: CaptionPreset;
  size: number;
  position: 'Lower safe zone' | 'Center' | 'Top';
  maxChars: number;
  /** Edited caption text, keyed by line index. */
  edits: Record<number, string>;
  /** Timing shifts in seconds, keyed by line index. */
  shifts: Record<number, number>;
  /** Moves every caption later (+) or earlier (-), in seconds. Unset means the project's or workspace's value. */
  delay?: number;
}

export interface Lesson {
  id: string;
  courseId: string;
  moduleId: string;
  number: string;
  title: string;
  type: VideoType;
  voice?: VoiceId;
  kitId?: string;
  quality?: string;
  /** Overrides the project's video format. */
  format?: Format;
  /** Music for this video; it replaces the project's. */
  music?: MusicSetting;
  /** No music, even if the project has some. */
  noMusic?: boolean;
  /** Also save a lightweight copy (-light.mp4) next to each render. */
  lightCopy?: boolean;
  /** The chat about each scene (key: scene id), asking Claude for changes to its animation. */
  chat?: Record<string, ChatMsg[]>;
  /** Set for lessons animated from the app: which scenes Claude animated, and which are still plain stand-ins. */
  animate?: { scenes: Record<string, 'ai' | 'stub'>; updated: string };
  /** The script was drafted by AI. `reviewed` turns true when the author has read it through. */
  aiDraft?: { jobId: string; reviewed: boolean };
  scenes: Scene[];
  pronunciations: Record<string, string>;
  factChecks: { id: string; text: string; done: boolean }[];
  captions: CaptionSettings;
  updatedAt: number;
  week?: string;
  /** Set for lessons built in the studio project (studio/src/lesson-*). */
  project?: { dir: string; composition: string; script?: string };
  /** Other videos: their folder in projects/<project>/videos/, set when first voiced or rendered. */
  exportDir?: string;
  /** Finished videos for this lesson in out/. */
  renders?: Render[];
}

export interface Module { id: string; name: string }
/** A project: a course, or a brand's video content. Called Course in the code for history's sake. */
export interface Course {
  /** Also the folder name under projects/. */
  id: string;
  name: string;
  /** Undefined means course. */
  kind?: ProjectKind;
  description?: string;
  /** Who the videos are for. */
  audience?: string;
  language?: string;
  /** Default video format for new lessons or videos. */
  format?: Format;
  /** Default voice; a lesson can override it. */
  voice?: VoiceId;
  kitId?: string;
  /** Brand projects: one of the project's images, used as the logo in videos. */
  logo?: string;
  /** Brand projects: website and call to action used on end cards. */
  website?: string;
  cta?: string;
  /** Courses: the learner level. */
  level?: string;
  /** Product and brand images in projects/<id>/assets/, refreshed from disk. */
  assets?: Asset[];
  /** Songs in projects/<id>/music/, refreshed from disk. */
  audio?: Asset[];
  /** Default background music for the project's videos. */
  music?: MusicSetting;
  /** Default caption delay in seconds for the project's videos. */
  captionDelay?: number;
  createdAt?: number;
  modules: Module[];
}

/** The words a project uses for its parts. */
export const TERMS: Record<ProjectKind, { project: string; group: string; item: string; items: string; icon: string }> = {
  course: { project: 'Course', group: 'Module', item: 'Lesson', items: 'lessons', icon: 'school' },
  brand: { project: 'Brand', group: 'Campaign', item: 'Video', items: 'videos', icon: 'storefront' },
};
export const termsOf = (c?: Course) => TERMS[c?.kind ?? 'course'];
/** "Lesson 1.1 · Title" in a course, just the title in a brand project. */
export const itemLabel = (l: Lesson, c?: Course) => (c?.kind === 'brand' ? l.title : `Lesson ${l.number} · ${l.title}`);
export const itemShort = (l: Lesson, c?: Course) => (c?.kind === 'brand' ? l.title : `Lesson ${l.number}`);

export interface NewProject {
  name: string; kind: ProjectKind; description?: string; audience?: string; language?: string; format?: Format; voice?: VoiceId;
  kitId?: string; website?: string; cta?: string; level?: string; logo?: string;
  /** Names of the first modules or campaigns. */
  groups: string[];
}

export interface Kit {
  id: string;
  name: string;
  mark: string;
  colors: { label: string; value: string }[];
  heading: string;
  music: string;
  watermark: { position: 'Top-right' | 'Top-left' | 'Bottom-right'; opacity: number };
  logo?: string;
}

export interface Workspace {
  voice: VoiceId;
  kitId?: string;
  captionPreset: CaptionPreset;
  quality: string;
  motion: string;
  /** Default caption delay in seconds. */
  captionDelay?: number;
  /** A built-in tone that videos of a type use when nothing else is set. */
  defaultTones?: Partial<Record<VideoType, string>>;
}

export interface Data {
  courses: Course[];
  lessons: Lesson[];
  kits: Kit[];
  workspace: Workspace;
  currentLessonId?: string;
  /** The course outline and brand kit have been added from the project. */
  seeded?: boolean;
}

export interface Notice { id: string; title: string; body: string; icon: string; tone: 'ready' | 'attention' | 'info'; read: boolean; at: number }
export interface Toast { id: string; text: string; tone: 'ready' | 'attention' | 'info'; action?: { label: string; to: string } }
export type Theme = 'light' | 'dark' | 'system';

/* ------------------------------------------------------------------ catalogues (options, not content) */

/** Voices this project's offline tools can produce. Speeds were measured on this laptop. */
export const VOICES: Record<VoiceId, { name: string; engine: string; blurb: string; speed: number }> = {
  clone: { name: 'My voice (clone)', engine: 'Chatterbox · voice-tools/clone_tts.py', blurb: 'Clone of your reference recording', speed: 11 },
  michael: { name: 'Michael (stock)', engine: 'Kokoro · am_michael', blurb: 'Warm, clear male voice', speed: 0.5 },
  bella: { name: 'Bella (stock)', engine: 'Kokoro · af_bella', blurb: 'Bright, friendly female voice', speed: 0.5 },
};

export const QUALITY = ['High (1080p30 · H.264)', 'Master (4K · ProRes)', 'Draft (half size · fast)'];
export const MOTION = ['Calm reveal', 'Snappy', 'Typewriter', 'Gentle float'];
export const TRANSITIONS = ['Cross-dissolve · 250ms', 'Cut · 0ms', 'Slide left · 300ms', 'Zoom through · 400ms'];
export const TEMPLATES = ['Intro card', 'Title and bullets', 'Cost curve', 'Hub with 6 cards', 'Split compare', 'Quiz with countdown', 'Timeline steps', 'Quote card', 'End card',
  'Product hero', 'Feature callout', 'Offer and call to action'];
/** The templates the general-purpose video draws. Drafts use only these, so every scene looks designed. */
export const DRAFT_TEMPLATES = ['Intro card', 'Title and bullets', 'Quote card', 'End card'];
export const DRAFT_TEMPLATES_BRAND = ['Intro card', 'Title and bullets', 'Quote card', 'End card', 'Product hero', 'Feature callout', 'Offer and call to action'];
/** Templates that show the scene's image. */
export const IMAGE_TEMPLATES = ['Product hero', 'Feature callout', 'Offer and call to action'];
export const PRESET_LABEL: Record<CaptionPreset, string> = { lesson: 'Lesson', ad: 'Ad', karaoke: 'Karaoke' };

/** Brand palette from the design system, used as the starting point for a new kit. */
export const DEFAULT_COLORS = [
  { label: 'Ground', value: '#070A2E' }, { label: 'Primary', value: '#0E13AF' },
  { label: 'Accent', value: '#FFC20E' }, { label: 'Secondary', value: '#5A5FD6' },
];

/* ------------------------------------------------------------------ helpers */

export const uid = () => Math.random().toString(36).slice(2, 10);

export const words = (t: string) => (t.trim() ? t.trim().split(/\s+/).length : 0);
/** Narration at a calm teaching pace, about 150 words a minute. */
/** Voiced, and the script hasn't changed since. */
export const sceneVoiced = (s: Scene) => s.voicedSeconds !== undefined && (s.voicedText === undefined || s.voicedText.trim() === s.text.trim());
/** Voiced once, but the script has changed since. */
export const sceneStale = (s: Scene) => s.voicedSeconds !== undefined && !sceneVoiced(s);
export const sceneSeconds = (s: Scene) => (sceneVoiced(s) ? s.voicedSeconds! : Math.max(4, Math.round((words(s.text) / 150) * 60)));
export const lessonSeconds = (l: Lesson) => l.scenes.reduce((a, s) => a + sceneSeconds(s), 0);
/** Scenes with narration or audio; an empty placeholder scene is not counted. */
export const hasContent = (s: Scene) => sceneVoiced(s) || s.text.trim().length > 0;
/** Runtime of the written or voiced part of a lesson: 0 for a lesson not started. */
export const lessonRuntime = (l: Lesson) => l.scenes.filter(hasContent).reduce((a, s) => a + sceneSeconds(s), 0);
export const byNumber = (a: Lesson, b: Lesson) => a.number.localeCompare(b.number, undefined, { numeric: true });
export const lessonWords = (l: Lesson) => l.scenes.reduce((a, s) => a + words(s.text), 0);

export function fmtTime(totalSeconds: number, withFrac = false) {
  const s = Math.max(0, totalSeconds);
  const base = `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  return withFrac ? `${base}.${String(Math.floor((s % 1) * 100)).padStart(2, '0')}` : base;
}

export function fmtDuration(seconds: number) {
  if (seconds < 60) return `${Math.round(seconds)} s`;
  const m = Math.round(seconds / 60);
  return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${m % 60} min`;
}

export function ago(t: number) {
  const m = Math.round((Date.now() - t) / 60000);
  if (m < 1) return 'just now';
  if (m < 60) return `${m} min ago`;
  if (m < 60 * 24) return `${Math.round(m / 60)} h ago`;
  return new Date(t).toLocaleDateString();
}

export const isVoiced = (l: Lesson) => l.scenes.length > 0 && l.scenes.every(sceneVoiced);
export const voicedCount = (l: Lesson) => l.scenes.filter(sceneVoiced).length;

export function lessonStatus(l: Lesson): VideoStatus {
  if (l.renders?.length) return 'Rendered';
  if (isVoiced(l)) return 'Voiced';
  return l.scenes.some((s) => s.text.trim()) ? 'Script ready' : 'Draft';
}

/** Which of the five stages are done: Script, Voice, Scenes, Captions, Render. */
export function stageFlags(l: Lesson) {
  const script = l.scenes.length > 0 && l.scenes.every((s) => s.text.trim()) && l.factChecks.every((f) => f.done);
  return [script, isVoiced(l), (!!l.project?.composition || !!l.exportDir) && isVoiced(l), false, !!l.renders?.length];
}
export const stagesDone = (l: Lesson) => stageFlags(l).filter(Boolean).length;
/** The first stage that isn't done, or undefined when all are. */
export const nextStage = (l: Lesson): Stage | undefined => STAGES[stageFlags(l).indexOf(false)];

export function fmtBytes(n: number) {
  return n >= 1e9 ? `${(n / 1e9).toFixed(1)} GB` : n >= 1e6 ? `${Math.round(n / 1e6)} MB` : `${Math.round(n / 1e3)} KB`;
}

/** Read-aloud previews live in audio.ts. */
export { speak, stopSpeaking } from './audio';

export function newScene(n: number): Scene {
  return { id: uid(), name: `Scene ${n}`, template: n === 1 ? 'Intro card' : 'Title and bullets', title: '', sub: '', text: '', triggers: [] };
}

/* ------------------------------------------------------------------ persistence */

const KEY = 'cs-data-v1';
const EMPTY: Data = {
  courses: [], lessons: [], kits: [],
  workspace: { voice: 'clone', captionPreset: 'lesson', quality: QUALITY[0], motion: MOTION[0] },
};

function load(): Data {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return EMPTY;
    // The draft label changed when drafts became half size.
    const d = JSON.parse(raw.split('Draft (720p · fast)').join('Draft (half size · fast)')) as Data;
    return { ...EMPTY, ...d, workspace: { ...EMPTY.workspace, ...d.workspace } };
  } catch { return EMPTY; }
}

/* ------------------------------------------------------------------ project files */

/** What the app server finds in the project folder (see project-files.ts). */
export interface ProjectIndex {
  lessons: {
    number: string; dir: string; title?: string; composition: string; script?: string;
    pronunciations: Record<string, string>;
    align?: Record<string, Aligned>;
    animate?: { scenes: Record<string, 'ai' | 'stub'>; updated: string };
    scenes: { id: string; title: string; segments: string[]; clips: Clip[]; complete: boolean; preview?: string }[];
  }[];
  renders: Render[];
  logo?: string;
  /** Images per project id. */
  assets?: Record<string, Asset[]>;
  /** Songs per project id. */
  music?: Record<string, Asset[]>;
  /** The built-in tones. */
  tones?: ToneInfo[];
  /** Exported videos per project id, then per video folder. */
  videos?: Record<string, Record<string, { clips: Record<string, { url: string; seconds: number }>; voiced: Record<string, string>; align?: Record<string, Aligned>; renders: Render[] }>>;
}

/** A voicing or rendering job in the app server (see app/jobs.ts). */
export interface Job {
  warning?: string;
  id: string; type: 'voice' | 'render' | 'align' | 'compress' | 'draft' | 'animate'; label: string; status: 'queued' | 'running' | 'done' | 'failed' | 'cancelled';
  progress: number; step: string; log: string[]; created: number; started?: number; ended?: number; error?: string;
  project?: string; video?: string; lesson?: string; output?: string;
  /** compress: the video being made lighter. */
  source?: string;
  /** draft: the lesson or video the draft is for. */
  ref?: string;
  /** draft: set when a batch of drafts was started together. */
  batch?: string;
  /** animate: the single scene a chat request was about ("scene-05"). */
  scene?: string;
  /** draft: the script; compress: sizes before and after. */
  result?: unknown;
}
export type CompactPreset = 'light' | 'smallest';
/** Drafts already put into a lesson (or dismissed), so they aren't offered or applied twice. */
const handledDrafts = new Set<string>();
export const draftHandled = (id: string) => handledDrafts.has(id);
export const markDraftHandled = (id: string) => { handledDrafts.add(id); };
const announcedBatches = new Set<string>();
/** The jobs of the newest batch of drafts. */
export const latestBatch = (jobs: Job[]) => { const b = [...jobs].reverse().find((j) => j.type === 'draft' && j.batch)?.batch; return b ? jobs.filter((j) => j.batch === b) : []; };
export interface DraftScene { name: string; template: string; title: string; sub: string; text: string }
export interface Draft { scenes: DraftScene[]; factChecks: string[] }
export interface DraftForm { brief: string; minutes: number; tone: string; mode: 'new' | 'improve' }
export interface AnimateOpts { mode: 'all' | 'scenes' | 'sync' | 'stills'; only: string[]; note: string; style: 'match' | 'simple' | 'lively'; history?: string[] }
/** One line of the chat about a scene: what the author asked, and what Claude did about it. */
export interface ChatMsg { id: string; role: 'user' | 'ai'; text: string; at: number; jobId?: string; status?: 'working' | 'done' | 'failed'; undone?: boolean }
export interface ClaudeStatus { found: boolean; source?: string; version?: string; loggedIn?: boolean; method?: string; problem?: string }
export type RenderQuality = 'draft' | 'high' | 'master';
/** The Quality setting as the render job names it. */
export const qualityKey = (q: string): RenderQuality => (q.startsWith('Draft') ? 'draft' : q.startsWith('Master') ? 'master' : 'high');
export const jobActive = (j: Job) => j.status === 'queued' || j.status === 'running';
/** Jobs for a lesson or video, newest first. */
export const jobsFor = (jobs: Job[], l: Lesson) => jobs.filter((j) => j.ref === l.id || (l.exportDir && j.project === l.courseId && j.video === l.exportDir) || (l.project && j.lesson === l.number)).reverse();

/** A folder-safe id from a project name, unique among the given ids. */
function slugId(name: string, taken: string[]) {
  const base = name.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 48) || 'project';
  let id = base;
  for (let n = 2; taken.includes(id); n++) id = `${base}-${n}`;
  return id;
}

const COURSE_ID = 'qa-track';
const KIT_ID = 'cs-kit';
// Seconds, as studio/src/timeline.ts lays out a lesson: 0.4 s lead, 0.8 s tail (4 s after the last scene),
// 5 s pause after each quiz question, and a 0.5 s cross-fade overlap between scenes.
const QUIZ_PAUSE = 5, LEAD = 0.4, TAIL = 0.8, LAST_TAIL = 4, FADE = 0.5;
// Project videos (studio/src/project/spec.ts): 2 s hold at the end, 3 s for a scene without narration.
const END_HOLD = 2, SILENT = 3;

const emptyCaptions = (): CaptionSettings => ({ mode: 'both', size: 24, position: 'Lower safe zone', maxChars: 42, edits: {}, shifts: {} });

function blankLesson(courseId: string, moduleId: string, number: string, title: string, week?: string): Lesson {
  return { id: `${courseId}-${number}`, courseId, moduleId, number, title, type: 'Explainer', week, scenes: [newScene(1)], pronunciations: {}, factChecks: [], captions: emptyCaptions(), updatedAt: Date.now() };
}

/** Adds the QA Track outline and the brand kit, once. */
function seedOutline(d: Data): Data {
  if (d.seeded) {
    // QA Track as saved before projects had details: fill them in once.
    const qa = d.courses.find((c) => c.id === COURSE_ID);
    if (!qa || qa.kind) return d;
    const fresh = seedOutline({ ...EMPTY }).courses[0];
    return { ...d, courses: d.courses.map((c) => (c.id === COURSE_ID ? { ...fresh, ...c, kind: 'course' } : c)) };
  }
  const modules = OUTLINE.map((m) => ({ id: `${COURSE_ID}-m${m.n}`, name: `Module ${m.n} · ${m.name}` }));
  const course: Course = {
    id: COURSE_ID, name: COURSE_NAME, kind: 'course', kitId: KIT_ID, modules, format: '16:9', language: 'English', level: 'Beginner',
    description: 'A QA course from first principles to Cypress automation and testing AI products.', audience: 'New and aspiring software testers', createdAt: Date.now(),
  };
  const lessons = OUTLINE.flatMap((m, i) => m.lessons.map((x) => blankLesson(COURSE_ID, modules[i].id, x.number, x.title, x.week)));
  const kit: Kit = {
    id: KIT_ID, name: 'Content Studio QA', mark: 'CS', colors: DEFAULT_COLORS.map((c) => ({ ...c })), heading: 'Poppins SemiBold', music: '',
    watermark: { position: 'Top-right', opacity: 18 },
  };
  return {
    ...d,
    courses: [...d.courses.filter((c) => c.id !== COURSE_ID), course],
    lessons: [...d.lessons.filter((l) => l.courseId !== COURSE_ID), ...lessons],
    kits: d.kits.some((k) => k.id === KIT_ID) ? d.kits : [...d.kits, kit],
    workspace: { ...d.workspace, kitId: d.workspace.kitId ?? KIT_ID },
    currentLessonId: d.currentLessonId ?? `${COURSE_ID}-1.1`,
    seeded: true,
  };
}

/** Imports lessons built in the studio project once, and refreshes their audio, stills and renders on every load. */
function applyProject(d: Data, idx: ProjectIndex): Data {
  let lessons = [...d.lessons];
  for (const p of idx.lessons) {
    let i = lessons.findIndex((l) => l.project?.dir === p.dir);
    if (i < 0) i = lessons.findIndex((l) => l.number === p.number && l.courseId === COURSE_ID);
    if (i < 0) {
      const course = d.courses.find((c) => c.id === COURSE_ID) ?? d.courses[0];
      if (!course) continue;
      const mod = course.modules.find((m) => m.name.startsWith(`Module ${p.number.split('.')[0]} `)) ?? course.modules[0];
      lessons.push(blankLesson(course.id, mod.id, p.number, p.title ?? `Lesson ${p.number}`));
      i = lessons.length - 1;
    }
    let l = lessons[i];
    if (!l.project) {
      // First time: take the script, scene by scene, from the project.
      // A lesson animated from the app already has these scenes: keep their titles, templates and notes, and just take the studio's ids.
      const same = l.scenes.length === p.scenes.length && l.scenes.every((sc, k) => sc.text.trim() === p.scenes[k].segments.join(' ').trim());
      l = {
        ...l, title: p.title ?? l.title, voice: l.voice ?? 'clone', pronunciations: { ...p.pronunciations, ...l.pronunciations },
        project: { dir: p.dir, composition: p.composition, script: p.script },
        scenes: same ? l.scenes.map((sc, k) => ({ ...sc, id: p.scenes[k].id })) : p.scenes.map((s, n) => ({
          id: s.id, name: s.title, title: s.title, sub: '', text: s.segments.join(' '), triggers: [],
          template: n === 0 ? 'Intro card' : n === p.scenes.length - 1 ? 'End card' : 'Title and bullets',
        })),
      };
    }
    const media = new Map(p.scenes.map((s) => [s.id, s]));
    const lastId = p.scenes[p.scenes.length - 1]?.id;
    l = {
      ...l,
      project: { dir: p.dir, composition: p.composition, script: p.script },
      animate: p.animate,
      renders: idx.renders.filter((r) => r.lesson === p.number),
      scenes: l.scenes.map((sc) => {
        const m = media.get(sc.id);
        if (!m) return sc;
        const pad = sc.id === lastId ? LEAD + LAST_TAIL : LEAD + TAIL - FADE;
        const secs = m.clips.reduce((a, c) => a + c.seconds, 0) + (m.clips.length > 1 ? QUIZ_PAUSE * m.clips.length : 0) + pad;
        const align = Object.fromEntries(m.clips.filter((c) => p.align?.[c.key]).map((c) => [c.key, p.align![c.key]]));
        return { ...sc, clips: m.clips, preview: m.preview, align, voicedSeconds: m.complete && m.clips.length ? Math.round(secs * 10) / 10 : undefined };
      }),
    };
    lessons[i] = l;
  }
  // Videos from other projects: clips, the words they were voiced from, and renders.
  lessons = lessons.map((l) => {
    const v = l.exportDir ? idx.videos?.[l.courseId]?.[l.exportDir] : undefined;
    if (!l.exportDir || l.project) return l;
    if (!v) return { ...l, renders: [], scenes: l.scenes.map((sc) => ({ ...sc, clips: undefined, voicedSeconds: undefined, voicedText: undefined })) };
    const lastId = l.scenes[l.scenes.length - 1]?.id;
    return {
      ...l,
      renders: v.renders,
      scenes: l.scenes.map((sc) => {
        const last = sc.id === lastId;
        if (!sc.text.trim()) return { ...sc, clips: undefined, voicedText: '', voicedSeconds: SILENT + (last ? END_HOLD : -FADE) };
        const c = v.clips[sc.id];
        if (!c) return { ...sc, clips: undefined, voicedSeconds: undefined, voicedText: undefined };
        const secs = Math.ceil(c.seconds * 30) / 30 + LEAD + (last ? END_HOLD : TAIL - FADE);
        return { ...sc, clips: [{ key: sc.id, url: c.url, seconds: c.seconds }], align: v.align?.[sc.id] ? { [sc.id]: v.align[sc.id] } : undefined, voicedSeconds: Math.round(secs * 10) / 10, voicedText: v.voiced[sc.id] };
      }),
    };
  });
  const courses = d.courses.map((c) => ({ ...c, assets: idx.assets?.[c.id] ?? [], audio: idx.music?.[c.id] ?? [] }));
  return { ...d, courses, lessons, kits: d.kits.map((k) => (k.id === KIT_ID && idx.logo ? { ...k, logo: idx.logo } : k)) };
}

/* ------------------------------------------------------------------ store */

interface Store {
  theme: Theme;
  resolvedTheme: 'light' | 'dark';
  setTheme: (t: Theme) => void;

  courses: Course[];
  lessons: Lesson[];
  kits: Kit[];
  workspace: Workspace;
  setWorkspace: (p: Partial<Workspace>) => void;

  lesson?: Lesson;
  course?: Course;
  openLesson: (id: string) => void;

  addCourse: (p: NewProject) => Course;
  updateCourse: (id: string, p: Partial<Course>) => void;
  deleteCourse: (id: string) => void;
  addModule: (courseId: string, name: string) => Module;
  renameModule: (courseId: string, moduleId: string, name: string) => void;
  addLesson: (l: { courseId: string; moduleId: string; number: string; title: string; type: VideoType; format?: Format; image?: string }) => Lesson;
  /** The project a lesson or video belongs to. */
  courseOf: (l: Lesson) => Course | undefined;
  /** "Lesson 1.1 · Title", or a brand video's title. */
  label: (l: Lesson) => string;
  /** Saves images to projects/<id>/assets/ through the app server. */
  uploadAssets: (courseId: string, files: File[]) => Promise<Asset[]>;
  /** Saves a song to projects/<id>/music/ and returns it. */
  uploadMusic: (courseId: string, file: File) => Promise<Asset>;
  /** Moves an image to projects/<id>/removed/. */
  removeAsset: (courseId: string, a: Asset) => Promise<void>;
  effectiveFormat: (l: Lesson) => Format;

  /** Voicing and rendering jobs in the app server. */
  jobs: Job[];
  /** Writes a video's script and design to projects/<id>/videos/<folder>/ and returns the folder. */
  exportVideo: (l: Lesson) => Promise<string>;
  /** Voices the scenes that need it (or the given ones). Course lessons in studio/ are voiced from a terminal. */
  /** Voices scenes with no audio yet (or exactly `sceneIds`). `replace` redoes scenes that already have audio, saving the old audio first; `voice` overrides the lesson's voice for this run. */
  startVoice: (l: Lesson, sceneIds?: string[], opts?: { replace?: boolean; voice?: VoiceId }) => Promise<void>;
  startRender: (l: Lesson, quality: RenderQuality) => Promise<void>;
  cancelJob: (id: string) => void;
  /** Re-encodes a finished video to a much smaller file next to it; the original is kept. */
  startCompress: (r: Render, preset: CompactPreset) => Promise<void>;
  /** Turns a lesson's script into animated scenes written by Claude Code, in the style of lesson 1.1. */
  startAnimate: (l: Lesson, o: AnimateOpts) => Promise<void>;
  /** Asks Claude to change one scene as the author describes. The reply and an undo appear in the scene's chat. */
  chatSend: (l: Lesson, sceneId: string, text: string) => Promise<void>;
  /** Puts back the version of the scene from before that change. */
  chatUndo: (l: Lesson, sceneId: string, msgId: string) => Promise<void>;
  /** Asks Claude Code (signed in with the Claude subscription) to draft the script. */
  startDraft: (l: Lesson, form: DraftForm) => Promise<void>;
  /** Queues a draft for each lesson, written from its notes. Each finished draft is put into its lesson if the lesson is still empty. */
  startDraftBatch: (lessons: Lesson[], opts: { minutes: number; tone: string }) => Promise<number>;
  /** Puts a draft into the lesson or video. `reviewed`: the author has already read it (they reviewed it in the dialog). */
  applyDraft: (l: Lesson, draft: Draft, how: 'replace' | 'append', jobId?: string, reviewed?: boolean) => void;
  /** Finds when each word is spoken, so captions follow the voice. */
  startAlign: (l: Lesson) => Promise<void>;
  /** Opens the folder holding a finished video in the file manager. */
  revealFile: (url: string) => Promise<void>;
  /** Where the next render of this lesson or video is saved, relative to the project folder. */
  outputPath: (l: Lesson, quality: RenderQuality) => string;
  effectiveMusic: (l: Lesson) => { music?: MusicSetting; from: 'Video' | 'Project' | 'Workspace' | 'none'; off: boolean };
  /** The built-in tones, from voice-tools/tones.json. */
  tones: ToneInfo[];
  effectiveCaptionDelay: (l: Lesson) => { value: number; from: 'Video' | 'Project' | 'Workspace' };
  updateLesson: (id: string, p: Partial<Lesson> | ((l: Lesson) => Partial<Lesson>)) => void;
  deleteLesson: (id: string) => void;

  addKit: (name: string) => Kit;
  updateKit: (id: string, p: Partial<Kit>) => void;
  deleteKit: (id: string) => void;

  effectiveVoice: (l: Lesson) => { id: VoiceId; from: 'Lesson' | 'Course' | 'Workspace' };
  effectiveKit: (l?: Lesson) => { kit?: Kit; from: 'Lesson' | 'Course' | 'Workspace' | 'none' };

  clearAll: () => void;
  /** The project folder as the app server sees it; undefined until loaded or when opened without the server. */
  project?: ProjectIndex;
  projectState: 'loading' | 'ready' | 'unavailable';
  reloadProject: () => void;
  /** Discards the app's edits to a studio lesson and takes its script from the project again. */
  reimportLesson: (id: string) => void;

  notices: Notice[];
  markNoticesRead: () => void;
  toasts: Toast[];
  toast: (text: string, tone?: Toast['tone'], action?: Toast['action']) => void;
  dismissToast: (id: string) => void;
  /** Explains that an action needs the local engine, which is not connected yet. */
  needsEngine: (what: string) => void;

  paletteOpen: boolean;
  setPaletteOpen: (v: boolean) => void;
}

const Ctx = createContext<Store | null>(null);

export function useStore() {
  const s = useContext(Ctx);
  if (!s) throw new Error('useStore must be used inside <StoreProvider>');
  return s;
}

export function StoreProvider({ children }: { children: ReactNode }) {
  /* theme */
  const [theme, setThemeState] = useState<Theme>(() => (localStorage.getItem('cs-theme') as Theme) || 'light');
  const [systemDark, setSystemDark] = useState(() => window.matchMedia('(prefers-color-scheme: dark)').matches);
  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const fn = (e: MediaQueryListEvent) => setSystemDark(e.matches);
    mq.addEventListener('change', fn);
    return () => mq.removeEventListener('change', fn);
  }, []);
  const resolvedTheme = theme === 'system' ? (systemDark ? 'dark' : 'light') : theme;
  useEffect(() => { document.documentElement.classList.toggle('dark', resolvedTheme === 'dark'); }, [resolvedTheme]);
  const setTheme = useCallback((t: Theme) => { localStorage.setItem('cs-theme', t); setThemeState(t); }, []);

  /* data */
  const [data, setData] = useState<Data>(() => seedOutline(load()));
  useEffect(() => { localStorage.setItem(KEY, JSON.stringify(data)); }, [data]);

  /* project files: lessons, voiced clips, stills and renders, read from disk by the app server */
  const [project, setProject] = useState<ProjectIndex>();
  const [projectState, setProjectState] = useState<'loading' | 'ready' | 'unavailable'>('loading');
  const reloadProject = useCallback(() => {
    fetch('/project/api/index', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((idx: ProjectIndex) => { setProject(idx); setProjectState('ready'); setData((d) => applyProject(seedOutline(d), idx)); })
      .catch(() => setProjectState('unavailable'));
  }, []);
  useEffect(() => {
    reloadProject();
    const onFocus = () => reloadProject();
    window.addEventListener('focus', onFocus);
    return () => window.removeEventListener('focus', onFocus);
  }, [reloadProject]);
  const reimportLesson = useCallback((id: string) => setData((d) => {
    const lessons = d.lessons.map((l) => (l.id === id ? { ...l, project: undefined, pronunciations: {} } : l));
    const next = { ...d, lessons };
    return project ? applyProject(next, project) : d;
  }), [project]);

  const setWorkspace = useCallback((p: Partial<Workspace>) => setData((d) => ({ ...d, workspace: { ...d.workspace, ...p } })), []);
  const openLesson = useCallback((id: string) => setData((d) => ({ ...d, currentLessonId: id })), []);

  const addCourse = useCallback((p: NewProject) => {
    const { groups, ...details } = p;
    const t = TERMS[p.kind];
    const names = groups.map((g) => g.trim()).filter(Boolean);
    const c: Course = {
      ...details, id: slugId(p.name, data.courses.map((x) => x.id)), createdAt: Date.now(), assets: [],
      modules: (names.length ? names : [`${t.group} 1`]).map((name) => ({ id: uid(), name })),
    };
    setData((d) => ({ ...d, courses: [...d.courses, c] }));
    return c;
  }, [data.courses]);
  const renameModule = useCallback((courseId: string, moduleId: string, name: string) => setData((d) => ({
    ...d, courses: d.courses.map((c) => (c.id === courseId ? { ...c, modules: c.modules.map((m) => (m.id === moduleId ? { ...m, name } : m)) } : c)),
  })), []);
  const updateCourse = useCallback((id: string, p: Partial<Course>) => setData((d) => ({ ...d, courses: d.courses.map((c) => (c.id === id ? { ...c, ...p } : c)) })), []);
  const deleteCourse = useCallback((id: string) => setData((d) => {
    const lessons = d.lessons.filter((l) => l.courseId !== id);
    return { ...d, courses: d.courses.filter((c) => c.id !== id), lessons, currentLessonId: lessons.some((l) => l.id === d.currentLessonId) ? d.currentLessonId : undefined };
  }), []);
  const addModule = useCallback((courseId: string, name: string) => {
    const m: Module = { id: uid(), name };
    setData((d) => ({ ...d, courses: d.courses.map((c) => (c.id === courseId ? { ...c, modules: [...c.modules, m] } : c)) }));
    return m;
  }, []);

  const addLesson: Store['addLesson'] = useCallback(({ image, ...l }) => {
    const brand = data.courses.find((c) => c.id === l.courseId)?.kind === 'brand';
    // A brand video starts with a product shot and ends on the offer; a lesson starts with an intro card.
    const scenes = brand
      ? [{ ...newScene(1), name: 'Hook', template: 'Product hero', title: l.title, image }, { ...newScene(2), name: 'Call to action', template: 'Offer and call to action', image }]
      : [newScene(1)];
    const lesson: Lesson = { ...l, id: uid(), scenes, pronunciations: {}, factChecks: [], captions: emptyCaptions(), updatedAt: Date.now() };
    setData((d) => ({ ...d, lessons: [...d.lessons, lesson], currentLessonId: lesson.id }));
    return lesson;
  }, [data.courses]);
  const updateLesson: Store['updateLesson'] = useCallback((id, p) => setData((d) => ({
    ...d,
    lessons: d.lessons.map((l) => (l.id === id ? { ...l, ...(typeof p === 'function' ? p(l) : p), updatedAt: Date.now() } : l)),
  })), []);
  const deleteLesson = useCallback((id: string) => setData((d) => ({
    ...d, lessons: d.lessons.filter((l) => l.id !== id), currentLessonId: d.currentLessonId === id ? undefined : d.currentLessonId,
  })), []);

  const addKit = useCallback((name: string) => {
    const k: Kit = {
      id: uid(), name, mark: name.split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase() || 'CS',
      colors: DEFAULT_COLORS.map((c) => ({ ...c })), heading: 'Poppins SemiBold', music: '',
      watermark: { position: 'Top-right', opacity: 18 },
    };
    // The first kit becomes the workspace default.
    setData((d) => ({ ...d, kits: [...d.kits, k], workspace: d.workspace.kitId ? d.workspace : { ...d.workspace, kitId: k.id } }));
    return k;
  }, []);
  const updateKit = useCallback((id: string, p: Partial<Kit>) => setData((d) => ({ ...d, kits: d.kits.map((k) => (k.id === id ? { ...k, ...p } : k)) })), []);
  const deleteKit = useCallback((id: string) => setData((d) => ({
    ...d,
    kits: d.kits.filter((k) => k.id !== id),
    courses: d.courses.map((c) => (c.kitId === id ? { ...c, kitId: undefined } : c)),
    lessons: d.lessons.map((l) => (l.kitId === id ? { ...l, kitId: undefined } : l)),
    workspace: d.workspace.kitId === id ? { ...d.workspace, kitId: undefined } : d.workspace,
  })), []);

  const clearAll = useCallback(() => setData(() => { const d = seedOutline(EMPTY); return project ? applyProject(d, project) : d; }), [project]);

  /* toasts and notices */
  const [toasts, setToasts] = useState<Toast[]>([]);
  const toast = useCallback((text: string, tone: Toast['tone'] = 'info', action?: Toast['action']) => {
    const id = uid();
    setToasts((t) => [...t.slice(-3), { id, text, tone, action }]);
    window.setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 5200);
  }, []);
  const dismissToast = useCallback((id: string) => setToasts((t) => t.filter((x) => x.id !== id)), []);
  const needsEngine = useCallback((what: string) => {
    toast(`${what} runs in the local engine, which isn't connected yet. Nothing was started.`, 'attention');
  }, [toast]);
  const [notices, setNotices] = useState<Notice[]>([]);
  const markNoticesRead = useCallback(() => setNotices((all) => all.map((n) => ({ ...n, read: true }))), []);

  /* jobs: export, voice, render (app/jobs.ts runs them) */
  const effectiveMusicRef = useRef<Store['effectiveMusic']>(() => ({ music: undefined, from: 'none', off: false }));
  const applyDraftRef = useRef<Store['applyDraft']>(() => undefined);
  const [jobs, setJobs] = useState<Job[]>([]);
  const jobsRef = useRef<Job[]>([]);
  const dataRef = useRef(data);
  dataRef.current = data;
  const api = useCallback(async (url: string, body?: unknown) => {
    const r = await fetch(url, { method: 'POST', headers: { 'x-content-studio': '1', 'Content-Type': 'application/json' }, body: body === undefined ? undefined : JSON.stringify(body) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.error ?? `The app server answered ${r.status}. Start the app with npm run dev.`);
    return j;
  }, []);
  const pollJobs = useCallback(async () => {
    let list: Job[];
    try { list = await (await fetch('/project/api/jobs', { cache: 'no-store' })).json(); } catch { return; }
    if (!Array.isArray(list)) return;
    const before = new Map(jobsRef.current.map((j) => [j.id, j.status]));
    let changed = false;
    for (const j of list) {
      const was = before.get(j.id);
      if (!was || !(was === 'queued' || was === 'running') || jobActive(j)) continue;
      changed = true;
      if (j.type === 'draft' && j.batch) continue; // a batch is announced once, below
      if (j.type === 'animate' && j.scene) continue; // a chat request is answered in the scene's chat
      const ok = j.status === 'done';
      const where = j.output ? (j.project ? `projects/${j.project}/${j.output}` : j.output) : '';
      if (j.status !== 'cancelled') {
        const sizes = j.type === 'compress' && ok && j.result ? (() => { const r = j.result as { before: number; after: number }; return ` ${fmtBytes(r.before)} → ${fmtBytes(r.after)} (${Math.round((1 - r.after / r.before) * 100)}% smaller).`; })() : '';
        setNotices((n) => [{ id: j.id, title: `${j.label}: ${ok ? 'done' : 'failed'}`, body: ok ? (j.type === 'draft' ? 'The draft is ready to review in the Script editor.' : j.type === 'animate' ? 'The animated scenes are ready: open Scenes to see them.' : where ? `Saved to ${where}.${sizes}` : j.warning ?? 'Finished.') : (j.error ?? 'It stopped with an error.'), icon: ok ? (j.type === 'render' || j.type === 'compress' ? 'movie' : j.type === 'align' ? 'closed_caption' : j.type === 'draft' || j.type === 'animate' ? 'auto_awesome' : 'graphic_eq') : 'error', tone: (ok ? 'ready' : 'attention') as Notice['tone'], read: false, at: Date.now() }, ...n].slice(0, 30));
        toast(ok && j.warning ? `${j.label}: done, but ${j.warning}` : `${j.label}: ${ok ? 'done' : 'failed'}.`, ok && !j.warning ? 'ready' : 'attention', ok && (j.type === 'render' || j.type === 'compress') ? { label: 'Watch', to: 'renders' } : ok && j.type === 'draft' ? { label: 'Review', to: 'scripts' } : ok && j.type === 'animate' ? { label: 'Open scenes', to: 'timeline' } : undefined);
      }
    }
    jobsRef.current = list;
    setJobs(list);
    // Finished drafts from a batch go into their lessons, when those are still empty (never over text someone wrote).
    for (const j of list) {
      if (j.type !== 'draft' || !j.batch || j.status !== 'done' || !j.result || draftHandled(j.id)) continue;
      const l = dataRef.current.lessons.find((x) => x.id === j.ref);
      if (!l || l.scenes.some((sc) => sc.text.trim())) continue;
      markDraftHandled(j.id);
      applyDraftRef.current(l, j.result as Draft, 'replace', j.id, false);
    }
    const batch = latestBatch(list);
    const bid = batch[0]?.batch;
    if (bid && batch.length && !batch.some(jobActive) && !announcedBatches.has(bid) && jobsRef.current.length) {
      announcedBatches.add(bid);
      const ok = batch.filter((j) => j.status === 'done').length, bad = batch.filter((j) => j.status === 'failed').length;
      if (before.size && [...before.values()].some((v) => v === 'queued' || v === 'running')) {
        const body = `${ok} of ${batch.length} lesson scripts drafted${bad ? `, ${bad} failed (run it again to retry them)` : ''}. Read each one before voicing.`;
        setNotices((n) => [{ id: `batch-${bid}`, title: 'Script drafts finished', body, icon: 'auto_awesome', tone: (bad ? 'attention' : 'ready') as Notice['tone'], read: false, at: Date.now() }, ...n].slice(0, 30));
        toast(body, bad ? 'attention' : 'ready', { label: 'Open Projects', to: 'courses' });
      }
    }
    if (changed) reloadProject();
  }, [toast, reloadProject]);
  useEffect(() => {
    let timer = 0, live = true;
    const tick = async () => {
      await pollJobs();
      if (live) timer = window.setTimeout(tick, jobsRef.current.some(jobActive) ? 1200 : 6000);
    };
    void tick();
    return () => { live = false; window.clearTimeout(timer); };
  }, [pollJobs]);

  const exportVideo = useCallback(async (l: Lesson) => {
    const d = dataRef.current;
    const c = d.courses.find((x) => x.id === l.courseId);
    if (!c) throw new Error('This video has no project.');
    const dir = l.exportDir ?? slugId(l.title || 'video', d.lessons.filter((x) => x.courseId === c.id && x.exportDir).map((x) => x.exportDir!));
    const find = (id?: string) => d.kits.find((k) => k.id === id);
    const kit = find(l.kitId) ?? find(c.kitId) ?? find(d.workspace.kitId);
    const color = (label: string, i: number) => kit?.colors.find((x) => x.label === label)?.value ?? DEFAULT_COLORS[i].value;
    const delay = l.captions.delay ?? c.captionDelay ?? d.workspace.captionDelay ?? 0;
    const music = effectiveMusicRef.current(l).music;
    const prefix = `/project/files/projects/${c.id}/assets/`;
    const asset = (url?: string) => (url?.startsWith(prefix) ? decodeURIComponent(url.slice(prefix.length)) : undefined);
    const spec = {
      project: c.name, kind: c.kind ?? 'course', title: l.title, format: l.format ?? c.format ?? '16:9',
      colors: { ground: color('Ground', 0), primary: color('Primary', 1), accent: color('Accent', 2), secondary: color('Secondary', 3) },
      logo: asset(c.logo) ?? asset(kit?.logo), mark: kit?.mark ?? 'CS', cta: c.cta, website: c.website,
      captions: { show: l.captions.mode !== 'sidecar', maxChars: l.captions.maxChars, size: l.captions.size, position: l.captions.position, lines: exportLines(l, delay) },
      music: music ? { file: music.file, tone: music.tone, volume: music.volume, duck: music.duck } : undefined,
      scenes: l.scenes.map((s) => ({ id: s.id, template: s.template, title: s.title || (s.template === 'End card' ? c.name : ''), sub: s.sub, text: s.text, image: asset(s.image) })),
    };
    await api('/project/api/export', { project: c.id, video: dir, spec, pronunciations: l.pronunciations });
    if (!l.exportDir) setData((x) => ({ ...x, lessons: x.lessons.map((y) => (y.id === l.id ? { ...y, exportDir: dir } : y)) }));
    return dir;
  }, [api]);

  const label = useCallback((l: Lesson) => itemLabel(l, data.courses.find((c) => c.id === l.courseId)), [data.courses]);
  const startVoice = useCallback(async (l: Lesson, sceneIds?: string[], opts?: { replace?: boolean; voice?: VoiceId }) => {
    const voice = opts?.voice ?? l.voice ?? dataRef.current.courses.find((c) => c.id === l.courseId)?.voice ?? dataRef.current.workspace.voice;
    if (l.project) {
      // Lessons built in studio/src: scenes with no audio are voiced; scenes that have audio are only redone on request, and the old audio is saved first.
      const replace = !!opts?.replace;
      const wanted = (sceneIds ?? l.scenes.map((sc) => sc.id)).filter((id) => l.scenes.find((sc) => sc.id === id)?.text.trim());
      const targets = replace ? wanted : wanted.filter((id) => l.scenes.find((sc) => sc.id === id)?.voicedSeconds === undefined);
      if (!targets.length) { toast(replace ? 'No scenes to voice.' : `Every scene of Lesson ${l.number} already has its voice. Use Re-voice to replace it with another voice; the current audio is saved first.`, 'attention'); return; }
      try {
        await api('/project/api/jobs', { type: 'voice', lesson: l.number, voice, scenes: targets, replace, ref: l.id, label: `${replace ? 'Re-voice' : 'Voice'} ${label(l)}` });
        toast(`${replace ? 'Replacing the voice of' : 'Voicing'} ${targets.length} scene${targets.length === 1 ? '' : 's'} of ${label(l)} with ${VOICES[voice].name}.`, 'info');
        void pollJobs();
      } catch (e) { toast((e as Error).message, 'attention'); }
      return;
    }
    const withText = l.scenes.filter((x) => x.text.trim());
    if (!withText.length) { toast('Write some narration first.', 'attention'); return; }
    const todo = sceneIds ?? withText.filter((x) => !sceneVoiced(x)).map((x) => x.id);
    const scenes = todo.length ? todo : withText.map((x) => x.id);
    try {
      const video = await exportVideo(l);
      await api('/project/api/jobs', { type: 'voice', project: l.courseId, video, voice, scenes, ref: l.id, label: `Voice ${label(l)}` });
      toast(`Voicing ${scenes.length} scene${scenes.length === 1 ? '' : 's'} of ${label(l)} with ${VOICES[voice].name}.`, 'info');
      void pollJobs();
    } catch (e) { toast((e as Error).message, 'attention'); }
  }, [api, exportVideo, label, pollJobs, toast]);
  const startRender = useCallback(async (l: Lesson, quality: RenderQuality) => {
    try {
      if (l.project) {
        const c = dataRef.current.courses.find((x) => x.id === l.courseId);
        const music = effectiveMusicRef.current(l).music;
        await api('/project/api/jobs', { type: 'render', composition: l.project.composition, lesson: l.number, quality, label: `Render ${label(l)} (${quality})`, music: music ? { project: l.courseId, ...music } : undefined, seconds: lessonSeconds(l), compact: l.lightCopy ? 'light' : undefined });
      }
      else {
        const video = await exportVideo(l);
        await api('/project/api/jobs', { type: 'render', project: l.courseId, video, quality, label: `Render ${label(l)} (${quality})`, compact: l.lightCopy ? 'light' : undefined });
      }
      toast(`${label(l)} is queued to render (${quality}).`, 'info');
      void pollJobs();
    } catch (e) { toast((e as Error).message, 'attention'); }
  }, [api, exportVideo, label, pollJobs, toast]);
  const startCompress = useCallback(async (r: Render, preset: CompactPreset) => {
    try {
      await api('/project/api/jobs', { type: 'compress', url: r.url, preset, label: `Make ${r.file} lighter` });
      toast(`Making ${r.file} lighter. The original is kept.`, 'info');
      void pollJobs();
    } catch (e) { toast((e as Error).message, 'attention'); }
  }, [api, pollJobs, toast]);
  /** Everything the writer should know about where a lesson sits in its course, and a finished script to match. */
  const draftBrief = useCallback((l: Lesson, form: DraftForm) => {
    const d = dataRef.current;
    const c = d.courses.find((x) => x.id === l.courseId);
    const brand = c?.kind === 'brand';
    const sibling = d.lessons.filter((x) => x.courseId === l.courseId).sort(byNumber);
    const at = sibling.findIndex((x) => x.id === l.id);
    const ex = brand ? undefined : sibling.find((x) => x.project && x.scenes.some((sc) => sc.text.trim()));
    return {
      kind: c?.kind ?? 'course', type: l.type, title: l.title, brief: form.brief, audience: c?.audience, language: c?.language, tone: form.tone, minutes: form.minutes, mode: form.mode,
      description: c?.description, cta: c?.cta, website: c?.website, level: c?.level, templates: brand ? DRAFT_TEMPLATES_BRAND : DRAFT_TEMPLATES,
      existing: form.mode === 'improve' ? l.scenes.filter((x) => x.text.trim()).map((x) => ({ name: x.name, title: x.title, text: x.text })) : [],
      course: l.courseId, number: brand ? '' : l.number, module: c?.modules.find((m) => m.id === l.moduleId)?.name,
      previous: !brand && sibling[at - 1] ? `Lesson ${sibling[at - 1].number}: ${sibling[at - 1].title}` : undefined,
      next: !brand && sibling[at + 1] ? `Lesson ${sibling[at + 1].number}: ${sibling[at + 1].title}` : undefined,
      example: ex && ex.id !== l.id ? { number: ex.number, title: ex.title, scenes: ex.scenes.filter((sc) => sc.text.trim()).map((sc) => ({ name: sc.name, text: sc.text })) } : undefined,
    };
  }, []);
  const startDraft = useCallback(async (l: Lesson, form: DraftForm) => {
    await api('/project/api/jobs', { type: 'draft', ref: l.id, label: `Draft script: ${label(l)}`, brief: draftBrief(l, form) });
    void pollJobs();
  }, [api, label, pollJobs, draftBrief]);
  const startDraftBatch = useCallback(async (lessons: Lesson[], opts: { minutes: number; tone: string }) => {
    const batch = uid();
    let queued = 0;
    for (const l of lessons) {
      try {
        // The lesson's own title is the brief; the lesson notes (if the project has them) carry the substance.
        await api('/project/api/jobs', { type: 'draft', ref: l.id, batch, label: `Draft script: ${label(l)}`, brief: draftBrief(l, { brief: '', minutes: opts.minutes, tone: opts.tone, mode: 'new' }) });
        queued += 1;
      } catch (e) { toast((e as Error).message, 'attention'); break; }
    }
    void pollJobs();
    return queued;
  }, [api, label, pollJobs, draftBrief, toast]);
  const applyDraft = useCallback((l: Lesson, draft: Draft, how: 'replace' | 'append', jobId?: string, reviewed = true) => {
    const scenes: Scene[] = draft.scenes.map((x) => ({ ...newScene(1), id: uid(), name: x.name, template: x.template, title: x.title, sub: x.sub, text: x.text }));
    const checks = draft.factChecks.map((text) => ({ id: uid(), text, done: false }));
    setData((dd) => ({
      ...dd,
      lessons: dd.lessons.map((x) => (x.id !== l.id ? x : {
        ...x, updatedAt: Date.now(),
        scenes: how === 'replace' ? scenes : [...x.scenes.filter((sc) => sc.text.trim() || sc.title.trim()), ...scenes],
        factChecks: how === 'replace' ? checks : [...x.factChecks, ...checks],
        aiDraft: jobId ? { jobId, reviewed } : x.aiDraft,
      })),
    }));
  }, []);
  applyDraftRef.current = applyDraft;
  const animateBody = useCallback((l: Lesson, o: AnimateOpts) => {
    const ids = l.scenes.map((_, i) => `scene-${String(i + 1).padStart(2, '0')}`);
    return {
      type: 'animate', ref: l.id, label: o.mode === 'sync' ? `Update script and timing: ${label(l)}` : o.mode === 'stills' ? `Refresh previews: ${label(l)}` : o.mode === 'scenes' && o.only.length === 1 ? `Change scene ${l.scenes.findIndex((sc) => sc.id === o.only[0]) + 1} of ${label(l)}` : `Animate ${label(l)}`,
      req: {
        number: l.number, title: l.title, pronunciations: l.pronunciations, mode: o.mode, note: o.note, style: o.style, history: o.history ?? [],
        scenes: l.scenes.map((sc) => ({ name: sc.name, title: sc.title, sub: sc.sub, template: sc.template, text: sc.text })),
        only: o.only.map((id) => ids[l.scenes.findIndex((sc) => sc.id === id)]).filter(Boolean),
      },
    };
  }, [label]);
  const startAnimate = useCallback(async (l: Lesson, o: AnimateOpts) => {
    await api('/project/api/jobs', animateBody(l, o));
    void pollJobs();
  }, [api, animateBody, pollJobs]);
  const addChat = useCallback((lessonId: string, sceneId: string, fn: (m: ChatMsg[]) => ChatMsg[]) => setData((d) => ({
    ...d, lessons: d.lessons.map((x) => (x.id === lessonId ? { ...x, chat: { ...x.chat, [sceneId]: fn(x.chat?.[sceneId] ?? []) } } : x)),
  })), []);
  const chatSend = useCallback(async (l: Lesson, sceneId: string, text: string) => {
    const history = (l.chat?.[sceneId] ?? []).filter((m) => m.role === 'user').map((m) => m.text);
    const user: ChatMsg = { id: uid(), role: 'user', text, at: Date.now() };
    const ai: ChatMsg = { id: uid(), role: 'ai', text: '', at: Date.now(), status: 'working' };
    addChat(l.id, sceneId, (m) => [...m, user, ai]);
    try {
      const job = await api('/project/api/jobs', animateBody(l, { mode: 'scenes', only: [sceneId], note: text, style: 'match', history }));
      addChat(l.id, sceneId, (m) => m.map((x) => (x.id === ai.id ? { ...x, jobId: job.id } : x)));
      void pollJobs();
    } catch (e) { addChat(l.id, sceneId, (m) => m.map((x) => (x.id === ai.id ? { ...x, status: 'failed', text: (e as Error).message } : x))); }
  }, [api, animateBody, addChat, pollJobs]);
  const chatUndo = useCallback(async (l: Lesson, sceneId: string, msgId: string) => {
    try {
      const n = `scene-${String(l.scenes.findIndex((sc) => sc.id === sceneId) + 1).padStart(2, '0')}`;
      await api('/project/api/animate/undo', { number: l.number, scene: n });
      addChat(l.id, sceneId, (m) => m.map((x) => (x.id === msgId ? { ...x, undone: true } : x)));
      toast('Went back to the previous version of the scene.', 'ready');
      await startAnimate(l, { mode: 'stills', only: [sceneId], note: '', style: 'match' });
    } catch (e) { toast((e as Error).message, 'attention'); }
  }, [api, addChat, startAnimate, toast]);
  /* keep each chat reply in step with its job (also after the page was reloaded while the job ran) */
  useEffect(() => {
    if (!jobs.length && !jobsRef.current.length) return;
    setData((d) => {
      let changed = false;
      const lessons = d.lessons.map((l) => {
        if (!l.chat) return l;
        let lchanged = false;
        const chat = Object.fromEntries(Object.entries(l.chat).map(([sid, msgs]) => [sid, msgs.map((m) => {
          if (m.status !== 'working' || !m.jobId) return m;
          const j = jobs.find((x) => x.id === m.jobId);
          if (!j || jobActive(j)) return m;
          lchanged = true;
          if (j.status === 'done') {
            const n = `scene-${String(l.scenes.findIndex((sc) => sc.id === sid) + 1).padStart(2, '0')}`;
            const r = j.result as { scenes?: { id: string; status: string; summary?: string }[]; warnings?: string[] } | undefined;
            const sc = r?.scenes?.find((x) => x.id === n);
            const fell = sc?.status === 'stub' || !!r?.warnings?.length;
            return { ...m, status: fell ? 'failed' as const : 'done' as const, text: fell ? `I couldn't make that change work (${r?.warnings?.[0] ?? 'the code did not pass the checks'}). The scene is unchanged or plain. Try describing it differently.` : sc?.summary ?? 'Done. The preview shows the new version.' };
          }
          return { ...m, status: 'failed' as const, text: j.status === 'cancelled' ? 'Cancelled.' : `Something went wrong: ${j.error ?? 'the request stopped'}` };
        })]));
        if (!lchanged) return l;
        changed = true;
        return { ...l, chat };
      });
      return changed ? { ...d, lessons } : d;
    });
  }, [jobs]);
  const startAlign = useCallback(async (l: Lesson) => {
    try {
      if (l.project) await api('/project/api/jobs', { type: 'align', lesson: l.number, label: `Align captions for ${label(l)}` });
      else {
        const video = await exportVideo(l);
        await api('/project/api/jobs', { type: 'align', project: l.courseId, video, label: `Align captions for ${label(l)}` });
      }
      toast(`Listening to ${label(l)} to time the captions. This takes about a minute.`, 'info');
      void pollJobs();
    } catch (e) { toast((e as Error).message, 'attention'); }
  }, [api, exportVideo, label, pollJobs, toast]);
  const revealFile = useCallback(async (url: string) => {
    try { await api('/project/api/reveal', { url }); } catch (e) { toast((e as Error).message, 'attention'); }
  }, [api, toast]);
  const outputPath = useCallback((l: Lesson, quality: RenderQuality) => {
    const ext = quality === 'master' ? 'mov' : 'mp4';
    const suffix = quality === 'high' ? '' : `-${quality}`;
    if (l.project) return `out/lesson-${l.number}-<date and time>${suffix}.${ext}`;
    const dir = l.exportDir ?? slugId(l.title || 'video', dataRef.current.lessons.filter((x) => x.courseId === l.courseId && x.exportDir).map((x) => x.exportDir!));
    return `projects/${l.courseId}/out/${dir}${suffix}.${ext}`;
  }, []);
  const effectiveMusic = useCallback((l: Lesson) => {
    if (l.noMusic) return { music: undefined, from: 'Video' as const, off: true };
    if (l.music) return { music: l.music, from: 'Video' as const, off: false };
    const c = data.courses.find((x) => x.id === l.courseId);
    if (c?.music) return { music: c.music, from: 'Project' as const, off: false };
    const tone = data.workspace.defaultTones?.[l.type];
    if (tone && project?.tones?.some((x) => x.id === tone)) return { music: { file: '', tone, ...DEFAULT_MUSIC }, from: 'Workspace' as const, off: false };
    return { music: undefined, from: 'none' as const, off: false };
  }, [data.courses, data.workspace.defaultTones, project?.tones]);
  const effectiveCaptionDelay = useCallback((l: Lesson) => {
    const c = data.courses.find((x) => x.id === l.courseId);
    if (l.captions.delay !== undefined) return { value: l.captions.delay, from: 'Video' as const };
    if (c?.captionDelay !== undefined) return { value: c.captionDelay, from: 'Project' as const };
    return { value: data.workspace.captionDelay ?? 0, from: 'Workspace' as const };
  }, [data.courses, data.workspace.captionDelay]);
  effectiveMusicRef.current = effectiveMusic;
  const cancelJob = useCallback((id: string) => { api(`/project/api/jobs/cancel?id=${encodeURIComponent(id)}`).then(() => pollJobs()).catch((e: Error) => toast(e.message, 'attention')); }, [api, pollJobs, toast]);

  const [paletteOpen, setPaletteOpen] = useState(false);

  const lesson = data.lessons.find((l) => l.id === data.currentLessonId);
  const course = lesson ? data.courses.find((c) => c.id === lesson.courseId) : undefined;

  const courseOf = useCallback((l: Lesson) => data.courses.find((c) => c.id === l.courseId), [data.courses]);
  const effectiveFormat = useCallback((l: Lesson): Format => l.format ?? courseOf(l)?.format ?? '16:9', [courseOf]);
  const effectiveVoice = useCallback((l: Lesson) => {
    if (l.voice) return { id: l.voice, from: 'Lesson' as const };
    const c = courseOf(l);
    return c?.voice ? { id: c.voice, from: 'Course' as const } : { id: data.workspace.voice, from: 'Workspace' as const };
  }, [data.workspace.voice, courseOf]);

  const uploadAssets = useCallback(async (courseId: string, files: File[]) => {
    const saved: Asset[] = [];
    for (const f of files) {
      const r = await fetch(`/project/api/assets?project=${encodeURIComponent(courseId)}&name=${encodeURIComponent(f.name)}`, {
        method: 'POST', headers: { 'x-content-studio': '1', 'Content-Type': 'application/octet-stream' }, body: f,
      });
      const body = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(body.error ?? `Couldn't save ${f.name} (${r.status}).`);
      saved.push(body as Asset);
    }
    setData((d) => ({ ...d, courses: d.courses.map((c) => (c.id === courseId ? { ...c, assets: [...saved, ...(c.assets ?? [])] } : c)) }));
    return saved;
  }, []);
  const uploadMusic = useCallback(async (courseId: string, file: File) => {
    const r = await fetch(`/project/api/assets?project=${encodeURIComponent(courseId)}&kind=music&name=${encodeURIComponent(file.name)}`, {
      method: 'POST', headers: { 'x-content-studio': '1', 'Content-Type': 'application/octet-stream' }, body: file,
    });
    const body = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(body.error ?? `Couldn't save ${file.name} (${r.status}).`);
    setData((d) => ({ ...d, courses: d.courses.map((c) => (c.id === courseId ? { ...c, audio: [body as Asset, ...(c.audio ?? [])] } : c)) }));
    return body as Asset;
  }, []);
  const removeAsset = useCallback(async (courseId: string, a: Asset) => {
    const r = await fetch(`/project/api/assets/remove?project=${encodeURIComponent(courseId)}&name=${encodeURIComponent(a.name)}`, { method: 'POST', headers: { 'x-content-studio': '1' } });
    if (!r.ok && r.status !== 404) throw new Error(`Couldn't remove ${a.name} (${r.status}).`);
    setData((d) => ({
      ...d,
      courses: d.courses.map((c) => (c.id === courseId ? { ...c, assets: (c.assets ?? []).filter((x) => x.url !== a.url) } : c)),
      lessons: d.lessons.map((l) => (l.courseId === courseId && l.scenes.some((s) => s.image === a.url) ? { ...l, scenes: l.scenes.map((s) => (s.image === a.url ? { ...s, image: undefined } : s)) } : l)),
    }));
  }, []);
  const effectiveKit = useCallback((l?: Lesson) => {
    const find = (id?: string) => data.kits.find((k) => k.id === id);
    if (l?.kitId && find(l.kitId)) return { kit: find(l.kitId), from: 'Lesson' as const };
    const c = l && data.courses.find((x) => x.id === l.courseId);
    if (c?.kitId && find(c.kitId)) return { kit: find(c.kitId), from: 'Course' as const };
    if (find(data.workspace.kitId)) return { kit: find(data.workspace.kitId), from: 'Workspace' as const };
    return { kit: undefined, from: 'none' as const };
  }, [data.kits, data.courses, data.workspace.kitId]);

  const value = useMemo<Store>(() => ({
    theme, resolvedTheme, setTheme,
    courses: data.courses, lessons: data.lessons, kits: data.kits, workspace: data.workspace, setWorkspace,
    lesson, course, openLesson,
    addCourse, updateCourse, deleteCourse, addModule, renameModule, addLesson, updateLesson, deleteLesson,
    courseOf, label, uploadAssets, removeAsset, uploadMusic, effectiveFormat, jobs, exportVideo, startVoice, startRender, cancelJob, startAlign, revealFile, outputPath, effectiveMusic, effectiveCaptionDelay,
    startCompress, startDraft, startDraftBatch, startAnimate, chatSend, chatUndo, applyDraft,
    tones: project?.tones ?? [],
    addKit, updateKit, deleteKit, effectiveVoice, effectiveKit, clearAll, project, projectState, reloadProject, reimportLesson,
    notices, markNoticesRead, toasts, toast, dismissToast, needsEngine,
    paletteOpen, setPaletteOpen,
  }), [theme, resolvedTheme, setTheme, data, setWorkspace, lesson, course, openLesson, addCourse, updateCourse, deleteCourse, addModule,
    renameModule, courseOf, label, uploadAssets, removeAsset, uploadMusic, effectiveFormat, jobs, exportVideo, startVoice, startRender, cancelJob,
    startAlign, revealFile, outputPath, effectiveMusic, effectiveCaptionDelay, startCompress, startDraft, startDraftBatch, startAnimate, chatSend, chatUndo, applyDraft,
    addLesson, updateLesson, deleteLesson, addKit, updateKit, deleteKit, effectiveVoice, effectiveKit, clearAll, project, projectState, reloadProject, reimportLesson, notices, markNoticesRead,
    toasts, toast, dismissToast, needsEngine, paletteOpen]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
