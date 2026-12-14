import { useState } from 'react';
import { ago, FORMATS, fmtBytes, fmtTime, isVoiced, jobActive, jobsFor, lessonSeconds, QUALITY, qualityKey, sceneVoiced, useStore, type Render } from '../store';
import { go } from '../router';
import { cx, Icon, InheritChip, Menu, MenuItem, Segmented, Switch } from '../components/ui';
import { VideoDialog, WithLesson } from '../components/Common';
import { musicName } from '../components/Music';

const SIZE = { '16:9': '1920×1080', '9:16': '1080×1920', '1:1': '1080×1080' } as const;
const QUALITY_NOTE = { draft: 'half size, quick to check', high: 'H.264 MP4, for uploading', master: 'ProRes .mov at double size, for editing; browsers can’t play it' } as const;

export function Renders() {
  return <WithLesson screen="Render & export">{() => <RenderScreen />}</WithLesson>;
}

function RenderScreen() {
  const s = useStore();
  const l = s.lesson!;
  const [copied, setCopied] = useState(false);
  const [video, setVideo] = useState<Render | null>(null);
  const quality = l.quality ?? s.workspace.quality;
  const q = qualityKey(quality);
  const studio = !!l.project;
  const format = studio ? '16:9' : s.effectiveFormat(l);
  const course = s.courseOf(l);
  const outFolder = studio ? 'out/' : `projects/${l.courseId}/out/`;
  const nextFile = s.outputPath(l, q);
  const replaces = !studio && (l.renders ?? []).some((r) => decodeURIComponent(r.url).endsWith(`/${nextFile.split('/').pop()}`));
  const music = s.effectiveMusic(l);
  const captionsOn = l.captions.mode !== 'sidecar';
  const unvoiced = l.scenes.filter((x) => x.text.trim() && !sceneVoiced(x)).length;
  const mine = jobsFor(s.jobs, l).filter((j) => j.type === 'render');
  const busy = mine.some(jobActive);
  // Finished videos: course lessons in out/, other projects in projects/<id>/out/.
  const all: (Render & { who?: string })[] = [
    ...(s.project?.renders ?? []).map((r) => ({ ...r, who: r.lesson ? `Lesson ${r.lesson}` : undefined })),
    ...s.lessons.filter((x) => !x.project).flatMap((x) => (x.renders ?? []).map((r) => ({ ...r, who: s.label(x), lesson: x.id }))),
  ].sort((a, b) => b.modified - a.modified);
  /** The job making this video lighter, if one is running. */
  const squeeze = (r: Render) => s.jobs.find((j) => j.type === 'compress' && j.source === r.url && jobActive(j));
  const isMine = (r: Render) => (studio ? r.lesson === l.number : r.lesson === l.id);
  const flags = { draft: ' --scale=0.5 --crf=28', high: '', master: ' --scale=2 --codec=prores --prores-profile=hq' }[q];
  const cmd = studio
    ? `cd studio\nnpx remotion render src/index.ts ${l.project!.composition} ../out/lesson-${l.number}.${q === 'master' ? 'mov' : 'mp4'}${flags}`
    : l.exportDir ? `cd studio\nnode scripts/render-project.mjs ${l.courseId} ${l.exportDir} --quality ${q}` : '';

  return (
    <div className="p-6 flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-headline text-headline-lg text-on-surface">Render &amp; export</h1>
          <p className="text-body-md text-on-surface-variant">Renders run on this laptop, one at a time, and save to {outFolder}</p>
        </div>
        <div className="flex items-center gap-3">
          <button type="button" onClick={() => go('timeline')} className="btn !min-h-10 !px-4 bg-surface-container border border-outline text-on-surface hover:bg-surface-container-high"><Icon name="arrow_back" size={18} /> Back to Scenes</button>
          <button type="button" disabled={busy} onClick={() => s.startRender(l, q)} className="btn-primary !min-h-10 !px-5 !text-label-lg">
            <Icon name="movie" size={18} /> {busy ? 'Rendering…' : `Render ${format} · ${q}`}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-5 card p-5 flex flex-col gap-4">
          <label className="flex flex-col gap-1">
            <span className="font-label text-label-sm text-on-surface-variant">Lesson or video</span>
            <select value={l.id} onChange={(e) => s.openLesson(e.target.value)} className="field">
              {s.courses.map((c) => <optgroup key={c.id} label={c.name}>{s.lessons.filter((x) => x.courseId === c.id).map((x) => <option key={x.id} value={x.id}>{s.label(x)}</option>)}</optgroup>)}
            </select>
            <span className="font-mono text-mono-sm text-on-surface-variant num">{isVoiced(l) ? '' : '~'}{fmtTime(lessonSeconds(l))} · {l.scenes.length} scenes · {studio ? `studio/src/${l.project!.dir}` : course?.name}</span>
          </label>

          <div className="flex flex-col gap-1.5">
            <span className="font-label text-label-sm text-on-surface-variant">Format</span>
            {studio ? (
              <p className="text-body-sm text-on-surface">16:9 · 1920×1080. This lesson's scenes are designed for landscape.</p>
            ) : (
              <>
                <Segmented label="Video format" mono value={format} onChange={(v) => s.updateLesson(l.id, { format: v === course?.format ? undefined : v })} options={FORMATS.map((f) => ({ value: f.value, label: f.label }))} />
                <span className="text-body-sm text-on-surface-variant">{SIZE[format]} · {FORMATS.find((f) => f.value === format)?.hint}. {l.format ? 'Set for this video.' : `From ${course?.name}.`}</span>
              </>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3 pt-3 border-t border-outline-variant">
            <label className="flex flex-col gap-1">
              <span className="flex items-center justify-between gap-1"><span className="font-label text-label-sm text-on-surface-variant">Quality</span><InheritChip from="Workspace" overridden={!!l.quality} onReset={() => s.updateLesson(l.id, { quality: undefined })} /></span>
              <select value={quality} onChange={(e) => s.updateLesson(l.id, { quality: e.target.value === s.workspace.quality ? undefined : e.target.value })} className={cx('field', l.quality && '!border-primary')}>
                {QUALITY.map((x) => <option key={x}>{x}</option>)}
              </select>
            </label>
            <div className="flex flex-col gap-1">
              <span className="font-label text-label-sm text-on-surface-variant">Output folder</span>
              <span className="field font-mono !text-mono-sm truncate flex items-center gap-1.5" title={outFolder}><Icon name="folder" size={16} className="text-primary shrink-0" /> {outFolder}</span>
            </div>
          </div>
          <p className="text-body-sm text-on-surface-variant">{QUALITY_NOTE[q]}.</p>
          <div className="flex flex-col gap-2 pt-3 border-t border-outline-variant">
            <div className="flex items-center justify-between gap-3">
              <span className="text-body-sm text-on-surface">Captions in the video</span>
              {studio ? <span className="text-body-sm text-on-surface-variant">Not used in this lesson's design</span>
                : <Switch checked={captionsOn} onChange={(v) => s.updateLesson(l.id, (x) => ({ captions: { ...x.captions, mode: v ? 'burned' : 'sidecar' } }))} label="Captions in the video" />}
            </div>
            {studio && <p className="text-body-sm text-on-surface-variant">This lesson is drawn scene by scene in studio/src without burned-in captions. Download .srt or .vtt on the Captions screen instead.</p>}
            {q !== 'master' && (
              <div className="flex items-center justify-between gap-3">
                <span className="text-body-sm text-on-surface">Also save a lightweight copy <span className="text-on-surface-variant">(about half the size)</span></span>
                <Switch checked={!!l.lightCopy} onChange={(v) => s.updateLesson(l.id, { lightCopy: v })} label="Also save a lightweight copy" />
              </div>
            )}
            <div className="flex items-center justify-between gap-3">
              <span className="text-body-sm text-on-surface min-w-0 truncate">Music: {music.off ? 'none (turned off for this video)' : music.music ? `${musicName(music.music, s.tones)} · ${music.music.volume}%${music.music.duck ? ' · lowers under the voice' : ''}` : 'none'}</span>
              <button type="button" onClick={() => go('timeline')} className="text-label-sm font-label text-primary hover:underline shrink-0">Change</button>
            </div>
          </div>
          <div className="rounded-md bg-surface-container-low border border-outline-variant px-3 py-2.5 flex flex-col gap-1">
            <span className="font-label text-label-sm text-on-surface-variant">The next render will be saved as</span>
            <span className="font-mono text-mono-sm text-on-surface break-all">{nextFile}</span>
            <span className="text-body-sm text-on-surface-variant">{studio ? 'A new file with the date and time each time, so earlier renders are kept.' : replaces ? 'This replaces the earlier render with the same name. Download it first if you want to keep it.' : 'Rendering again later replaces this file.'}</span>
          </div>
          {unvoiced > 0 && (
            <p className="text-body-sm text-status-attention flex items-start gap-1.5">
              <Icon name="info" size={16} className="shrink-0 mt-0.5" /> {unvoiced} scene{unvoiced === 1 ? ' isn’t' : 's aren’t'} voiced yet, so {unvoiced === 1 ? 'it renders' : 'they render'} silent with estimated timing.
              {!studio && <button type="button" className="text-primary hover:underline" onClick={() => go('voice')}>Voice them</button>}
            </p>
          )}
          <p className="text-body-sm text-on-surface-variant flex items-start gap-1.5"><Icon name="graphic_eq" size={16} className="shrink-0 mt-0.5 text-primary" /> Audio: AAC 48 kHz. {studio ? 'Narration clips are levelled to about −18 LUFS.' : 'Narration is levelled to −16 LUFS per clip, so every scene is equally loud.'} Captions are burned in unless the lesson's captions are set to sidecar only.</p>
        </section>

        <section className="lg:col-span-7 flex flex-col gap-5">
          <div className="card p-5 flex flex-col gap-3">
            <h2 className="font-title text-title-md text-on-surface">Render jobs for this {course?.kind === 'brand' ? 'video' : 'lesson'} ({mine.length})</h2>
            {mine.length === 0 ? (
              <p className="text-body-sm text-on-surface-variant rounded-md border border-dashed border-outline px-3.5 py-3">None yet. Press Render: the job shows here and in the jobs menu in the top bar while it runs.</p>
            ) : mine.map((j) => (
              <div key={j.id} className="rounded-lg bg-surface border border-outline p-3 flex flex-col gap-2">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-body-sm font-medium text-on-surface truncate">{j.label}</span>
                  {jobActive(j) ? <button type="button" onClick={() => s.cancelJob(j.id)} className="btn-ghost !min-h-[28px] !px-2">Cancel</button>
                    : <span className={cx('font-label text-label-sm', j.status === 'done' ? 'text-status-ready' : j.status === 'failed' ? 'text-status-attention' : 'text-on-surface-variant')}>{j.status === 'done' ? 'Done' : j.status === 'failed' ? 'Failed' : 'Cancelled'}{j.ended ? ` · ${ago(j.ended)}` : ''}</span>}
                </div>
                {jobActive(j) && (
                  <div className="flex items-center gap-2">
                    <div className="flex-1 h-2 rounded-full bg-surface-container-high overflow-hidden"><div className="h-full bg-primary transition-[width] duration-500" style={{ width: `${Math.round(j.progress * 100)}%` }} /></div>
                    <span className="font-mono text-mono-sm text-primary num">{Math.round(j.progress * 100)}%</span>
                  </div>
                )}
                <p className="text-body-sm text-on-surface-variant">{j.status === 'failed' ? j.error : j.status === 'done' && j.output ? `Saved to ${j.project ? `projects/${j.project}/` : ''}${j.output}` : j.step}</p>
              </div>
            ))}
          </div>

          <div className="card p-5 flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-title text-title-md text-on-surface">Completed renders ({all.length})</h2>
              <button type="button" onClick={s.reloadProject} className="btn-ghost !min-h-[32px]"><Icon name="refresh" size={16} /> Refresh</button>
            </div>
            {s.projectState === 'unavailable' && <p className="text-body-sm text-on-surface-variant rounded-md border border-dashed border-outline px-3.5 py-3">Can't read the project folder. Start the app with npm run dev (or npm run preview) from the app folder.</p>}
            {s.projectState !== 'unavailable' && all.length === 0 && <p className="text-body-sm text-on-surface-variant rounded-md border border-dashed border-outline px-3.5 py-3">No finished videos yet.</p>}
            {all.map((r) => (
              <div key={r.url} className={cx('rounded-lg bg-surface border p-3 flex flex-wrap items-center justify-between gap-4', isMine(r) ? 'border-primary/50' : 'border-outline')}>
                <div className="flex items-center gap-3.5 min-w-0">
                  <button type="button" disabled={r.file.endsWith('.mov')} onClick={() => setVideo(r)} className="w-11 h-11 rounded-full bg-primary text-on-primary flex items-center justify-center shrink-0 hover:opacity-90 disabled:opacity-40" aria-label={`Play ${r.file}`}><Icon name="play_arrow" size={24} /></button>
                  <div className="min-w-0">
                    <p className="text-body-sm font-medium text-on-surface truncate">{r.file}</p>
                    <p className="font-mono text-mono-sm text-on-surface-variant num">{fmtBytes(r.bytes)} · {ago(r.modified)}{r.who ? ` · ${r.who}` : ''}{(() => { const o = all.find((x) => x.file === r.file.replace(/-(light|smallest)\.mp4$/, '.mp4') && x.file !== r.file); return o && o.bytes > r.bytes ? ` · ${Math.round((1 - r.bytes / o.bytes) * 100)}% smaller than the original` : ''; })()}</p>
                    {squeeze(r) && <div className="flex items-center gap-2 mt-1"><div className="w-40 h-1.5 rounded-full bg-surface-container-high overflow-hidden"><div className="h-full bg-primary transition-[width] duration-500" style={{ width: `${Math.round(squeeze(r)!.progress * 100)}%` }} /></div><span className="font-mono text-mono-sm text-primary num">Making it lighter {Math.round(squeeze(r)!.progress * 100)}%</span></div>}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {!r.file.endsWith('.mov') && <button type="button" onClick={() => setVideo(r)} className="btn bg-surface-container border border-outline hover:bg-surface-container-high text-on-surface"><Icon name="play_circle" size={16} className="text-primary" /> Watch</button>}
                  {/\.mp4$/i.test(r.file) && !/-(light|smallest)\.mp4$/i.test(r.file) && (
                    <Menu align="right" trigger={({ toggle }) => <button type="button" onClick={toggle} disabled={!!squeeze(r)} className="btn bg-surface-container border border-outline hover:bg-surface-container-high text-on-surface" aria-label={`Make ${r.file} lighter`}><Icon name="compress" size={16} className="text-primary" /> Make lighter</button>}>
                      {(close) => (
                        <>
                          <MenuItem icon="compress" onClick={() => { close(); s.startCompress(r, 'light'); }}>Lightweight (recommended)</MenuItem>
                          <p className="px-2.5 pb-1.5 text-body-sm text-on-surface-variant max-w-[260px]">About half the size. Same resolution and length; the picture looks the same as the original.</p>
                          <MenuItem icon="compress" onClick={() => { close(); s.startCompress(r, 'smallest'); }}>Smallest</MenuItem>
                          <p className="px-2.5 pb-1.5 text-body-sm text-on-surface-variant max-w-[260px]">Smaller still, with slightly softer fine detail. Your original is always kept.</p>
                        </>
                      )}
                    </Menu>
                  )}
                  <a href={`${r.url}${r.url.includes('?') ? '&' : '?'}download=1`} download={r.file} className="btn-primary !min-h-10 !px-4" aria-label={`Download ${r.file}`}><Icon name="download" size={16} /> Download</a>
                  <button type="button" onClick={() => s.revealFile(r.url)} className="icon-btn border border-outline" title="Show in folder" aria-label={`Show ${r.file} in its folder`}><Icon name="folder_open" size={18} /></button>
                </div>
              </div>
            ))}
          </div>

          <div className="card p-5 flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-title text-title-md text-on-surface flex items-center gap-2"><Icon name="terminal" size={18} className="text-primary" /> The same render from a terminal</h2>
              <button type="button" disabled={!cmd} onClick={() => { navigator.clipboard?.writeText(cmd).then(() => { setCopied(true); window.setTimeout(() => setCopied(false), 1500); }); }} className="btn-secondary !min-h-[32px]">
                <Icon name={copied ? 'check' : 'content_copy'} size={16} /> {copied ? 'Copied' : 'Copy'}
              </button>
            </div>
            {cmd ? <pre className="rounded-md bg-brand-navy-deep text-media-on font-mono text-mono-sm p-3.5 overflow-x-auto">{cmd}</pre>
              : <p className="text-body-sm text-on-surface-variant">Appears after the first voicing or render, once the video is saved to projects/{l.courseId}/videos/.</p>}
          </div>
        </section>
      </div>
      {video && <VideoDialog render={video} onClose={() => setVideo(null)} />}
    </div>
  );
}
