import { useCallback, useEffect, useMemo, useRef, useState, type PointerEvent as RPointerEvent } from 'react';
import { jobActive, jobsFor, voicedCount, fmtTime, isVoiced, MOTION, qualityKey, sceneVoiced, newScene, sceneSeconds, TEMPLATES, TRANSITIONS, uid, useStore, VOICES, type Lesson, type Scene } from '../store';
import { go, href } from '../router';
import { cx, Icon, InheritChip, Menu, MenuItem, Segmented } from '../components/ui';
import { SceneImagePicker } from '../components/ProjectDialog';
import { AnimateDialog } from '../components/AnimateDialog';
import { ReVoiceDialog } from '../components/ReVoiceDialog';
import { SceneChat } from '../components/SceneChat';
import { FADE as STUDIO_FADE, FPS, LivePlayer, sceneStartFrames, useStudioEntry, type LiveHandle } from '../components/LivePreview';
import { captionLines, ClipWave, LessonPicker, ScenePreview, WithLesson } from '../components/Common';
import { clipLayout } from '../captions';
import { MusicPanel, musicName, musicUrl, useMusicPlayer } from '../components/Music';

type Aspect = '16:9' | '9:16' | '1:1';

export function Timeline() {
  return <WithLesson screen="Scenes & Timeline">{(l) => <Editor key={l.id} l={l} />}</WithLesson>;
}

/** Where a trigger phrase falls in the scene, estimated from its position in the narration. */
function triggerTimes(sc: Scene, start: number, secs: number) {
  const text = sc.text.toLowerCase();
  return sc.triggers.map((phrase) => {
    const i = text.indexOf(phrase.toLowerCase());
    return { phrase, at: i < 0 ? start : start + (i / Math.max(1, text.length)) * secs, found: i >= 0 };
  });
}

function Editor({ l }: { l: Lesson }) {
  const s = useStore();
  const kit = s.effectiveKit(l).kit;
  const [t, setT] = useState(0);
  const [rate, setRate] = useState(0); // 0 = paused; negative = reverse
  const [aspect, setAspect] = useState<Aspect>(() => s.effectiveFormat(l));
  const [snap, setSnap] = useState(true);
  const [zoom, setZoom] = useState(4);
  const [selected, setSelected] = useState(l.scenes[0]?.id ?? '');
  const [redo, setRedo] = useState(false);
  const [reVoice, setReVoice] = useState<{ ids?: string[] } | null>(null);
  const [follow, setFollow] = useState(true);
  const [phrase, setPhrase] = useState('');

  const scenes = l.scenes;
  // The real lesson from the studio, played live. `live` only when its scenes line up with the script's.
  const { entry, Player } = useStudioEntry(l.number);
  const live = !!entry && !!Player && entry.PLAN.scenes.length === l.scenes.length;
  const [view, setView] = useState<'scene' | 'lesson' | 'still'>('scene');
  const liveHandle = useRef<LiveHandle>(null);
  const lastFrame = useRef(0);
  const livePlaying = live && view !== 'still';
  // Scene lengths from the studio's own plan, so the timeline matches what the player (and a render) really does.
  const secs = useMemo(() => (live ? entry!.PLAN.scenes.map((p, i, a) => (p.durationInFrames - (i < a.length - 1 ? STUDIO_FADE : 0)) / FPS) : scenes.map(sceneSeconds)), [scenes, live, entry]);
  const starts = useMemo(() => secs.reduce<number[]>((a, x, i) => [...a, i ? a[i - 1] + secs[i - 1] : 0], []), [secs]);
  const total = Math.max(1, secs.reduce((a, b) => a + b, 0));
  const currentIdx = Math.max(0, starts.findIndex((st, i) => t >= st && (i === scenes.length - 1 || t < starts[i + 1])));
  const current = scenes[currentIdx];
  const selIdx = Math.max(0, scenes.findIndex((x) => x.id === selected));
  const sel = scenes[selIdx] ?? current;
  const delay = s.effectiveCaptionDelay(l).value;
  const lines = useMemo(() => captionLines(l, delay), [l, delay]);
  const voiced = isVoiced(l);
  const withText = l.scenes.filter((x) => x.text.trim());
  const voicedN = withText.filter((x) => sceneVoiced(x)).length;
  const missingN = withText.length - voicedN;
  const voiceJob = jobsFor(s.jobs, l).find((j) => j.type === 'voice' && jobActive(j));
  const bed = s.effectiveMusic(l).music;
  const player = useMusicPlayer(bed ? musicUrl(l.courseId, bed, total) : undefined);

  /* Real narration: while playing at normal speed, the scene's clip under the playhead plays in sync. */
  const audio = useRef<HTMLAudioElement | null>(null);
  const audioKey = useRef('');
  const stopAudio = () => { audio.current?.pause(); audio.current = null; audioKey.current = ''; };
  useEffect(() => stopAudio, []);
  useEffect(() => {
    if (rate !== 1 || !current || !sceneVoiced(current)) { stopAudio(); return; }
    const u = t - starts[currentIdx];
    const clip = clipLayout(current).find((c) => u >= c.at && u < c.at + c.seconds);
    if (!clip) { stopAudio(); return; }
    const key = `${current.id}:${clip.key}`;
    if (audioKey.current !== key) {
      stopAudio();
      const a = new Audio(clip.url);
      a.currentTime = u - clip.at;
      a.play().catch(() => {});
      audio.current = a;
      audioKey.current = key;
    } else if (audio.current && Math.abs(audio.current.currentTime - (u - clip.at)) > 0.35) {
      audio.current.currentTime = u - clip.at; // after a seek, stay in sync
    }
  }, [rate, t, current, currentIdx, starts]);
  const triggers = useMemo(() => scenes.flatMap((sc, i) => triggerTimes(sc, starts[i], secs[i])), [scenes, starts, secs]);

  /* Music: plays under the narration at the set volume, dipping while the narrator speaks. */
  const tRef = useRef(0);
  tRef.current = t;
  useEffect(() => {
    if (rate === 1 && bed && player.state === 'ready') player.play(bed.volume / 100, tRef.current);
    else player.stop();
  }, [rate, bed?.file, bed?.tone, player.state]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!bed || !player.playing) return;
    const u = t - starts[currentIdx];
    const talking = !!current && sceneVoiced(current) && clipLayout(current).some((c) => u >= c.at && u < c.at + c.seconds);
    player.setLevel(bed.volume / 100, bed.duck && talking);
  }, [t, bed?.volume, bed?.duck, player.playing]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { if (rate !== 0 && follow && current) setSelected(current.id); }, [current, rate, follow]);
  useEffect(() => { if (t > total) setT(total); }, [t, total]);

  /* playback loop */
  useEffect(() => {
    if (rate === 0) return;
    let last = performance.now();
    let raf = 0;
    const step = (now: number) => {
      // The first frame's timestamp can be earlier than `last`; a negative step would stop playback at 00:00.
      const dt = Math.max(0, (now - last) / 1000);
      last = Math.max(last, now);
      setT((x) => {
        const n = x + dt * rate;
        if (rate > 0 && n >= total) { setRate(0); return total; }
        if (rate < 0 && n <= 0) { setRate(0); return 0; }
        return n;
      });
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [rate, total]);

  const togglePlay = useCallback(() => { setRate((r) => (r === 0 ? 1 : 0)); setT((x) => (x >= total ? 0 : x)); }, [total]);
  const forward = useCallback(() => setRate((r) => (r <= 0 ? 1 : Math.min(8, r * 2))), []);
  const back = useCallback(() => setRate((r) => (r >= 0 ? -1 : Math.max(-8, r * 2))), []);

  /* keyboard: J/K/L, Space, arrows */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement).tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || e.ctrlKey || e.metaKey) return;
      const k = e.key.toLowerCase();
      if (k === ' ' || k === 'k') { e.preventDefault(); if (livePlaying) liveHandle.current?.toggle(); else if (k === 'k') setRate(0); else togglePlay(); }
      else if (k === 'l') forward();
      else if (k === 'j') back();
      else if (k === 'arrowright') { e.preventDefault(); setT((x) => Math.min(total, x + (e.shiftKey ? 1 : 1 / 30))); }
      else if (k === 'arrowleft') { e.preventDefault(); setT((x) => Math.max(0, x - (e.shiftKey ? 1 : 1 / 30))); }
      else if (k === 's') setSnap((v) => !v);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [togglePlay, forward, back, total, livePlaying]);

  const snapPoints = useMemo(() => [...starts, total, ...triggers.map((x) => x.at)], [starts, total, triggers]);
  const seek = useCallback((target: number) => {
    let n = Math.min(total, Math.max(0, target));
    if (snap) {
      const threshold = total * 0.012 * (4 / zoom);
      const near = snapPoints.reduce((best, p) => (Math.abs(p - n) < Math.abs(best - n) ? p : best), Infinity);
      if (Math.abs(near - n) <= threshold) n = near;
    }
    setT(n);
  }, [snap, snapPoints, total, zoom]);

  /* the player is the clock while it plays the whole lesson: the playhead and the selected scene follow it */
  const startsRef = useRef<number[]>([]);
  startsRef.current = starts;
  const lastTick = useRef(0);
  const onFrame = useCallback((f: number) => {
    lastFrame.current = f;
    // The timeline redraws at about 10 frames a second while the lesson plays: enough for the playhead, and the player is not disturbed.
    const now = performance.now();
    if (now - lastTick.current < 90) return;
    lastTick.current = now;
    const sec = f / FPS;
    setT(sec);
    if (follow) { const st = startsRef.current; let k = 0; for (let i = 0; i < st.length; i++) if (sec >= st[i]) k = i; const id = scenes[k]?.id; if (id) setSelected((x) => (x === id ? x : id)); }
  }, [follow, scenes]);
  useEffect(() => {
    if (!livePlaying || view !== 'lesson') return;
    const want = Math.round(t * FPS);
    if (Math.abs(want - lastFrame.current) > 2) { lastFrame.current = want; liveHandle.current?.seekTo(want); }
  }, [t, livePlaying, view]);
  useEffect(() => {
    if (!livePlaying || view !== 'lesson') return;
    const id = window.setTimeout(() => { lastFrame.current = Math.round(t * FPS); liveHandle.current?.seekTo(lastFrame.current); }, 80);
    return () => window.clearTimeout(id);
  }, [view, livePlaying]); // eslint-disable-line react-hooks/exhaustive-deps

  const selectScene = (id: string) => {
    const i = scenes.findIndex((x) => x.id === id);
    setSelected(id);
    setFollow(true);
    // In the whole-lesson player a scene's first frames are still the previous scene fading out: land just after the cross-fade.
    setT(starts[i] + (livePlaying && view === 'lesson' && i > 0 ? STUDIO_FADE / FPS : 0));
    if (rate !== 0) setRate(1);
  };

  const setScene = (id: string, p: Partial<Scene>) => s.updateLesson(l.id, (x) => ({ scenes: x.scenes.map((sc) => (sc.id === id ? { ...sc, ...p } : sc)) }));

  /** Splits the narration at the word under the playhead. */
  const split = () => {
    const i = currentIdx;
    const sc = scenes[i];
    if (sceneVoiced(sc)) { s.toast(`${sc.name} is voiced, so splitting it here would no longer match its audio. Split it in the project's script and re-voice it.`, 'attention'); return; }
    const ws = sc.text.trim().split(/\s+/).filter(Boolean);
    const at = Math.round(((t - starts[i]) / secs[i]) * ws.length);
    if (ws.length < 4 || at < 2 || ws.length - at < 2) { s.toast('Move the playhead inside a scene with narration, at least two words from either end.', 'attention'); return; }
    const a = ws.slice(0, at).join(' '), b = ws.slice(at).join(' ');
    const inText = (txt: string) => (p: string) => txt.toLowerCase().includes(p.toLowerCase());
    const second: Scene = { ...sc, id: uid(), name: `${sc.name} (part 2)`, text: b, triggers: sc.triggers.filter(inText(b)) };
    s.updateLesson(l.id, (x) => ({ scenes: [...x.scenes.slice(0, i), { ...sc, text: a, triggers: sc.triggers.filter(inText(a)) }, second, ...x.scenes.slice(i + 1)] }));
    setSelected(second.id);
    s.toast(`Split ${sc.name} after "${ws[at - 1]}".`, 'ready');
  };

  const addScene = () => {
    const sc = newScene(scenes.length + 1);
    s.updateLesson(l.id, (x) => ({ scenes: [...x.scenes, sc] }));
    setSelected(sc.id);
  };

  const addTrigger = () => {
    const p = phrase.trim();
    if (!p || !sel) return;
    if (!sel.text.toLowerCase().includes(p.toLowerCase())) { s.toast(`"${p}" isn't in this scene's narration. Triggers must be words the narrator says.`, 'attention'); return; }
    if (!sel.triggers.some((x) => x.toLowerCase() === p.toLowerCase())) setScene(sel.id, { triggers: [...sel.triggers, p] });
    setPhrase('');
  };

  /* caption under the playhead, highlighted word by word */
  const line = lines.find((x) => t >= x.start && t < x.end);
  const lineWords = line?.text.split(' ') ?? [];
  const spoken = line ? (line.edited ? Math.floor(((t - line.start) / Math.max(0.1, line.end - line.start)) * lineWords.length) : line.wordTimes.filter((x) => x <= t).length) : 0;
  const markerAt = triggers.find((tr) => tr.found && t >= tr.at && t - tr.at < 1.5);
  const motionOverridden = !!sel?.motion && sel.motion !== s.workspace.motion;
  const eff = s.effectiveVoice(l);
  const narrow = aspect === '9:16' ? 'max-w-[30%]' : aspect === '1:1' ? 'max-w-[54%]' : '';

  return (
    <div className="p-4 lg:p-5 flex flex-col gap-4">
      <div className="card !rounded-lg flex flex-wrap items-center justify-between gap-3 px-4 py-2.5">
        <div className="flex flex-wrap items-center gap-3">
          <LessonPicker lesson={l} />
          <span className="font-mono text-mono-sm px-2 py-0.5 rounded-full bg-surface border border-outline text-on-surface-variant num" title={voiced ? 'From the voiced clips' : 'Estimated at 150 words a minute'}>{voiced ? '' : '~'}{fmtTime(total)}</span>
          <Menu align="left" className="w-[340px]" trigger={({ toggle }) => (
            <button type="button" onClick={toggle} className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-surface border border-outline hover:border-primary text-on-surface-variant font-label text-label-sm" aria-label="Voice and voicing">
              <Icon name={voiceJob ? 'progress_activity' : 'graphic_eq'} size={14} className={voiceJob ? 'animate-spin text-primary' : 'text-primary'} />
              Voice: {VOICES[eff.id].name} <span className="text-on-surface">· {eff.from === 'Lesson' ? 'this lesson' : `from ${eff.from === 'Course' ? 'project' : 'Workspace'}`}</span> <Icon name="expand_more" size={14} />
            </button>
          )}>
            {(close) => (
              <>
                <p className="px-2.5 pt-1.5 pb-1 font-label text-label-sm text-on-surface-variant">Voice for {s.label(l)}</p>
                {(Object.keys(VOICES) as (keyof typeof VOICES)[]).map((id) => (
                  <MenuItem key={id} icon={eff.id === id ? 'check_circle' : 'radio_button_unchecked'} onClick={() => { close(); if (eff.id !== id) { s.updateLesson(l.id, { voice: id }); s.toast(`${VOICES[id].name} will voice ${s.label(l)}.${voicedN ? ' Choose Re-voice to replace the voice that is already there.' : ''}`, 'info'); } }}>
                    {VOICES[id].name}{eff.id === id ? ' · current' : ''}
                  </MenuItem>
                ))}
                <div className="my-1 border-t border-outline-variant" />
                {missingN > 0 && <MenuItem icon="graphic_eq" onClick={() => { close(); void s.startVoice(l); }}>Voice {missingN} scene{missingN === 1 ? '' : 's'} with {VOICES[eff.id].name.split(' (')[0]}</MenuItem>}
                {voicedN > 0 && <MenuItem icon="restart_alt" onClick={() => { close(); setReVoice({}); }}>Re-voice {voicedN === l.scenes.filter((x) => x.text.trim()).length ? 'all ' : ''}{voicedN} scene{voicedN === 1 ? '' : 's'} with another voice…</MenuItem>}
                {missingN === 0 && voicedN === 0 && <p className="px-2.5 py-1.5 text-body-sm text-on-surface-variant">Write the script first.</p>}
                <MenuItem icon="mic" onClick={() => { close(); go('voice'); }}>Open Voice Studio (preview, record your voice)</MenuItem>
              </>
            )}
          </Menu>
          {voiceJob ? (
            <button type="button" onClick={() => s.cancelJob(voiceJob.id)} className="btn-secondary !min-h-[30px] !px-3" title="Stop voicing">{voiceJob.status === 'queued' ? 'Voicing queued' : `${voiceJob.step} · ${Math.round(voiceJob.progress * 100)}%`} · Cancel</button>
          ) : missingN > 0 && (
            <button type="button" onClick={() => void s.startVoice(l)} className="btn-primary !min-h-[30px] !px-3"><Icon name="graphic_eq" size={16} /> Voice {missingN} scene{missingN === 1 ? '' : 's'}</button>
          )}
        </div>
        <div className="flex items-center gap-2.5">
          <Segmented label="Video format" mono value={aspect} onChange={(v) => { setAspect(v); if (!l.project) s.updateLesson(l.id, { format: v === s.courseOf(l)?.format ? undefined : v }); }} options={[{ value: '16:9', label: '16:9' }, { value: '9:16', label: '9:16' }, { value: '1:1', label: '1:1' }]} />
          <button type="button" onClick={() => go('captions')} className="btn-secondary"><Icon name="closed_caption" size={16} /> Captions</button>
          <button type="button" onClick={() => s.startRender(l, qualityKey(l.quality ?? s.workspace.quality))} className="btn-primary" title={l.project ? 'Renders the lesson as designed, in 16:9' : undefined}><Icon name="movie" size={16} /> Render {l.project ? '16:9' : aspect}</button>
        </div>
      </div>

      <section className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        <aside aria-label="Scene list" className="lg:col-span-3 card p-4 flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h2 className="font-title text-title-md text-on-surface">Scenes ({scenes.length})</h2>
            <button type="button" onClick={addScene} title="Add scene" aria-label="Add scene" className="w-8 h-8 rounded-md bg-surface border border-outline hover:bg-surface-container-high flex items-center justify-center text-on-surface">
              <Icon name="add" size={18} />
            </button>
          </div>
          <div className="flex flex-col gap-2 overflow-auto max-h-[420px] pr-1">
            {scenes.map((sc, i) => {
              const active = sc.id === sel?.id;
              return (
                <button key={sc.id} type="button" aria-current={active} onClick={() => selectScene(sc.id)}
                  className={cx('w-full text-left rounded-md border p-2.5 flex items-center gap-3 transition-colors', active ? 'bg-primary text-on-primary border-primary' : 'bg-surface hover:bg-surface-container-low border-outline-variant')}>
                  <span className="relative shrink-0 w-14">
                    <ScenePreview scene={sc} kit={kit} small />
                    {i === currentIdx && rate !== 0 && <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-accent ring-2 ring-surface" aria-label="Playing" />}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className={cx('block text-body-sm font-medium truncate', active ? 'text-on-primary' : 'text-on-surface')}>{String(i + 1).padStart(2, '0')} · {sc.name}</span>
                    <span className={cx('block font-mono text-mono-sm num truncate', active ? 'text-accent dark:text-on-primary/80' : 'text-on-surface-variant')}>~{fmtTime(secs[i])} · {sc.template}</span>
                  </span>
                </button>
              );
            })}
          </div>
        </aside>

        <div className="lg:col-span-6 flex flex-col gap-4">
        <div className="card p-4 flex flex-col justify-between gap-3">
          {entry && Player && (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Segmented label="Preview" value={view} onChange={setView} options={[{ value: 'scene', label: 'Animated scene' }, { value: 'lesson', label: 'Whole lesson' }, { value: 'still', label: 'Still image' }]} />
              <span className="font-label text-label-sm text-on-surface-variant">{!live ? `The studio lesson has ${entry.PLAN.scenes.length} scenes, the script ${scenes.length}: use "Just update the script and timing" in the Animate dialog.` : view === 'still' ? 'One frame, not animated.' : 'The real animation, with your narration. Music is not included.'}</span>
            </div>
          )}
          {livePlaying && Player ? (
            <LivePlayer ref={liveHandle} entry={entry!} Player={Player} view={view as 'scene' | 'lesson'} sceneId={sel?.id ?? ''} onFrame={onFrame} />
          ) : (<>
          <div onClick={togglePlay} className="cursor-pointer">
            <ScenePreview scene={current} kit={kit} lowerThird={false} caption={undefined}>
              {aspect === '16:9' ? (
                <>
                  <div className="pointer-events-none absolute inset-4 border border-dashed border-white/40 rounded" aria-hidden="true"><span className="absolute top-1.5 left-2 font-mono text-mono-sm text-media-on-variant">16:9 safe</span></div>
                  <div className="pointer-events-none absolute inset-y-2 left-1/2 -translate-x-1/2 w-[31.6%] border border-dashed border-brand-yellow/60 rounded" aria-hidden="true"><span className="absolute top-1.5 left-1.5 font-mono text-mono-sm text-brand-yellow">9:16</span></div>
                </>
              ) : (
                <div className="pointer-events-none absolute inset-y-0 left-1/2 -translate-x-1/2 border-2 border-dashed border-brand-yellow rounded transition-all duration-surface-enter"
                  style={{ width: aspect === '9:16' ? '31.64%' : '56.25%', boxShadow: '0 0 0 9999px rgba(7,10,46,0.6)' }} aria-hidden="true">
                  <span className="absolute top-1.5 left-1.5 font-mono text-mono-sm text-brand-yellow">{aspect} safe</span>
                </div>
              )}
              {current?.title && !current.preview && (
                <div className={cx('absolute px-3.5 py-2 rounded-md bg-brand-navy-deep/85 border-l-4 border-brand-yellow backdrop-blur-md', aspect === '16:9' ? 'bottom-14 left-6 max-w-[60%]' : `bottom-14 left-1/2 -translate-x-1/2 ${narrow}`)}>
                  <p className="font-headline text-title-md text-media-on truncate">{current.title}</p>
                  {current.sub && <p className="text-body-sm text-media-on-variant truncate">{current.sub}</p>}
                </div>
              )}
              {line && (
                <div className="absolute bottom-3 inset-x-6 flex items-center justify-center">
                  <p className={cx('px-3.5 py-1.5 rounded-md bg-brand-navy-deep/90 border border-white/15 text-body-sm text-media-on text-center', narrow)}>
                    {lineWords.map((w, i) => <span key={i} className={cx(i < spoken && 'text-brand-yellow font-semibold')}>{w} </span>)}
                  </p>
                </div>
              )}
              {markerAt && <span className="absolute top-12 right-3 chip bg-brand-yellow text-brand-navy-deep border-brand-yellow animate-surface-enter"><Icon name="bolt" size={14} /> "{markerAt.phrase}"</span>}
              {rate === 0 && <span className="absolute top-3 right-3 chip bg-brand-navy-deep/70 border-white/20 text-media-on" aria-hidden="true"><Icon name="pause" size={14} /> Paused · Space to play</span>}
            </ScenePreview>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 px-1">
            <div className="flex items-center gap-1.5">
              <button type="button" onClick={back} title="Rewind (J)" aria-label="Rewind (J)" className={cx('w-9 h-9 rounded-md border flex items-center justify-center', rate < 0 ? 'bg-primary text-on-primary border-primary' : 'bg-surface border-outline hover:bg-surface-container-high text-on-surface')}><Icon name="fast_rewind" size={18} /></button>
              <button type="button" onClick={togglePlay} title="Play / Pause (K or Space)" aria-label={rate === 0 ? 'Play' : 'Pause'} className="w-10 h-10 rounded-md bg-primary text-on-primary flex items-center justify-center hover:opacity-90"><Icon name={rate === 0 ? 'play_arrow' : 'pause'} size={22} /></button>
              <button type="button" onClick={forward} title="Forward (L)" aria-label="Fast forward (L)" className={cx('w-9 h-9 rounded-md border flex items-center justify-center', rate > 1 ? 'bg-primary text-on-primary border-primary' : 'bg-surface border-outline hover:bg-surface-container-high text-on-surface')}><Icon name="fast_forward" size={18} /></button>
              {rate !== 0 && rate !== 1 && <span className="font-mono text-mono-sm text-primary num ml-1">{rate}×</span>}
            </div>
            <div className="flex items-center gap-2 font-mono text-mono-md num">
              <span className="text-primary font-semibold">{fmtTime(t, true)}</span><span className="text-on-surface-variant">/</span><span className="text-on-surface-variant">{fmtTime(total, true)}</span>
            </div>
            {(!!current && sceneVoiced(current))
              ? <span className="font-label text-label-sm text-on-surface-variant flex items-center gap-1"><Icon name="volume_up" size={14} className="text-primary" /> Your narration plays at 1× speed</span>
              : <span className="font-label text-label-sm text-on-surface-variant flex items-center gap-1"><Icon name="volume_off" size={14} /> Silent preview · estimated timing</span>}
          </div>
          </>)}
        </div>
        {sel && <SceneChat l={l} scene={sel} index={selIdx} />}
        </div>

        {sel && (
          <aside aria-label="Scene inspector" className="lg:col-span-3 card p-4 flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <h2 className="font-title text-title-md text-on-surface">Inspector · {String(selIdx + 1).padStart(2, '0')}</h2>
              <span className={cx('chip !px-2 !py-0.5', motionOverridden ? 'bg-accent/30 border-accent text-on-surface' : 'bg-surface border-outline text-on-surface-variant')}>{motionOverridden ? 'Overridden' : 'Inherited'}</span>
            </div>
            <div className="flex flex-col gap-3">
              {sel.text.trim() && (
                <div className="rounded-md bg-surface border border-outline-variant p-2.5 flex flex-col gap-1.5">
                  <span className="text-body-sm text-on-surface flex items-center gap-1.5"><Icon name="graphic_eq" size={16} className="text-primary" /> {sceneVoiced(sel) ? `Voiced · ${fmtTime(sel.clips?.reduce((a, c) => a + c.seconds, 0) ?? 0)}` : sel.voicedSeconds !== undefined ? 'Voiced, but the script changed' : 'Not voiced yet'}</span>
                  {sceneVoiced(sel)
                    ? <button type="button" disabled={!!voiceJob} onClick={() => setReVoice({ ids: [sel.id] })} className="btn-secondary !min-h-[32px]">Re-voice this scene…</button>
                    : <button type="button" disabled={!!voiceJob} onClick={() => void s.startVoice(l, [sel.id], sel.voicedSeconds !== undefined ? { replace: true } : undefined)} className="btn-secondary !min-h-[32px]">Voice this scene with {VOICES[eff.id].name.split(' (')[0]}</button>}
                </div>
              )}
              {l.animate && (
                <div className="rounded-md bg-surface border border-outline-variant p-2.5 flex flex-col gap-1.5">
                  <span className="text-body-sm text-on-surface flex items-center gap-1.5"><Icon name="animation" size={16} className="text-primary" /> {l.animate.scenes[sel.id] === 'ai' ? 'Animated by Claude' : 'Plain layout so far'}</span>
                  <button type="button" onClick={() => setRedo(true)} className="btn-secondary !min-h-[32px]">{l.animate.scenes[sel.id] === 'ai' ? 'Redo this animation…' : 'Animate this scene…'}</button>
                </div>
              )}
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm text-on-surface-variant">Template</span>
                <select value={sel.template} onChange={(e) => setScene(sel.id, { template: e.target.value })} className="field">{TEMPLATES.map((x) => <option key={x}>{x}</option>)}</select>
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm text-on-surface-variant">On-screen title</span>
                <input value={sel.title} onChange={(e) => setScene(sel.id, { title: e.target.value })} className="field" />
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm text-on-surface-variant">Subtitle</span>
                <input value={sel.sub} onChange={(e) => setScene(sel.id, { sub: e.target.value })} className="field" />
              </label>
              <SceneImagePicker lessonCourseId={l.courseId} value={sel.image} onChange={(image) => setScene(sel.id, { image })} />
              <div className="flex flex-col gap-1.5">
                <span className="font-label text-label-sm text-on-surface-variant">Animation triggers</span>
                <div className="rounded-md bg-surface border border-outline-variant p-2.5 flex flex-col gap-1.5">
                  {sel.triggers.length === 0 && <p className="text-body-sm text-on-surface-variant">None. Animations start with the scene.</p>}
                  {triggerTimes(sel, starts[selIdx], secs[selIdx]).map((tr) => (
                    <div key={tr.phrase} className="flex items-center justify-between gap-1 text-body-sm">
                      <button type="button" onClick={() => { setFollow(false); setT(tr.at); }} className="text-on-surface truncate flex items-center gap-1.5 hover:text-primary text-left" title="Jump to phrase">
                        <Icon name="bolt" size={14} className={tr.found ? 'text-accent' : 'text-status-attention'} />"{tr.phrase}"
                      </button>
                      <span className="flex items-center gap-1">
                        <span className={cx('font-mono text-mono-sm num', tr.found ? 'text-primary' : 'text-status-attention')}>{tr.found ? fmtTime(tr.at) : 'not in text'}</span>
                        <button type="button" onClick={() => setScene(sel.id, { triggers: sel.triggers.filter((x) => x !== tr.phrase) })} className="icon-btn !w-6 !h-6" aria-label={`Remove trigger ${tr.phrase}`}><Icon name="close" size={14} /></button>
                      </span>
                    </div>
                  ))}
                  <div className="flex gap-1.5 pt-1">
                    <input value={phrase} onChange={(e) => setPhrase(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && addTrigger()} placeholder="A phrase from the narration" aria-label="Trigger phrase" className="field !min-h-[30px] !py-0.5 flex-1" />
                    <button type="button" onClick={addTrigger} disabled={!phrase.trim()} className="btn-secondary !min-h-[30px] !px-2.5">Add</button>
                  </div>
                </div>
              </div>
              <div className="flex flex-col gap-1">
                <div className="flex items-center justify-between">
                  <span className="font-label text-label-sm text-on-surface-variant">Motion style</span>
                  <InheritChip from="Workspace" overridden={motionOverridden} onReset={() => setScene(sel.id, { motion: undefined })} />
                </div>
                <select value={sel.motion ?? s.workspace.motion} onChange={(e) => setScene(sel.id, { motion: e.target.value === s.workspace.motion ? undefined : e.target.value })} className={cx('field', motionOverridden && '!border-primary')}>
                  {MOTION.map((m) => <option key={m} value={m}>{m}{m === s.workspace.motion ? ' (Workspace)' : ''}</option>)}
                </select>
              </div>
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm text-on-surface-variant">Transition in</span>
                <select value={sel.transition ?? TRANSITIONS[0]} onChange={(e) => setScene(sel.id, { transition: e.target.value })} className="field">{TRANSITIONS.map((x) => <option key={x}>{x}</option>)}</select>
              </label>
            </div>
          </aside>
        )}
      </section>

      <Tracks l={l} scenes={scenes} starts={starts} secs={secs} total={total} t={t} zoom={zoom} setZoom={setZoom} snap={snap} setSnap={setSnap}
        selected={sel?.id ?? ''} onSelect={selectScene} seek={(x) => { setFollow(true); seek(x); }} split={split}
        triggers={triggers} lines={lines} music={bed ? `${musicName(bed, s.tones)} · ${bed.volume}%${bed.duck ? ' · lowers under the voice' : ''}` : undefined} brand={kit?.name} />
      <MusicPanel l={l} player={player} />
      {redo && sel && <AnimateDialog l={l} only={[sel.id]} onClose={() => setRedo(false)} />}
      {reVoice && <ReVoiceDialog l={l} sceneIds={reVoice.ids} onClose={() => setReVoice(null)} />}
    </div>
  );
}

/* ------------------------------------------------------------------ tracks */

function Tracks({ l, scenes, starts, secs, total, t, zoom, setZoom, snap, setSnap, selected, onSelect, seek, split, triggers, lines, music, brand }: {
  l: Lesson; scenes: Scene[]; starts: number[]; secs: number[]; total: number; t: number; zoom: number; setZoom: (z: number) => void; snap: boolean; setSnap: (v: boolean) => void;
  selected: string; onSelect: (id: string) => void; seek: (t: number) => void; split: () => void;
  triggers: { phrase: string; at: number; found: boolean }[]; lines: ReturnType<typeof captionLines>; music?: string; brand?: string;
}) {
  const inner = useRef<HTMLDivElement>(null);
  const dragging = useRef(false);
  const pct = (x: number) => `${(x / total) * 100}%`;
  const toTime = (clientX: number) => { const r = inner.current!.getBoundingClientRect(); return ((clientX - r.left) / r.width) * total; };
  const onDown = (e: RPointerEvent) => {
    if ((e.target as HTMLElement).closest('[data-scene-block]') && !e.altKey) return;
    dragging.current = true;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    seek(toTime(e.clientX));
  };
  const onMove = (e: RPointerEvent) => { if (dragging.current) seek(toTime(e.clientX)); };
  const onUp = () => { dragging.current = false; };

  const base = total <= 60 ? 10 : total <= 180 ? 30 : 60;
  const tickStep = Math.max(5, Math.round(base / (zoom / 4)));
  const ticks = Array.from({ length: Math.floor(total / tickStep) + 1 }, (_, i) => i * tickStep);
  const brandEdge = Math.min(4, total / 6);

  const labels = [
    { icon: 'view_carousel', label: 'Scenes', h: 'h-10' }, { icon: 'mic', label: 'Narration', h: 'h-10' },
    { icon: 'closed_caption', label: 'Captions', h: 'h-8' }, { icon: 'music_note', label: 'Music', h: 'h-8' }, { icon: 'branding_watermark', label: 'Brand', h: 'h-7' },
  ];

  return (
    <section aria-label="Multi-track timeline" className="card p-4 flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button type="button" aria-pressed={snap} onClick={() => setSnap(!snap)} title="Toggle snapping (S)"
            className={cx('btn !min-h-[32px] !px-3', snap ? 'bg-primary text-on-primary' : 'bg-surface border border-outline text-on-surface hover:bg-surface-container-high')}>
            <Icon name={snap ? 'join_inner' : 'join'} size={16} /> Snapping {snap ? 'on' : 'off'}
          </button>
          <button type="button" onClick={split} title="Split the scene's narration at the playhead" className="btn-secondary !min-h-[32px] !px-3"><Icon name="content_cut" size={16} /> Split</button>
          <span className="hidden md:inline font-label text-label-sm text-on-surface-variant ml-2">Click or drag on the tracks to move the playhead.</span>
        </div>
        <div className="flex items-center gap-2">
          <button type="button" className="icon-btn !w-8 !h-8" aria-label="Zoom out" onClick={() => setZoom(Math.max(4, zoom - 1))}><Icon name="zoom_out" size={18} /></button>
          <input type="range" min={4} max={12} value={zoom} onChange={(e) => setZoom(Number(e.target.value))} aria-label="Timeline zoom" className="w-28 accent-[rgb(var(--primary))]" />
          <button type="button" className="icon-btn !w-8 !h-8" aria-label="Zoom in" onClick={() => setZoom(Math.min(12, zoom + 1))}><Icon name="zoom_in" size={18} /></button>
        </div>
      </div>

      <div className="relative rounded-lg bg-surface border border-outline-variant p-3 flex gap-3">
        <div className="w-24 shrink-0 flex flex-col gap-2 pt-7">
          {labels.map((x) => <div key={x.label} className={cx('flex items-center gap-1.5 text-label-sm font-label text-on-surface-variant', x.h)}><Icon name={x.icon} size={16} /> {x.label}</div>)}
        </div>

        <div className="flex-1 overflow-x-auto">
          <div ref={inner} className="relative cursor-text touch-none" style={{ width: `${zoom * 25}%`, minWidth: 640 }} onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}>
            <div className="pointer-events-none absolute -top-1 bottom-0 z-20 flex flex-col items-center -translate-x-1/2" style={{ left: pct(t) }} aria-hidden="true">
              <div className="w-3 h-3 rounded-b-sm bg-accent border border-primary" />
              <div className="w-0.5 flex-1 bg-accent shadow-[0_0_6px_rgba(255,194,14,0.6)]" />
            </div>

            <div className="relative h-6 mb-1 border-b border-outline-variant font-mono text-mono-sm text-on-surface-variant num" aria-hidden="true">
              {ticks.map((x) => <span key={x} className="absolute top-0 pl-1 border-l border-outline-variant h-full" style={{ left: pct(x) }}>{fmtTime(x)}</span>)}
            </div>

            <div className="flex flex-col gap-2">
              <div className="relative h-10">
                {scenes.map((sc, i) => (
                  <button key={sc.id} type="button" data-scene-block onClick={() => onSelect(sc.id)}
                    className={cx('absolute top-0 bottom-0 rounded px-2 flex items-center text-label-sm font-label truncate border transition-colors', selected === sc.id ? 'bg-primary text-on-primary border-primary' : 'bg-surface-container-low border-outline text-on-surface hover:border-primary')}
                    style={{ left: `calc(${pct(starts[i])} + 2px)`, width: `calc(${pct(secs[i])} - 4px)` }} title={`${sc.name} · ~${fmtTime(secs[i])}`}>
                    <span className="truncate">{String(i + 1).padStart(2, '0')} {sc.name}</span>
                  </button>
                ))}
              </div>

              {/* Narration: real waveforms for voiced scenes; dashed estimated spans for the rest. */}
              <div className="relative h-10 rounded bg-surface-container border border-outline overflow-hidden">
                {scenes.map((sc, i) => sceneVoiced(sc)
                  ? clipLayout(sc).map((c) => (
                    <ClipWave key={c.key} url={c.url} className="absolute inset-y-1 opacity-80" style={{ left: pct(starts[i] + c.at), width: pct(c.seconds) }} />
                  ))
                  : sc.text.trim() && (
                    <div key={sc.id} className="absolute inset-y-1.5 rounded-sm border border-dashed border-primary/40 bg-[repeating-linear-gradient(135deg,rgb(var(--primary)/0.10)_0_6px,transparent_6px_12px)]"
                      style={{ left: `calc(${pct(starts[i])} + 3px)`, width: `calc(${pct(secs[i])} - 6px)` }} />
                  ))}
                {triggers.filter((x) => x.found).map((tr) => (
                  <span key={tr.phrase + tr.at} className="absolute top-0 bottom-0 w-0.5 bg-accent" style={{ left: pct(tr.at) }} title={`"${tr.phrase}" · ${fmtTime(tr.at)}`}>
                    <span className="absolute -top-0.5 -left-[3px] w-2 h-2 rotate-45 bg-accent border border-primary" />
                  </span>
                ))}
                {!scenes.every((x) => sceneVoiced(x)) && <span className="absolute right-2 top-1/2 -translate-y-1/2 font-mono text-mono-sm text-on-surface-variant bg-surface-container/90 px-1 rounded">{scenes.some((x) => sceneVoiced(x)) ? 'Partly voiced' : 'Not voiced · estimated'}</span>}
              </div>

              <div className="relative h-8">
                {lines.map((ln, i) => (
                  <div key={i} className={cx('absolute top-0 bottom-0 rounded border px-1.5 flex items-center text-label-sm overflow-hidden', ln.edited ? 'bg-primary/10 border-primary/40 text-on-surface' : 'bg-surface-container-low border-outline-variant text-on-surface-variant')}
                    style={{ left: `calc(${pct(ln.start)} + 1px)`, width: `calc(${pct(ln.end - ln.start)} - 2px)` }} title={ln.text}>
                    <span className="truncate">{ln.text}</span>
                  </div>
                ))}
                {!lines.length && <span className="absolute inset-0 flex items-center px-2 text-label-sm text-on-surface-variant">No captions: the narration is empty</span>}
              </div>

              <div className={cx('relative h-8 rounded border overflow-hidden flex items-center px-2', music ? 'bg-status-ready/15 border-status-ready/40' : 'bg-surface-container-low border-dashed border-outline')}>
                <span className="font-mono text-mono-sm text-on-surface-variant truncate">{music ?? 'No music. Pick a tone or a song in the Music section below.'}</span>
              </div>

              <div className="relative h-7">
                {brand ? (
                  <>
                    <div className="absolute inset-y-0 left-0 rounded bg-primary/15 border border-primary/40 px-2 flex items-center text-label-sm text-primary overflow-hidden" style={{ width: pct(brandEdge) }}>Intro</div>
                    <div className="absolute inset-y-0 rounded bg-surface-container border border-outline px-2 flex items-center text-label-sm text-on-surface-variant truncate" style={{ left: `calc(${pct(brandEdge)} + 4px)`, right: `calc(${pct(brandEdge)} + 4px)` }}>Lower-third &amp; watermark · {brand}</div>
                    <div className="absolute inset-y-0 right-0 rounded bg-primary/15 border border-primary/40 px-2 flex items-center text-label-sm text-primary overflow-hidden" style={{ width: pct(brandEdge) }}>Outro</div>
                  </>
                ) : <div className="absolute inset-0 rounded border border-dashed border-outline px-2 flex items-center text-label-sm text-on-surface-variant">No brand kit for this {l.number && l.type === 'Explainer' ? 'lesson' : 'video'}</div>}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
