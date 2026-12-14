import { sceneSeconds, sceneVoiced, type AlignWord, type Lesson, type Scene } from './store';

/** Seconds of quiet before narration starts in a scene (studio/src/timeline.ts LEAD, 12 frames at 30 fps). */
const LEAD = 0.4;
const QUIZ_PAUSE = 5;

/** Where each narration clip starts inside its scene, as the studio lays it out. */
export function clipLayout(sc: Scene) {
  let at = LEAD;
  const multi = (sc.clips?.length ?? 0) > 1;
  return (sc.clips ?? []).map((c) => { const r = { ...c, at }; at += c.seconds + (multi ? QUIZ_PAUSE : 0); return r; });
}

const norm = (t: string) => t.replace(/\s+/g, ' ').trim();
const endsSentence = (w: string) => /[.!?]["”')\]]*$/.test(w);

/** When each script word is spoken (seconds from the start of the scene), from the voice alignment, if it still matches the script. */
export function alignedWords(sc: Scene): AlignWord[] | undefined {
  if (!sceneVoiced(sc) || !sc.clips?.length || !sc.align) return undefined;
  const out: AlignWord[] = [];
  const said: string[] = [];
  for (const c of clipLayout(sc)) {
    const a = sc.align[c.key];
    if (!a?.words.length) return undefined;
    said.push(a.words.map((w) => w.w).join(' '));
    for (const w of a.words) out.push({ w: w.w, s: c.at + w.s, e: c.at + w.e });
  }
  return norm(said.join(' ')) === norm(sc.text) ? out : undefined;
}

/** Without the alignment: spread the words over the part of the scene where the narrator speaks, weighting longer words and sentence ends. */
function estimatedWords(sc: Scene, secs: number): AlignWord[] {
  const toks = sc.text.trim().split(/\s+/).filter(Boolean);
  const clipSum = sc.clips?.reduce((a, c) => a + c.seconds, 0) ?? 0;
  const from = sceneVoiced(sc) ? LEAD : 0.2;
  const to = sceneVoiced(sc) ? Math.max(from + 1, LEAD + clipSum - 0.45) : Math.max(from + 1, secs - 0.2);
  const weight = toks.map((w) => w.length + 1 + (endsSentence(w) ? 5 : 0));
  const total = weight.reduce((a, b) => a + b, 0) || 1;
  let at = from;
  return toks.map((w, i) => { const span = ((to - from) * weight[i]) / total; const r = { w, s: at, e: at + span }; at += span; return r; });
}

export interface CaptionLine {
  scene: number;
  text: string;
  start: number;
  end: number;
  edited: boolean;
  /** When each word of the line starts, for highlighting (seconds on the lesson timeline). */
  wordTimes: number[];
  /** Timed from the real voice, not estimated. */
  synced: boolean;
}

/** Scenes with narration, and how many of them have their words timed from the voice. */
export function syncState(lesson: Lesson) {
  const spoken = lesson.scenes.filter((s) => s.text.trim());
  return { total: spoken.length, synced: spoken.filter((s) => alignedWords(s)).length, voiced: spoken.filter(sceneVoiced).length };
}

/**
 * Caption lines for a lesson or video, in seconds on its timeline. Words are timed from the voice when it has been
 * aligned, estimated otherwise; `delay` moves every line later (positive) or earlier, and per-line shifts and edits apply last.
 */
export function captionLines(lesson: Lesson, delay = 0): CaptionLine[] {
  const max = lesson.captions.maxChars;
  const secs = lesson.scenes.map(sceneSeconds);
  const out: Omit<CaptionLine, 'edited'>[] = [];
  let sceneStart = 0;
  lesson.scenes.forEach((sc, si) => {
    const aligned = alignedWords(sc);
    const toks = aligned ?? (sc.text.trim() ? estimatedWords(sc, secs[si]) : []);
    const groups: AlignWord[][] = [];
    let cur: AlignWord[] = [];
    toks.forEach((t, i) => {
      if (cur.length && ([...cur, t].map((x) => x.w).join(' ').length > max || t.s - cur[cur.length - 1].e > 1.2)) { groups.push(cur); cur = []; }
      cur.push(t);
      if (endsSentence(t.w) || i === toks.length - 1) { groups.push(cur); cur = []; }
    });
    groups.forEach((g, gi) => {
      const next = groups[gi + 1]?.[0];
      // Stay up a moment after the last word, but not into the next line.
      const end = Math.max(g[g.length - 1].e + 0.3, g[0].s + 0.6);
      out.push({
        scene: si, text: g.map((x) => x.w).join(' '), synced: !!aligned,
        start: sceneStart + g[0].s + delay, end: sceneStart + (next ? Math.min(end, next.s) : end) + delay,
        wordTimes: g.map((x) => sceneStart + x.s + delay),
      });
    });
    sceneStart += secs[si];
  });
  return out.map((l, i) => {
    const shift = lesson.captions.shifts[i] ?? 0;
    return {
      ...l, edited: lesson.captions.edits[i] !== undefined, text: lesson.captions.edits[i] ?? l.text,
      start: Math.max(0, l.start + shift), end: Math.max(0.2, l.end + shift), wordTimes: l.wordTimes.map((x) => x + shift),
    };
  });
}

/** The lines as the render needs them: seconds from the start of their own scene, kept inside it. */
export function exportLines(lesson: Lesson, delay: number) {
  const secs = lesson.scenes.map(sceneSeconds);
  const starts = secs.reduce<number[]>((a, x, i) => [...a, i ? a[i - 1] + secs[i - 1] : 0], []);
  return captionLines(lesson, delay).flatMap((l) => {
    const from = Math.max(0, l.start - starts[l.scene]);
    if (from >= secs[l.scene] - 0.2) return [];
    return [{ scene: lesson.scenes[l.scene].id, text: l.text, from: Math.round(from * 100) / 100, to: Math.round(Math.min(secs[l.scene], l.end - starts[l.scene]) * 100) / 100 }];
  });
}
