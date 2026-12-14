import { useEffect, useMemo, useState } from 'react';
import { jobActive, jobsFor, PRESET_LABEL, useStore, type CaptionPreset, type CaptionSettings, type Lesson } from '../store';
import { syncState } from '../captions';
import { go } from '../router';
import { cx, EmptyState, Icon, InheritChip, Segmented, Switch } from '../components/ui';
import { captionLines, LessonPicker, ScenePreview, WithLesson } from '../components/Common';

type Aspect = '16:9' | '9:16' | '1:1';

const fmt = (x: number) => `${String(Math.floor(x / 60)).padStart(2, '0')}:${(x % 60).toFixed(1).padStart(4, '0')}`;

function stamp(x: number, sep: ',' | '.') {
  const ms = Math.max(0, Math.round(x * 1000));
  const h = Math.floor(ms / 3600000), m = Math.floor(ms / 60000) % 60, s = Math.floor(ms / 1000) % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}${sep}${String(ms % 1000).padStart(3, '0')}`;
}

function download(name: string, text: string, type: string) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = Object.assign(document.createElement('a'), { href: url, download: name });
  a.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function Captions() {
  return <WithLesson screen="Captions">{(l) => <CaptionsScreen key={l.id} l={l} />}</WithLesson>;
}

function CaptionsScreen({ l }: { l: Lesson }) {
  const s = useStore();
  const c = l.captions;
  const preset: CaptionPreset = c.preset ?? s.workspace.captionPreset;
  const eff = s.effectiveCaptionDelay(l);
  const lines = useMemo(() => captionLines(l, eff.value), [l, eff.value]);
  const sync = syncState(l);
  const alignJob = jobsFor(s.jobs, l).find((j) => j.type === 'align' && jobActive(j));
  const on = c.mode !== 'sidecar';
  const course = s.courseOf(l);
  const setDelay = (v: number) => set({ delay: Math.round(Math.min(5, Math.max(-5, v)) * 20) / 20 });
  const [aspect, setAspect] = useState<Aspect>('16:9');
  const [activeIdx, setActiveIdx] = useState(0);
  const [word, setWord] = useState(0);
  const [playing, setPlaying] = useState(false);
  const active = lines[Math.min(activeIdx, lines.length - 1)];
  const words = active?.text.split(' ') ?? [];
  const kit = s.effectiveKit(l).kit;

  const set = (p: Partial<CaptionSettings>) => s.updateLesson(l.id, (x) => ({ captions: { ...x.captions, ...p } }));

  // Karaoke highlight: loops while idle, runs once at the line's pace when "Play line" is pressed.
  useEffect(() => {
    if (!active) return;
    const per = playing ? ((active.end - active.start) * 1000) / Math.max(1, words.length) : 420;
    const id = window.setInterval(() => setWord((w) => {
      if (w + 1 >= words.length + (playing ? 0 : 2)) { if (playing) setPlaying(false); return 0; }
      return w + 1;
    }), per);
    return () => window.clearInterval(id);
  }, [active, words.length, playing]);

  const srt = () => lines.map((x, i) => `${i + 1}\n${stamp(x.start, ',')} --> ${stamp(x.end, ',')}\n${x.text}\n`).join('\n');
  const vtt = () => `WEBVTT\n\n${lines.map((x) => `${stamp(x.start, '.')} --> ${stamp(x.end, '.')}\n${x.text}\n`).join('\n')}`;
  const base = l.project ? `lesson-${l.number}` : (l.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'video');

  const posCls = c.position === 'Center' ? 'inset-0 items-center' : c.position === 'Top' ? 'top-6 inset-x-8' : 'bottom-6 inset-x-8';
  const frameW = aspect === '16:9' ? '100%' : aspect === '9:16' ? '31.64%' : '56.25%';
  const bubble = preset === 'ad' ? 'px-5 py-2.5 rounded-md bg-brand-yellow text-brand-navy-deep font-headline uppercase' : 'px-4 py-2 rounded-md bg-brand-navy-deep/90 border border-white/15 text-media-on';
  const span = lines.length ? lines[lines.length - 1].end - lines[0].start : 1;

  return (
    <div className="p-6 flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <LessonPicker lesson={l} />
          <p className="text-body-md text-on-surface-variant">Captions come from the script. {sync.total && sync.synced === sync.total ? 'They follow your voice word by word.' : 'Timing is estimated until the voice is synced.'}</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-2.5 rounded-md border border-outline bg-surface px-3 py-1.5">
            <span className="font-label text-label-sm text-on-surface">Captions in the video</span>
            <Switch checked={on} onChange={(v) => set({ mode: v ? 'burned' : 'sidecar' })} label="Show captions in the video" />
            <span className={cx('font-label text-label-sm w-7', on ? 'text-primary' : 'text-on-surface-variant')}>{on ? 'On' : 'Off'}</span>
          </label>
          <button type="button" disabled={!lines.length} onClick={() => { download(`${base}.srt`, srt(), 'application/x-subrip'); download(`${base}.vtt`, vtt(), 'text/vtt'); s.toast(`Downloaded ${base}.srt and ${base}.vtt.`, 'ready'); }} className="btn-secondary">
            <Icon name="download" size={16} /> .srt + .vtt
          </button>
          <button type="button" onClick={() => go('renders')} className="btn-primary !min-h-10 !px-5 !text-label-lg">Render <Icon name="arrow_forward" size={18} /></button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <aside className="lg:col-span-5 card p-5 flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <h2 className="font-title text-title-md text-on-surface">Style presets</h2>
            <InheritChip from="Workspace" overridden={!!c.preset && c.preset !== s.workspace.captionPreset} onReset={() => set({ preset: undefined })} />
          </div>
          <div className="grid grid-cols-3 gap-2.5" role="radiogroup" aria-label="Caption style preset">
            {([['lesson', 'Clean bottom'], ['ad', 'Bold center'], ['karaoke', 'Word highlight']] as const).map(([id, sub]) => {
              const on = preset === id;
              return (
                <button key={id} type="button" role="radio" aria-checked={on} onClick={() => set({ preset: id === s.workspace.captionPreset ? undefined : id, position: id === 'ad' ? 'Center' : 'Lower safe zone' })}
                  className={cx('p-3 rounded-lg border text-left transition-colors', on ? 'bg-primary text-on-primary border-primary' : 'bg-surface border-outline hover:bg-surface-container-high')}>
                  <p className={cx('font-label text-label-sm', on ? 'text-accent dark:text-on-primary' : 'text-on-surface')}>{PRESET_LABEL[id]}</p>
                  <p className={cx('text-body-sm', on ? 'text-on-primary' : 'text-on-surface-variant')}>{sub}</p>
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-2 gap-3 pt-3 border-t border-outline-variant">
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm text-on-surface-variant">Font</span>
              <input readOnly value={kit?.heading ?? 'Poppins SemiBold'} className="field" title="Set by the brand kit" />
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm text-on-surface-variant">Size</span>
              <select value={c.size} onChange={(e) => set({ size: Number(e.target.value) })} className="field">{[20, 24, 28, 32].map((x) => <option key={x} value={x}>{x} px</option>)}</select>
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm text-on-surface-variant">Position</span>
              <select value={c.position} onChange={(e) => set({ position: e.target.value as CaptionSettings['position'] })} className="field">
                <option>Lower safe zone</option><option>Center</option><option>Top</option>
              </select>
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm text-on-surface-variant">Max chars / line</span>
              <input type="number" min={20} max={60} value={c.maxChars} onChange={(e) => set({ maxChars: Math.min(60, Math.max(20, Number(e.target.value) || 42)), edits: {}, shifts: {} })} className="field font-mono" />
            </label>
          </div>
          <p className="text-body-sm text-on-surface-variant flex items-start gap-1.5"><Icon name="info" size={16} className="shrink-0 mt-0.5" /> Changing the line length re-splits the captions and clears line edits.</p>

          <div className="flex flex-col gap-3 pt-3 border-t border-outline-variant">
            <h2 className="font-title text-title-md text-on-surface">Timing</h2>
            <div className={cx('rounded-md border px-3 py-2.5 flex flex-col gap-2', sync.total && sync.synced === sync.total ? 'border-status-ready/40 bg-status-ready/10' : 'border-outline bg-surface')}>
              <p className="text-body-sm text-on-surface flex items-start gap-1.5">
                <Icon name={sync.total && sync.synced === sync.total ? 'check_circle' : 'schedule'} size={16} className="shrink-0 mt-0.5 text-primary" />
                {!sync.total ? 'No narration yet.'
                  : sync.synced === sync.total ? `Synced to the voice: all ${sync.total} scenes are timed word by word.`
                  : sync.voiced === 0 ? 'Estimated timing. Voice the video, then sync the captions to it.'
                  : `${sync.synced} of ${sync.total} scenes are synced to the voice; the rest are estimated.`}
              </p>
              {sync.voiced > 0 && sync.synced < sync.total && (alignJob
                ? <button type="button" onClick={() => s.cancelJob(alignJob.id)} className="btn-secondary !min-h-[34px] self-start"><Icon name="progress_activity" size={16} className="animate-spin text-primary" /> {alignJob.step} · {Math.round(alignJob.progress * 100)}% · Cancel</button>
                : <button type="button" onClick={() => s.startAlign(l)} className="btn-primary !min-h-[34px] self-start"><Icon name="graphic_eq" size={16} /> Sync captions to the voice</button>)}
              {sync.total > 0 && sync.synced === sync.total && !alignJob && <button type="button" onClick={() => s.startAlign(l)} className="text-label-sm font-label text-primary hover:underline self-start">Sync again</button>}
              <p className="text-body-sm text-on-surface-variant">Syncing listens to the clips on this laptop (about a minute) and also happens automatically each time you voice a video. If the script changes, the changed scenes use estimated timing until you voice or sync again.</p>
            </div>
            <label className="flex flex-col gap-1.5">
              <span className="flex items-center justify-between gap-2">
                <span className="font-label text-label-sm text-on-surface-variant">Caption delay</span>
                <InheritChip from={eff.from === 'Video' ? 'Workspace' : eff.from} overridden={eff.from === 'Video'} onReset={() => set({ delay: undefined })} />
              </span>
              <div className="flex items-center gap-2">
                <button type="button" className="icon-btn !w-8 !h-8 border border-outline" onClick={() => setDelay(eff.value - 0.1)} aria-label="Show captions 0.1 s earlier"><Icon name="remove" size={16} /></button>
                <input type="range" min={-2} max={3} step={0.05} value={Math.min(3, Math.max(-2, eff.value))} onChange={(e) => setDelay(Number(e.target.value))} aria-label="Caption delay in seconds" className="flex-1 accent-[rgb(var(--primary))]" />
                <button type="button" className="icon-btn !w-8 !h-8 border border-outline" onClick={() => setDelay(eff.value + 0.1)} aria-label="Show captions 0.1 s later"><Icon name="add" size={16} /></button>
                <span className="font-mono text-mono-sm text-primary num w-16 text-right">{eff.value > 0 ? '+' : eff.value < 0 ? '−' : ''}{Math.abs(eff.value).toFixed(2)} s</span>
              </div>
              <span className="text-body-sm text-on-surface-variant">Captions ahead of the voice? Move this later (+). Behind it? Earlier (−). It moves every caption in this {course?.kind === 'brand' ? 'video' : 'lesson'}; use the arrows on a line to fix just one.</span>
            </label>
            {course && (
              <button type="button" onClick={() => { s.updateCourse(course.id, { captionDelay: eff.value }); s.toast(`New videos in ${course.name} will start with a ${eff.value.toFixed(2)} s caption delay.`, 'ready'); }}
                className="btn-ghost !min-h-[32px] self-start"><Icon name="bookmark_add" size={16} /> Use this delay for new videos in {course.name}</button>
            )}
          </div>
        </aside>

        <div className="lg:col-span-7 card p-5 flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-title text-title-md text-on-surface">Safe-zone caption preview</h2>
            <Segmented label="Preview format" mono size="sm" value={aspect} onChange={setAspect} options={[{ value: '16:9', label: '16:9' }, { value: '9:16', label: '9:16' }, { value: '1:1', label: '1:1' }]} />
          </div>
          <ScenePreview scene={active ? l.scenes[active.scene] : l.scenes[0]} kit={kit} lowerThird={false}>
            <div className="pointer-events-none absolute inset-y-0 left-1/2 -translate-x-1/2 transition-all duration-surface-enter" style={{ width: frameW, boxShadow: aspect === '16:9' ? 'none' : '0 0 0 9999px rgba(7,10,46,0.6)' }}>
              <div className={cx('absolute border border-dashed rounded', aspect === '16:9' ? 'inset-4 border-white/30' : 'inset-2 border-brand-yellow/80')} aria-hidden="true" />
              {active && (
                <div className={cx('absolute flex justify-center px-3', posCls)}>
                  <p className={cx(bubble, 'text-center')} style={{ fontSize: aspect === '16:9' ? c.size * 0.75 : c.size * 0.5, lineHeight: 1.3, maxWidth: `${c.maxChars}ch` }}>
                    {words.map((w, i) => (
                      <span key={i} className={cx(preset === 'karaoke' && i === word && 'text-brand-yellow font-semibold', preset === 'karaoke' && i > word && 'opacity-70')}>{w} </span>
                    ))}
                  </p>
                </div>
              )}
            </div>
          </ScenePreview>
        </div>
      </div>

      <section className="card p-5 flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-title text-title-md text-on-surface">Caption lines ({lines.length})</h2>
          {lines.length > 0 && (
            <div className="flex items-center gap-3">
              <span className="font-mono text-mono-sm text-on-surface-variant num">{fmt(lines[0].start)} – {fmt(lines[lines.length - 1].end)}</span>
              <button type="button" onClick={() => { setWord(0); setPlaying(true); }} className="btn-secondary !min-h-[32px]"><Icon name={playing ? 'graphic_eq' : 'play_arrow'} size={16} /> {playing ? 'Playing line…' : 'Play line'}</button>
            </div>
          )}
        </div>
        {lines.length === 0 ? (
          <EmptyState icon="closed_caption" title="No captions yet" body="Captions are made from the narration. Write the script first." action={<button type="button" className="btn-primary" onClick={() => go('scripts')}>Open the script</button>} />
        ) : (
          <>
            <div className="relative rounded-lg bg-surface border border-outline h-10" aria-label="Caption lines on the lesson timeline">
              {lines.map((x, i) => (
                <button key={i} type="button" onClick={() => setActiveIdx(i)} title={x.text}
                  className={cx('absolute top-1.5 bottom-1.5 rounded-sm border transition-colors', i === activeIdx ? 'border-accent bg-accent/30' : x.edited ? 'border-primary/40 bg-primary/15 hover:border-primary' : 'border-outline-variant bg-surface-container hover:border-primary/60')}
                  style={{ left: `${((x.start - lines[0].start) / span) * 100}%`, width: `calc(${((x.end - x.start) / span) * 100}% - 2px)` }} aria-label={`Select caption line ${i + 1}`} />
              ))}
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {lines.map((x, i) => {
                const long = x.text.length > c.maxChars;
                const shift = (d: number) => set({ shifts: { ...c.shifts, [i]: Math.round(((c.shifts[i] ?? 0) + d) * 10) / 10 } });
                return (
                  <div key={i} onClick={() => setActiveIdx(i)} className={cx('rounded-md bg-surface border p-3 flex flex-col gap-2 cursor-text transition-colors', i === activeIdx ? 'border-primary ring-1 ring-primary' : 'border-outline')}>
                    <div className="flex items-center gap-2">
                      <button type="button" className="icon-btn !w-7 !h-7" onClick={(e) => { e.stopPropagation(); shift(-0.1); }} aria-label="Shift 0.1 s earlier"><Icon name="chevron_left" size={18} /></button>
                      <span className="font-mono text-mono-sm text-primary num">{fmt(x.start)}</span>
                      <button type="button" className="icon-btn !w-7 !h-7" onClick={(e) => { e.stopPropagation(); shift(0.1); }} aria-label="Shift 0.1 s later"><Icon name="chevron_right" size={18} /></button>
                      <span className="font-mono text-mono-sm text-on-surface-variant num">→ {fmt(x.end)}</span>
                      <span className="ml-auto flex items-center gap-2">
                        {long && <span className="chip !py-0 !px-2 bg-status-attention/15 border-status-attention/40 text-on-surface"><Icon name="warning" size={12} className="text-status-attention" /> {x.text.length}/{c.maxChars}</span>}
                        {x.edited && (
                          <button type="button" onClick={(e) => { e.stopPropagation(); const ed = { ...c.edits }; delete ed[i]; set({ edits: ed }); }} className="font-label text-label-sm text-primary hover:underline" title="Restore the text from the script">Edited · reset</button>
                        )}
                      </span>
                    </div>
                    <input value={x.text} onChange={(e) => set({ edits: { ...c.edits, [i]: e.target.value } })} onFocus={() => setActiveIdx(i)}
                      className="w-full bg-transparent border-0 text-body-sm text-on-surface focus:ring-0 p-0" aria-label={`Caption line ${i + 1} text`} />
                  </div>
                );
              })}
            </div>
          </>
        )}
      </section>
    </div>
  );
}
