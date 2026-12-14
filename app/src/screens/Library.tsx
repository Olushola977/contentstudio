import { useMemo, useState } from 'react';
import { byNumber, FORMATS, fmtTime, qualityKey, isVoiced, lessonRuntime, lessonStatus, nextStage, stagesDone, TERMS, termsOf, useStore, VIDEO_TYPES, VOICES, type Course, type Format, type Lesson, type VideoStatus, type VideoType } from '../store';
import { go } from '../router';
import { Bar, cx, EmptyState, FilterPill, Icon, Menu, MenuItem, Segmented } from '../components/ui';
import { Dialog, LessonThumb, PromptDialog } from '../components/Common';
import { BatchBanner, BatchDraftDialog } from '../components/DraftDialog';
import { ImageDrop, ProjectDialog } from '../components/ProjectDialog';

type Prompt = { title: string; label: string; initial?: string; confirm: string; onSubmit: (v: string) => void };

export function Library() {
  const s = useStore();
  const [type, setType] = useState<'all' | VideoType>('all');
  const [status, setStatus] = useState<'all' | VideoStatus>('all');
  const [kit, setKit] = useState('all');
  const [projectFilter, setProjectFilter] = useState('all');
  const [editing, setEditing] = useState<Course | 'new' | null>(null);
  const [draftAll, setDraftAll] = useState<Course | null>(null);
  const [q, setQ] = useState('');
  const [closed, setClosed] = useState<Record<string, boolean>>({});
  const [prompt, setPrompt] = useState<Prompt | null>(null);
  const [newLesson, setNewLesson] = useState<{ courseId: string; moduleId?: string } | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<{ kind: 'course' | 'lesson'; id: string; name: string; noun: string } | null>(null);

  const lessons = useMemo(() => s.lessons.filter((l) => {
    const k = s.effectiveKit(l).kit?.id ?? 'none';
    return (type === 'all' || l.type === type) && (status === 'all' || lessonStatus(l) === status) && (kit === 'all' || k === kit) &&
      (projectFilter === 'all' || l.courseId === projectFilter) &&
      (!q.trim() || `${l.number} ${l.title}`.toLowerCase().includes(q.trim().toLowerCase()));
  }).sort((a, b) => s.courses.findIndex((c) => c.id === a.courseId) - s.courses.findIndex((c) => c.id === b.courseId) || byNumber(a, b)), [s, type, status, kit, q, projectFilter]);

  const newCourse = () => setEditing('new');
  // Batch actions work on what the filters show. Course lessons built in studio/src are voiced from voice-tools/.
  const voiceable = lessons.filter((l) => !l.project && l.scenes.some((x) => x.text.trim()) && !isVoiced(l));
  const renderable = lessons.filter((l) => !l.project && isVoiced(l));
  const voiceAll = async () => { for (const l of voiceable) await s.startVoice(l); };
  const renderAll = async () => { for (const l of renderable) await s.startRender(l, qualityKey(l.quality ?? s.workspace.quality)); };
  const current = s.course ?? s.courses[0];
  const newItemLabel = `New ${termsOf(current).item.toLowerCase()}`;

  return (
    <div className="p-6 flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-headline text-headline-lg text-on-surface">Projects</h1>
          <p className="text-body-md text-on-surface-variant">Courses with modules and lessons, and brands with campaigns of ads, social and product videos.</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button type="button" disabled={!voiceable.length} onClick={voiceAll} title="Voices every lesson or video shown below that has a script and isn't voiced yet" className="btn !min-h-10 !px-4 bg-surface-container border border-outline text-on-surface hover:bg-surface-container-high">
            <Icon name="graphic_eq" size={18} className="text-primary" /> Voice all ({voiceable.length})
          </button>
          <button type="button" disabled={!renderable.length} onClick={renderAll} title="Renders every voiced lesson or video shown below, in its own format" className="btn !min-h-10 !px-4 bg-surface-container border border-outline text-on-surface hover:bg-surface-container-high">
            <Icon name="movie" size={18} className="text-primary" /> Render all ({renderable.length})
          </button>
          <button type="button" onClick={newCourse} className={cx(s.courses.length ? 'btn !min-h-10 !px-4 bg-surface-container border border-outline text-on-surface hover:bg-surface-container-high' : 'btn-primary !min-h-10 !px-5 !text-label-lg')}>
            <Icon name="create_new_folder" size={18} /> New project
          </button>
          {s.courses.length > 0 && (
            <button type="button" onClick={() => setNewLesson({ courseId: current.id })} className="btn-primary !min-h-10 !px-5 !text-label-lg">
              <Icon name="add" size={18} /> {newItemLabel}
            </button>
          )}
        </div>
      </div>

      <BatchBanner />
      {s.courses.length === 0 ? (
        <EmptyState icon="folder_copy" title="No projects yet" body="Make a course of lessons, or a brand project for ads and product videos. Create one to get started."
          action={<button type="button" className="btn-primary" onClick={newCourse}><Icon name="add" size={16} /> Create a project</button>} />
      ) : (
        <>
          <div className="card p-4 flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filter by video type">
              <span className="font-label text-label-sm text-on-surface-variant mr-1">Type:</span>
              {(['all', ...VIDEO_TYPES] as const).map((t) => <FilterPill key={t} active={type === t} onClick={() => setType(t)}>{t === 'all' ? 'All' : t}</FilterPill>)}
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <label className="relative flex items-center">
                <span className="sr-only">Search lessons</span>
                <Icon name="search" size={18} className="absolute left-2.5 text-on-surface-variant pointer-events-none" />
                <input value={q} onChange={(e) => setQ(e.target.value)} type="search" placeholder="Filter by title..." className="field !min-h-[32px] !py-1 pl-8 w-48" />
              </label>
              <select value={projectFilter} onChange={(e) => setProjectFilter(e.target.value)} aria-label="Filter by project" className="field !w-auto !min-h-[32px] !py-1">
                <option value="all">Project: All</option>
                {s.courses.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
              <select value={status} onChange={(e) => setStatus(e.target.value as typeof status)} aria-label="Filter by status" className="field !w-auto !min-h-[32px] !py-1">
                <option value="all">Status: All</option>
                {(['Draft', 'Script ready', 'Voiced', 'Rendered'] as const).map((x) => <option key={x} value={x}>{x}</option>)}
              </select>
              <select value={kit} onChange={(e) => setKit(e.target.value)} aria-label="Filter by brand kit" className="field !w-auto !min-h-[32px] !py-1">
                <option value="all">Brand kit: All</option>
                {s.kits.map((k) => <option key={k.id} value={k.id}>{k.name}</option>)}
                <option value="none">No brand kit</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <aside aria-label="Projects" className="lg:col-span-4 flex flex-col gap-4">
              {s.courses.map((c) => {
                const t = termsOf(c);
                return (
                  <CourseTree key={c.id} course={c} closed={closed} toggle={(id) => setClosed((x) => ({ ...x, [id]: !x[id] }))}
                    onAddModule={() => setPrompt({ title: `New ${t.group.toLowerCase()}`, label: `${t.group} name`, initial: `${t.group} ${c.modules.length + 1}`, confirm: `Add ${t.group.toLowerCase()}`, onSubmit: (v) => s.addModule(c.id, v) })}
                    onRenameModule={(m) => setPrompt({ title: `Rename ${t.group.toLowerCase()}`, label: `${t.group} name`, initial: m.name, confirm: 'Save', onSubmit: (v) => s.renameModule(c.id, m.id, v) })}
                    onAddLesson={(moduleId) => setNewLesson({ courseId: c.id, moduleId })}
                    onEdit={() => setEditing(c)}
                    onDraftAll={() => setDraftAll(c)}
                    onDelete={() => setConfirmDelete({ kind: 'course', id: c.id, name: c.name, noun: t.project.toLowerCase() === 'brand' ? 'brand project' : 'course' })} />
                );
              })}
            </aside>

            <section className="lg:col-span-8">
              {lessons.length === 0 ? (
                <EmptyState icon={s.lessons.length ? 'filter_alt_off' : 'movie'} title={s.lessons.length ? 'Nothing matches these filters' : 'No lessons or videos yet'}
                  body={s.lessons.length ? 'Try another type, status, project or brand kit, or clear the search.' : 'Add a lesson or a video to a project, then write its script.'}
                  action={s.lessons.length
                    ? <button type="button" className="btn-secondary" onClick={() => { setType('all'); setStatus('all'); setKit('all'); setQ(''); setProjectFilter('all'); }}>Clear filters</button>
                    : <button type="button" className="btn-primary" onClick={() => setNewLesson({ courseId: current.id })}><Icon name="add" size={16} /> {newItemLabel}</button>} />
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {lessons.map((l) => <LessonCard key={l.id} l={l} active={s.lesson?.id === l.id}
                    onRename={() => setPrompt({ title: `Rename ${termsOf(s.courseOf(l)).item.toLowerCase()}`, label: 'Title', initial: l.title, confirm: 'Save', onSubmit: (v) => s.updateLesson(l.id, { title: v }) })}
                    onDelete={() => setConfirmDelete({ kind: 'lesson', id: l.id, name: s.label(l), noun: termsOf(s.courseOf(l)).item.toLowerCase() })} />)}
                </div>
              )}
            </section>
          </div>
        </>
      )}

      {draftAll && <BatchDraftDialog course={draftAll} onClose={() => setDraftAll(null)} />}
      {prompt && <PromptDialog {...prompt} onClose={() => setPrompt(null)} />}
      {newLesson && <NewLessonDialog {...newLesson} onClose={() => setNewLesson(null)} />}
      {editing && <ProjectDialog project={editing === 'new' ? undefined : editing} onClose={() => setEditing(null)}
        onCreated={(c) => { if (editing === 'new') setNewLesson({ courseId: c.id, moduleId: c.modules[0]?.id }); }} />}
      {confirmDelete && (
        <Dialog title={`Delete ${confirmDelete.noun}?`} onClose={() => setConfirmDelete(null)} footer={<>
          <button type="button" className="btn-secondary" onClick={() => setConfirmDelete(null)}>Cancel</button>
          <button type="button" className="btn bg-status-attention text-white hover:opacity-90" onClick={() => {
            if (confirmDelete.kind === 'course') s.deleteCourse(confirmDelete.id); else s.deleteLesson(confirmDelete.id);
            s.toast(`Deleted ${confirmDelete.name}.`, 'info');
            setConfirmDelete(null);
          }}>Delete</button>
        </>}>
          <p className="text-body-md text-on-surface">
            {confirmDelete.kind === 'course' ? `This removes ${confirmDelete.name} and everything in it from the app, including scripts. Images in projects/${confirmDelete.id}/ stay on disk.` : `This deletes ${confirmDelete.name} and its script.`} It can't be undone.
          </p>
        </Dialog>
      )}
    </div>
  );
}

function CourseTree({ course, closed, toggle, onAddModule, onRenameModule, onAddLesson, onEdit, onDraftAll, onDelete }: {
  course: Course; closed: Record<string, boolean>; toggle: (id: string) => void;
  onAddModule: () => void; onRenameModule: (m: Course['modules'][number]) => void; onAddLesson: (moduleId: string) => void; onEdit: () => void; onDraftAll: () => void; onDelete: () => void;
}) {
  const s = useStore();
  const t = termsOf(course);
  const kit = s.kits.find((k) => k.id === course.kitId);
  const count = s.lessons.filter((l) => l.courseId === course.id).length;
  const assets = course.assets ?? [];
  const [uploading, setUploading] = useState(false);
  const upload = async (files: File[]) => {
    setUploading(true);
    try {
      const saved = await s.uploadAssets(course.id, files);
      s.toast(`Saved ${saved.length} image${saved.length === 1 ? '' : 's'} to projects/${course.id}/assets/.`, 'ready');
    } catch (e) { s.toast((e as Error).message, 'attention'); }
    setUploading(false);
  };
  const facts = [course.audience, course.level, course.language, course.format, course.voice && VOICES[course.voice].name].filter(Boolean);
  return (
    <div className="card p-5 flex flex-col gap-4">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 flex flex-col gap-1">
          <span className="inline-flex items-center gap-1 self-start px-2 py-0.5 rounded-full bg-surface-container border border-outline-variant font-label text-label-sm text-on-surface-variant">
            <Icon name={t.icon} size={14} className="text-primary" /> {t.project}
          </span>
          <h2 className="font-title text-title-lg text-on-surface truncate">{course.name}</h2>
          <p className="text-label-sm font-label text-on-surface-variant">{count} {count === 1 ? t.item.toLowerCase() : t.items} · {kit ? kit.name : 'workspace brand kit'}</p>
        </div>
        <Menu trigger={({ toggle: tg }) => <button type="button" onClick={tg} className="icon-btn" aria-label={`Actions for ${course.name}`}><Icon name="more_horiz" size={20} /></button>}>
          {(close) => (
            <>
              <MenuItem icon="edit_note" onClick={() => { close(); onEdit(); }}>Edit details</MenuItem>
              <MenuItem icon="auto_awesome" onClick={() => { close(); onDraftAll(); }}>Draft all empty {t.items} with AI…</MenuItem>
              <MenuItem icon="add" onClick={() => { close(); onAddModule(); }}>Add {t.group.toLowerCase()}</MenuItem>
              <MenuItem icon="delete" danger onClick={() => { close(); onDelete(); }}>Delete {t.project.toLowerCase() === 'brand' ? 'project' : 'course'}</MenuItem>
            </>
          )}
        </Menu>
      </div>
      {(course.description || facts.length > 0) && (
        <button type="button" onClick={onEdit} className="text-left rounded-md -mx-1 px-1 hover:bg-surface-container-low" aria-label={`Edit details of ${course.name}`}>
          {course.description && <p className="text-body-sm text-on-surface line-clamp-2">{course.description}</p>}
          {facts.length > 0 && <p className="text-body-sm text-on-surface-variant">{facts.join(' · ')}</p>}
          {course.website && <p className="text-body-sm text-primary truncate">{course.website}</p>}
        </button>
      )}
      {course.kind === 'brand' && (
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <span className="font-label text-label-sm text-on-surface-variant">Product images ({assets.length})</span>
            {uploading && <span className="text-body-sm text-on-surface-variant">Saving…</span>}
          </div>
          {assets.length > 0 && (
            <div className="flex gap-1.5 overflow-x-auto pb-1">
              {assets.slice(0, 12).map((a) => <img key={a.url} src={a.url} alt={a.name} title={a.name} className="w-14 h-14 shrink-0 rounded-md object-contain bg-surface-container border border-outline-variant" />)}
            </div>
          )}
          <ImageDrop compact onFiles={upload} />
        </div>
      )}
      <div className="flex flex-col gap-3" role="tree">
        {course.modules.map((m) => {
          const isOpen = !closed[m.id];
          const lessons = s.lessons.filter((l) => l.moduleId === m.id).sort(byNumber);
          return (
            <div key={m.id} role="treeitem" aria-expanded={isOpen} className={cx('rounded-lg border border-outline-variant p-3 flex flex-col gap-2', isOpen ? 'bg-surface' : 'bg-surface-container-low')}>
              <div className="flex items-center justify-between gap-1 group">
                <button type="button" onClick={() => toggle(m.id)} className="flex-1 min-w-0 flex items-center justify-between text-body-sm font-medium text-on-surface text-left">
                  <span className="flex items-center gap-1.5 min-w-0">
                    <Icon name={isOpen ? 'expand_more' : 'chevron_right'} size={18} className={isOpen ? 'text-primary' : 'text-on-surface-variant'} />
                    <span className="truncate">{m.name}</span>
                  </span>
                  <span className="font-mono text-mono-sm text-on-surface-variant num shrink-0 ml-2">{lessons.length}</span>
                </button>
                <button type="button" onClick={() => onRenameModule(m)} className="icon-btn !w-7 !h-7 opacity-60 group-hover:opacity-100" aria-label={`Rename ${m.name}`}><Icon name="edit" size={16} /></button>
              </div>
              {isOpen && (
                <div className="pl-4 flex flex-col gap-1.5" role="group">
                  {lessons.map((l) => {
                    const active = s.lesson?.id === l.id;
                    return (
                      <button key={l.id} type="button" role="treeitem" aria-selected={active}
                        onClick={() => { s.openLesson(l.id); document.getElementById(`card-${l.id}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' }); }}
                        className={cx('px-3 py-2 rounded-md text-body-sm flex items-center justify-between text-left transition-colors', active ? 'bg-primary text-on-primary font-medium' : 'hover:bg-surface-container-low text-on-surface-variant')}>
                        <span className="truncate">{course.kind === 'brand' ? l.title : `${l.number} · ${l.title}`}</span>
                        <span className={cx('w-2 h-2 rounded-full shrink-0 ml-2', lessonStatus(l) === 'Draft' ? 'bg-on-surface-variant' : 'bg-primary')} aria-label={lessonStatus(l)} title={lessonStatus(l)} />
                      </button>
                    );
                  })}
                  <button type="button" onClick={() => onAddLesson(m.id)} className="px-3 py-2 rounded-md text-body-sm text-primary hover:bg-surface-container-low flex items-center gap-1.5">
                    <Icon name="add" size={16} /> Add {t.item.toLowerCase()}
                  </button>
                </div>
              )}
            </div>
          );
        })}
        <button type="button" onClick={onAddModule} className="rounded-lg border border-dashed border-outline p-2.5 text-body-sm text-on-surface-variant hover:text-primary hover:border-primary flex items-center justify-center gap-1.5">
          <Icon name="add" size={16} /> Add {t.group.toLowerCase()}
        </button>
      </div>
    </div>
  );
}

function LessonCard({ l, active, onRename, onDelete }: { l: Lesson; active: boolean; onRename: () => void; onDelete: () => void }) {
  const s = useStore();
  const done = stagesDone(l);
  const kit = s.effectiveKit(l).kit;
  const c = s.courseOf(l);
  const open = (to: string) => { s.openLesson(l.id); go(to); };
  return (
    <article id={`card-${l.id}`} onClick={() => s.openLesson(l.id)} className={cx('card card-hover p-4 flex flex-col justify-between gap-3 cursor-pointer', active && '!border-primary ring-1 ring-primary')}>
      <div className="flex flex-col gap-3">
        <div className="relative">
          <LessonThumb lesson={l} kit={kit} className="w-full !rounded-lg" />
          <span className="absolute bottom-2 right-2 px-2 py-0.5 rounded-sm bg-brand-navy-deep/85 font-mono text-mono-sm text-media-on num">{lessonRuntime(l) ? `${isVoiced(l) ? '' : '~'}${fmtTime(lessonRuntime(l))}` : 'Not started'}</span>
          <span className={cx('absolute top-2 left-2 px-2.5 py-0.5 rounded-full font-label text-label-sm', lessonStatus(l) === 'Draft' ? 'bg-brand-navy-deep/85 text-media-on' : 'bg-brand-yellow text-brand-navy-deep')}>{lessonStatus(l)}</span>
          <span className="absolute top-2 right-2 px-2 py-0.5 rounded-sm bg-brand-navy-deep/85 font-mono text-mono-sm text-media-on">{s.effectiveFormat(l)}</span>
          {l.aiDraft && !l.aiDraft.reviewed && <span className="absolute bottom-2 left-2 px-2 py-0.5 rounded-sm bg-brand-yellow text-brand-navy-deep font-label text-label-sm flex items-center gap-1" title="Drafted by AI. Read it before voicing."><Icon name="auto_awesome" size={12} /> AI draft · review</span>}
        </div>
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <h3 className="font-title text-title-md text-on-surface">{s.label(l)}</h3>
            <p className="text-body-sm text-on-surface-variant">{c?.name} · {l.week ? `Week ${l.week} · ` : ''}{l.type} · {VOICES[s.effectiveVoice(l).id].name}{l.renders?.length ? ` · ${l.renders.length} render${l.renders.length === 1 ? '' : 's'}` : ''}</p>
          </div>
          <div onClick={(e) => e.stopPropagation()}>
            <Menu trigger={({ toggle }) => <button type="button" onClick={toggle} className="icon-btn" aria-label={`Actions for ${s.label(l)}`}><Icon name="more_vert" size={20} /></button>}>
              {(close) => (
                <>
                  <MenuItem icon="edit" onClick={() => { close(); onRename(); }}>Rename</MenuItem>
                  {l.project && <MenuItem icon="sync" onClick={() => { close(); s.reimportLesson(l.id); s.toast(`Lesson ${l.number} reloaded from studio/src/${l.project!.dir}.`, 'ready'); }}>Reload script from project</MenuItem>}
                  <MenuItem icon="delete" danger onClick={() => { close(); onDelete(); }}>Delete</MenuItem>
                </>
              )}
            </Menu>
          </div>
        </div>
      </div>
      <div className="flex flex-col gap-3">
        <div className="flex flex-col gap-1.5">
          <div className="flex justify-between font-label text-label-sm text-on-surface-variant">
            <span>{done} of 5 stages{nextStage(l) ? ` · next: ${nextStage(l)}` : ''}</span>
            <span className="font-mono text-mono-sm text-primary num">{done * 20}%</span>
          </div>
          <Bar value={done / 5} />
        </div>
        <div className="flex items-center justify-between pt-2 border-t border-outline-variant" onClick={(e) => e.stopPropagation()}>
          <button type="button" onClick={() => open('timeline')} className="font-label text-label-sm text-on-surface-variant hover:text-on-surface">Open scenes</button>
          <button type="button" onClick={() => open('scripts')} className="inline-flex items-center gap-1 font-label text-label-sm text-primary hover:underline">Edit script <Icon name="arrow_forward" size={16} /></button>
        </div>
      </div>
    </article>
  );
}

function NewLessonDialog({ courseId, moduleId, onClose }: { courseId: string; moduleId?: string; onClose: () => void }) {
  const s = useStore();
  const [cId, setCId] = useState(courseId);
  const course = s.courses.find((c) => c.id === cId)!;
  const brand = course.kind === 'brand';
  const t = TERMS[course.kind ?? 'course'];
  const [mId, setMId] = useState(moduleId ?? course.modules[0]?.id ?? '');
  const modIndex = Math.max(0, course.modules.findIndex((m) => m.id === mId));
  const inModule = s.lessons.filter((l) => l.moduleId === mId).length;
  const autoNumber = `${modIndex + 1}.${inModule + 1}`;
  const [number, setNumber] = useState(autoNumber);
  const [title, setTitle] = useState('');
  const [type, setType] = useState<VideoType>(brand ? 'Ad' : 'Explainer');
  const [format, setFormat] = useState<Format>(course.format ?? '16:9');
  const [image, setImage] = useState<string | undefined>(course.assets?.[0]?.url);
  const types: VideoType[] = brand ? ['Ad', 'Social', 'Product'] : VIDEO_TYPES;
  const ok = title.trim() && (brand || number.trim()) && mId;
  const switchCourse = (id: string) => {
    const c = s.courses.find((x) => x.id === id)!;
    setCId(id); setMId(c.modules[0]?.id ?? ''); setFormat(c.format ?? '16:9'); setImage(c.assets?.[0]?.url);
    setType(c.kind === 'brand' ? 'Ad' : 'Explainer');
  };
  const create = () => {
    if (!ok) return;
    const l = s.addLesson({
      courseId: cId, moduleId: mId, number: brand ? autoNumber : number.trim(), title: title.trim(), type,
      format: format === (course.format ?? '16:9') ? undefined : format, image: brand ? image : undefined,
    });
    s.toast(`Created ${brand ? l.title : `Lesson ${l.number}`}. Write its script next.`, 'ready', { label: 'Open script', to: 'scripts' });
    onClose();
  };
  return (
    <Dialog wide={brand && !!course.assets?.length} title={`New ${t.item.toLowerCase()}`} onClose={onClose} footer={<>
      <button type="button" className="btn-secondary" onClick={onClose}>Cancel</button>
      <button type="button" className="btn-blue" disabled={!ok} onClick={create}>Create {t.item.toLowerCase()}</button>
    </>}>
      <div className="grid grid-cols-2 gap-3">
        <label className="flex flex-col gap-1">
          <span className="font-label text-label-sm text-on-surface-variant">Project</span>
          <select value={cId} onChange={(e) => switchCourse(e.target.value)} className="field">
            {s.courses.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </label>
        <label className="flex flex-col gap-1">
          <span className="font-label text-label-sm text-on-surface-variant">{t.group}</span>
          <select value={mId} onChange={(e) => setMId(e.target.value)} className="field">
            {course.modules.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
          </select>
        </label>
      </div>
      <div className={cx('grid gap-3', brand ? 'grid-cols-1' : 'grid-cols-[96px_1fr]')}>
        {!brand && (
          <label className="flex flex-col gap-1">
            <span className="font-label text-label-sm text-on-surface-variant">Number</span>
            <input value={number} onChange={(e) => setNumber(e.target.value)} className="field font-mono" />
          </label>
        )}
        <label className="flex flex-col gap-1">
          <span className="font-label text-label-sm text-on-surface-variant">Title</span>
          <input autoFocus value={title} onChange={(e) => setTitle(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && create()} className="field"
            placeholder={brand ? 'Summer sale: 30% off running shoes' : 'What is software testing?'} />
        </label>
      </div>
      <div className="flex flex-wrap gap-6">
        <div className="flex flex-col gap-1">
          <span className="font-label text-label-sm text-on-surface-variant">Video type</span>
          <div className="flex gap-2">{types.map((x) => <FilterPill key={x} active={type === x} onClick={() => setType(x)}>{x}</FilterPill>)}</div>
        </div>
        <div className="flex flex-col gap-1">
          <span className="font-label text-label-sm text-on-surface-variant">Format</span>
          <Segmented label="Video format" mono value={format} onChange={setFormat} options={FORMATS.map((f) => ({ value: f.value, label: f.label }))} />
        </div>
      </div>
      {brand && (
        <div className="flex flex-col gap-1.5">
          <span className="font-label text-label-sm text-on-surface-variant">Product image for the opening and closing scenes</span>
          {course.assets?.length ? (
            <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Product image">
              {course.assets.map((a) => (
                <button key={a.url} type="button" role="radio" aria-checked={image === a.url} onClick={() => setImage(image === a.url ? undefined : a.url)} title={a.name}
                  className={cx('w-20 h-20 rounded-md border bg-surface-container overflow-hidden', image === a.url ? 'border-primary ring-2 ring-primary' : 'border-outline-variant hover:border-outline')}>
                  <img src={a.url} alt={a.name} className="w-full h-full object-contain" />
                </button>
              ))}
            </div>
          ) : <p className="text-body-sm text-on-surface-variant">No product images in {course.name} yet. Add them on the project card or in Edit details; you can pick one per scene later.</p>}
        </div>
      )}
    </Dialog>
  );
}
