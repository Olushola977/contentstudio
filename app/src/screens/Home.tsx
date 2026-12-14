import { useState } from 'react';
import { ago, byNumber, itemShort, VIDEO_TYPES, fmtBytes, fmtTime, hasContent, isVoiced, lessonRuntime, lessonSeconds, lessonStatus, lessonWords, nextStage, STAGES, stageFlags, useStore, VOICES, type Render, type VideoStatus, type VideoType } from '../store';
import { go, href } from '../router';
import { cx, EmptyState, FilterPill, Icon, Menu, MenuItem, StatusChip, TypeTag } from '../components/ui';
import { LessonThumb, ScenePreview, VideoDialog } from '../components/Common';

const RANK: Record<VideoStatus, number> = { Rendered: 0, Voiced: 1, Voicing: 2, 'Needs review': 2, 'Script ready': 3, Draft: 4 };

export function Home() {
  const s = useStore();
  const [filter, setFilter] = useState<'All' | VideoType>('All');
  const [showAll, setShowAll] = useState(false);
  const [video, setVideo] = useState<Render | null>(null);
  // Lessons and videos with work in them first, then the rest in order.
  const recent = [...s.lessons].sort((a, b) => RANK[lessonStatus(a)] - RANK[lessonStatus(b)] || byNumber(a, b));
  const lesson = s.lesson ?? recent[0];
  const filtered = recent.filter((l) => filter === 'All' || l.type === filter);
  const shown = showAll ? filtered : filtered.slice(0, 6);
  const renders = s.lessons.flatMap((l) => l.renders ?? []).sort((a, b) => b.modified - a.modified);
  const runtime = s.lessons.reduce((a, l) => a + lessonRuntime(l), 0);
  const sceneCount = s.lessons.reduce((a, l) => a + l.scenes.filter(hasContent).length, 0);
  const open = (id: string, to: string) => { s.openLesson(id); go(to); };

  if (s.courses.length === 0) {
    return (
      <div className="p-6 flex flex-col gap-6">
        <section className="relative rounded-xl overflow-hidden bg-brand-navy border border-outline dark:border-white/10 p-8 flex flex-col gap-4">
          <div className="absolute inset-0 bg-[radial-gradient(80%_120%_at_10%_0%,#0E13AF_0%,#070A2E_70%)]" aria-hidden="true" />
          <div className="relative z-10 flex flex-col gap-4 max-w-2xl">
            <p className="font-label text-label-lg text-media-on-variant">Welcome to Content Studio</p>
            <h1 className="font-display text-display-lg text-media-on">Turn your course scripts into branded videos, offline.</h1>
            <ol className="flex flex-wrap gap-2">
              {['Create a course', 'Add a lesson', 'Write the script', 'Set up a brand kit'].map((t, i) => (
                <li key={t} className="chip bg-white/10 border-white/15 text-media-on"><span className="font-mono text-mono-sm text-brand-yellow">{i + 1}</span>{t}</li>
              ))}
            </ol>
            <div className="flex gap-3 pt-1">
              <button type="button" onClick={() => go('courses')} className="btn-primary !min-h-10 !px-5 !text-label-lg !bg-brand-yellow !text-brand-navy-deep"><Icon name="add" size={18} /> Create your first course</button>
              <button type="button" onClick={() => go('brand')} className="btn !min-h-10 !px-4 !text-label-lg bg-white/15 text-media-on border border-white/20 hover:bg-white/20">Set up a brand kit</button>
            </div>
          </div>
        </section>
      </div>
    );
  }

  const kit = lesson ? s.effectiveKit(lesson).kit : undefined;
  const flags = lesson ? stageFlags(lesson) : [];
  const next = lesson ? nextStage(lesson) : undefined;
  const resumeTo = { Script: 'scripts', Voice: 'voice', Scenes: 'timeline', Captions: 'captions', Render: 'renders' }[next ?? 'Render'];

  return (
    <div className="p-6 flex flex-col gap-6">
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Hero */}
        <article className="lg:col-span-8 relative rounded-xl overflow-hidden bg-brand-navy border border-outline dark:border-white/10 min-h-[340px] flex flex-col justify-between p-6">
          <div className="absolute inset-0 bg-[radial-gradient(80%_120%_at_10%_0%,#0E13AF_0%,#070A2E_70%)]" aria-hidden="true" />
          {lesson ? (
            <div className="relative z-10 grid grid-cols-1 md:grid-cols-5 gap-6 items-center">
              <div className="md:col-span-3 flex flex-col gap-4">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="chip bg-white/15 border-white/20 text-media-on"><span className="w-2 h-2 rounded-full bg-brand-yellow" aria-hidden="true" />{next ? `Next: ${next}` : 'All stages done'}</span>
                  <span className="font-mono text-mono-sm px-2.5 py-1 rounded-full bg-brand-navy-deep/75 border border-white/15 text-media-on-variant num">{isVoiced(lesson) ? fmtTime(lessonSeconds(lesson)) : `~${fmtTime(lessonSeconds(lesson))} · est.`}</span>
                </div>
                <div>
                  <p className="font-label text-label-lg text-media-on-variant mb-1">Continue {s.courseOf(lesson)?.kind === 'brand' ? `${s.courseOf(lesson)?.name} video` : `Lesson ${lesson.number}`}</p>
                  <h1 className="font-display text-display-lg text-media-on text-balance">{lesson.title}</h1>
                </div>
                <ol aria-label="Production stages" className="flex flex-wrap items-center gap-2">
                  {STAGES.map((st, i) => {
                    const d = flags[i];
                    const cur = st === next;
                    return (
                      <li key={st} className={cx('chip', d ? 'bg-status-ready/25 border-status-ready/50 text-media-on' : cur ? 'bg-brand-yellow/25 border-brand-yellow/70 text-brand-yellow' : 'bg-white/10 border-white/15 text-media-on-variant')}>
                        {d && <Icon name="check_circle" size={14} className="text-status-ready" />}
                        {cur && <span className="w-2 h-2 rounded-full bg-brand-yellow" aria-hidden="true" />}
                        {st}<span className="sr-only">{d ? '(done)' : cur ? '(current)' : '(not started)'}</span>
                      </li>
                    );
                  })}
                </ol>
                <div className="flex items-center gap-3">
                  <button type="button" onClick={() => open(lesson.id, resumeTo)} className="btn-primary !min-h-10 !px-5 !text-label-lg !bg-brand-yellow !text-brand-navy-deep">
                    <Icon name="play_arrow" size={18} /> Resume {itemShort(lesson, s.courseOf(lesson))}
                  </button>
                  <button type="button" onClick={() => open(lesson.id, 'timeline')} className="btn !min-h-10 !px-4 !text-label-lg bg-white/15 text-media-on border border-white/20 hover:bg-white/20">Open scenes</button>
                </div>
              </div>
              <div className="md:col-span-2 hidden md:block">
                <ScenePreview scene={lesson.scenes[0] && { ...lesson.scenes[0], title: lesson.scenes[0].title || lesson.title }} kit={kit} lowerThird={false} className="!border-white/15 shadow-2xl" />
              </div>
            </div>
          ) : (
            <div className="relative z-10 flex flex-col gap-3 max-w-xl">
              <h1 className="font-display text-display-lg text-media-on">Add your first lesson</h1>
              <p className="text-body-md text-media-on-variant">Your course is ready. Add a lesson to start writing its script.</p>
              <button type="button" onClick={() => go('courses')} className="btn-primary self-start !min-h-10 !bg-brand-yellow !text-brand-navy-deep"><Icon name="add" size={18} /> Add a lesson</button>
            </div>
          )}

          <div className="relative z-10 mt-6 rounded-lg bg-white/95 dark:bg-white/10 border border-outline-variant dark:border-white/15 backdrop-blur-xl px-5 py-3.5 grid grid-cols-2 sm:grid-cols-4 gap-4">
            <Stat label="Lessons and videos" value={String(s.lessons.length)} />
            <Stat label="Runtime" value={fmtTime(runtime)} />
            <Stat label="Scenes" value={String(sceneCount)} />
            <Stat label="Videos rendered" value={String(renders.length)} />
          </div>
        </article>

        <div className="lg:col-span-4 flex flex-col gap-6">
          <article className="card p-5 flex flex-col gap-3 flex-1">
            <h2 className="font-title text-title-lg text-on-surface">Latest render</h2>
            {renders[0] ? (
              <button type="button" onClick={() => setVideo(renders[0])} className="flex items-center gap-3 text-left rounded-md bg-surface border border-outline-variant hover:border-primary p-2.5">
                <span className="w-10 h-10 rounded-full bg-primary text-on-primary flex items-center justify-center shrink-0"><Icon name="play_arrow" size={22} /></span>
                <span className="min-w-0">
                  <span className="block text-body-sm font-medium text-on-surface truncate">{renders[0].file}</span>
                  <span className="block font-mono text-mono-sm text-on-surface-variant num">{fmtBytes(renders[0].bytes)} · {ago(renders[0].modified)}</span>
                </span>
              </button>
            ) : <p className="text-body-sm text-on-surface-variant">{s.projectState === 'unavailable' ? "Can't read the project's out/ folder. Open the app with npm run dev." : 'No videos in out/ yet.'}</p>}
            {renders[0] && (
              <a href={`${renders[0].url}?download=1`} download={renders[0].file} className="btn-primary !min-h-10 self-start" aria-label={`Download ${renders[0].file}`}><Icon name="download" size={16} /> Download</a>
            )}
            <a href={href('renders')} className="mt-auto font-label text-label-sm text-primary hover:underline">{renders.length > 1 ? `All ${renders.length} renders` : 'Render & export'}</a>
          </article>
          <article className="card p-5 flex flex-col gap-3 flex-1">
            <h2 className="font-title text-title-lg text-on-surface">Voice</h2>
            {lesson ? (
              <>
                <p className="text-body-sm text-on-surface-variant">{itemShort(lesson, s.courseOf(lesson))} uses <span className="text-on-surface font-medium">{VOICES[s.effectiveVoice(lesson).id].name}</span>.</p>
                <p className="text-body-sm text-on-surface-variant num">{lessonWords(lesson)} words · {isVoiced(lesson) ? `voiced, ${fmtTime(lessonSeconds(lesson))}` : `about ${fmtTime(lessonSeconds(lesson))} of narration`}.</p>
              </>
            ) : <p className="text-body-sm text-on-surface-variant">Speech-check results appear here after the first voicing run.</p>}
            <a href={href('voice')} className="mt-auto font-label text-label-sm text-primary hover:underline">Open voice studio</a>
          </article>
        </div>
      </section>

      <section className="card p-6 flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="w-9 h-9 rounded-md bg-primary text-on-primary flex items-center justify-center"><Icon name="video_library" size={20} /></span>
            <div>
              <h2 className="font-headline text-headline-md text-on-surface">Your videos</h2>
              <p className="text-body-sm text-on-surface-variant">Lessons and videos with work in them first, then the rest</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filter by type">
            {(['All', ...VIDEO_TYPES] as const).map((f) => (
              <FilterPill key={f} active={filter === f} onClick={() => setFilter(f)}>{f === 'All' ? `All (${s.lessons.length})` : f}</FilterPill>
            ))}
          </div>
        </div>
        {shown.length === 0 ? (
          <EmptyState icon="video_library" title={s.lessons.length ? `No ${filter.toLowerCase()} videos` : 'No lessons yet'} body={s.lessons.length ? 'Try another filter.' : 'Lessons you create in the library appear here.'}
            action={!s.lessons.length && <button type="button" className="btn-primary" onClick={() => go('courses')}><Icon name="add" size={16} /> Add a lesson</button>} />
        ) : (
          <div className="w-full overflow-x-auto rounded-lg bg-surface border border-outline-variant p-2">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-outline-variant text-on-surface-variant">
                  {['Video', 'Voice', 'Captions', 'Status', 'Edited'].map((h) => <th key={h} scope="col" className="py-3 px-3 font-label text-label-sm">{h}</th>)}
                  <th scope="col" className="py-3 px-3 text-right"><span className="sr-only">Actions</span></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant">
                {shown.map((l) => (
                  <tr key={l.id} className="hover:bg-surface-container-low transition-colors cursor-pointer" onClick={() => open(l.id, 'scripts')}>
                    <td className="py-3.5 px-3">
                      <div className="flex items-center gap-3.5">
                        <div className="relative">
                          <LessonThumb lesson={l} kit={s.effectiveKit(l).kit} className="w-24" />
                          <span className="absolute bottom-1 right-1 px-1.5 py-0.5 rounded-sm bg-brand-navy-deep/85 text-media-on font-mono text-mono-sm num">{lessonRuntime(l) ? fmtTime(lessonRuntime(l)) : "—"}</span>
                        </div>
                        <div className="flex flex-col gap-1">
                          <span className="text-body-md font-medium text-on-surface">{s.label(l)}</span>
                          <div className="flex items-center gap-2"><TypeTag type={l.type} /><span className="text-label-sm font-label text-on-surface-variant">{s.courses.find((c) => c.id === l.courseId)?.name}</span></div>
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-3 text-body-sm text-on-surface-variant whitespace-nowrap">{VOICES[s.effectiveVoice(l).id].name}</td>
                    <td className="py-3.5 px-3 text-body-sm text-on-surface-variant whitespace-nowrap">{{ burned: 'Burned-in', sidecar: 'SRT + VTT', both: 'Burned-in + SRT' }[l.captions.mode]}</td>
                    <td className="py-3.5 px-3"><StatusChip status={lessonStatus(l)} /></td>
                    <td className="py-3.5 px-3 text-body-sm text-on-surface-variant whitespace-nowrap">{ago(l.updatedAt)}</td>
                    <td className="py-3.5 px-3 text-right" onClick={(e) => e.stopPropagation()}>
                      <Menu trigger={({ toggle }) => <button type="button" onClick={toggle} aria-label={`Actions for ${s.label(l)}`} className="icon-btn"><Icon name="more_horiz" size={20} /></button>}>
                        {(close) => (
                          <>
                            <MenuItem icon="description" onClick={() => { close(); open(l.id, 'scripts'); }}>Edit script</MenuItem>
                            <MenuItem icon="view_timeline" onClick={() => { close(); open(l.id, 'timeline'); }}>Open in Scenes</MenuItem>
                            <MenuItem icon="closed_caption" onClick={() => { close(); open(l.id, 'captions'); }}>Captions</MenuItem>
                            <MenuItem icon="movie" onClick={() => { close(); open(l.id, 'renders'); }}>Render</MenuItem>
                          </>
                        )}
                      </Menu>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {filtered.length > 6 && (
              <button type="button" onClick={() => setShowAll((v) => !v)} className="w-full py-2.5 font-label text-label-sm text-primary hover:underline">
                {showAll ? 'Show fewer' : `Show all ${filtered.length} lessons`}
              </button>
            )}
          </div>
        )}
      </section>
      {video && <VideoDialog render={video} onClose={() => setVideo(null)} />}
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-0.5">
      <span className="font-label text-label-sm text-[#454654] dark:text-media-on-variant">{label}</span>
      <span className="font-headline text-headline-md text-brand-navy-deep dark:text-media-on num">{value}</span>
    </div>
  );
}
