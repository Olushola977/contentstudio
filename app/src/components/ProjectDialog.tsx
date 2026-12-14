import { useEffect, useMemo, useRef, useState } from 'react';
import { DEFAULT_COLORS, FORMATS, fmtBytes, TERMS, useStore, VOICES, type Asset, type Course, type Format, type MusicSetting, type ProjectKind, type VoiceId } from '../store';
import { Dialog } from './Common';
import { MusicControls } from './Music';
import { cx, Icon, Segmented } from './ui';

const LEVELS = ['Beginner', 'Intermediate', 'Advanced', 'Mixed'];
const KIND_INFO: Record<ProjectKind, { title: string; body: string }> = {
  course: { title: 'Course', body: 'Teach a subject in modules and lessons: explainer videos with scripts, quizzes and captions.' },
  brand: { title: 'Brand', body: 'Make ads, social posts and product videos for a brand, built from its product images.' },
};

const Field = ({ label, hint, children, className }: { label: string; hint?: string; children: React.ReactNode; className?: string }) => (
  <label className={cx('flex flex-col gap-1', className)}>
    <span className="font-label text-label-sm text-on-surface-variant">{label}</span>
    {children}
    {hint && <span className="text-body-sm text-on-surface-variant">{hint}</span>}
  </label>
);

/** Picks image files: a drop zone with a file button. */
export function ImageDrop({ onFiles, compact }: { onFiles: (f: File[]) => void; compact?: boolean }) {
  const input = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  const take = (list: FileList | null) => {
    const files = [...(list ?? [])].filter((f) => /^image\/(png|jpeg|webp|gif)$/.test(f.type));
    if (files.length) onFiles(files);
  };
  return (
    <div
      onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)}
      onDrop={(e) => { e.preventDefault(); setOver(false); take(e.dataTransfer.files); }}
      className={cx('rounded-lg border border-dashed flex items-center justify-center gap-2 text-body-sm text-on-surface-variant transition-colors',
        compact ? 'p-2' : 'p-4 flex-col text-center', over ? 'border-primary bg-primary/5' : 'border-outline')}>
      <Icon name="add_photo_alternate" size={compact ? 18 : 28} className="text-primary" />
      <span>{compact ? '' : 'Drop product images here, or '}
        <button type="button" className="text-primary font-medium hover:underline" onClick={() => input.current?.click()}>{compact ? 'Add images' : 'choose files'}</button>
        {compact ? '' : '. PNG, JPEG, WebP or GIF, up to 50 MB each.'}
      </span>
      <input ref={input} type="file" accept="image/png,image/jpeg,image/webp,image/gif" multiple className="hidden" onChange={(e) => { take(e.target.files); e.target.value = ''; }} />
    </div>
  );
}

/** Thumbnails of images, saved or about to be saved, each with a remove button. */
export function Thumbs({ items, onRemove }: { items: { key: string; url: string; name: string; note?: string }[]; onRemove?: (key: string) => void }) {
  if (!items.length) return null;
  return (
    <ul className="grid grid-cols-4 sm:grid-cols-5 gap-2">
      {items.map((x) => (
        <li key={x.key} className="relative group rounded-md overflow-hidden border border-outline-variant bg-surface-container aspect-square">
          <img src={x.url} alt={x.name} className="w-full h-full object-contain" />
          <span className="absolute bottom-0 inset-x-0 px-1.5 py-0.5 bg-brand-navy-deep/75 text-white text-[11px] truncate" title={x.name}>{x.note ? `${x.note} · ` : ''}{x.name}</span>
          {onRemove && (
            <button type="button" onClick={() => onRemove(x.key)} aria-label={`Remove ${x.name}`}
              className="absolute top-1 right-1 w-6 h-6 rounded-full bg-brand-navy-deep/80 text-white flex items-center justify-center opacity-80 hover:opacity-100">
              <Icon name="close" size={14} />
            </button>
          )}
        </li>
      ))}
    </ul>
  );
}

/** Chooses a scene's image from its project's images, or adds new ones. Shown for brand projects and any project with images. */
export function SceneImagePicker({ lessonCourseId, value, onChange }: { lessonCourseId: string; value?: string; onChange: (url?: string) => void }) {
  const s = useStore();
  const course = s.courses.find((c) => c.id === lessonCourseId);
  const [busy, setBusy] = useState(false);
  if (!course || (course.kind !== 'brand' && !course.assets?.length && !value)) return null;
  const assets = course.assets ?? [];
  const upload = async (files: File[]) => {
    setBusy(true);
    try { const saved = await s.uploadAssets(course.id, files); if (saved[0]) onChange(saved[0].url); } catch (e) { s.toast((e as Error).message, 'attention'); }
    setBusy(false);
  };
  return (
    <div className="flex flex-col gap-1.5">
      <span className="font-label text-label-sm text-on-surface-variant">Scene image{busy ? ' · saving…' : ''}</span>
      <div className="flex flex-wrap gap-2 items-center" role="radiogroup" aria-label="Scene image">
        <button type="button" role="radio" aria-checked={!value} onClick={() => onChange(undefined)}
          className={cx('w-14 h-14 rounded-md border flex items-center justify-center text-label-sm font-label text-on-surface-variant', !value ? 'border-primary ring-2 ring-primary' : 'border-outline-variant hover:border-outline')}>None</button>
        {assets.map((a) => (
          <button key={a.url} type="button" role="radio" aria-checked={value === a.url} onClick={() => onChange(a.url)} title={a.name}
            className={cx('w-14 h-14 rounded-md border bg-surface-container overflow-hidden', value === a.url ? 'border-primary ring-2 ring-primary' : 'border-outline-variant hover:border-outline')}>
            <img src={a.url} alt={a.name} className="w-full h-full object-contain" />
          </button>
        ))}
        <ImageDrop compact onFiles={upload} />
      </div>
    </div>
  );
}

/** Creates a project with its details, or edits an existing one. */
export function ProjectDialog({ project, onClose, onCreated }: { project?: Course; onClose: () => void; onCreated?: (c: Course) => void }) {
  const s = useStore();
  const editing = !!project;
  const [kind, setKind] = useState<ProjectKind>(project?.kind ?? 'course');
  const t = TERMS[kind];
  const [name, setName] = useState(project?.name ?? '');
  const [description, setDescription] = useState(project?.description ?? '');
  const [audience, setAudience] = useState(project?.audience ?? '');
  const [language, setLanguage] = useState(project?.language ?? 'English');
  const [level, setLevel] = useState(project?.level ?? 'Beginner');
  const [website, setWebsite] = useState(project?.website ?? '');
  const [cta, setCta] = useState(project?.cta ?? '');
  const [format, setFormat] = useState<Format>(project?.format ?? '16:9');
  const [voice, setVoice] = useState<VoiceId | ''>(project?.voice ?? '');
  const [kitChoice, setKitChoice] = useState<string>(project ? (project.kitId ?? '') : '');
  const [colors, setColors] = useState({ primary: DEFAULT_COLORS[1].value, accent: DEFAULT_COLORS[2].value });
  const [groups, setGroups] = useState('Module 1');
  const [pending, setPending] = useState<{ key: string; file: File; url: string }[]>([]);
  const [removed, setRemoved] = useState<string[]>([]);
  /** A saved image's URL, or the key of an image about to be uploaded. */
  const [logo, setLogo] = useState(project?.logo ?? '');
  const [captionDelay, setCaptionDelay] = useState(project?.captionDelay !== undefined ? String(project.captionDelay) : '');
  const [music, setMusic] = useState<MusicSetting | undefined>(project?.music);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  // New projects get sensible defaults for their kind until the user changes them.
  const touched = useRef<Record<string, boolean>>({});
  useEffect(() => {
    if (editing) return;
    if (!touched.current.format) setFormat(kind === 'brand' ? '9:16' : '16:9');
    if (!touched.current.groups) setGroups(kind === 'brand' ? 'Launch' : 'Module 1');
    if (!touched.current.kit) setKitChoice(kind === 'brand' ? 'new' : '');
  }, [kind, editing]);
  useEffect(() => () => pending.forEach((p) => URL.revokeObjectURL(p.url)), []); // eslint-disable-line react-hooks/exhaustive-deps

  const saved = (project?.assets ?? []).filter((a) => !removed.includes(a.url));
  const workspaceKit = s.kits.find((k) => k.id === s.workspace.kitId);
  const dupe = useMemo(() => s.courses.some((c) => c.id !== project?.id && c.name.trim().toLowerCase() === name.trim().toLowerCase()), [s.courses, name, project]);
  const ok = name.trim() && !dupe && !busy;

  const save = async () => {
    if (!ok) return;
    setBusy(true); setError('');
    let kitId = kitChoice || undefined;
    if (kitChoice === 'new') {
      const k = s.addKit(name.trim());
      s.updateKit(k.id, { colors: DEFAULT_COLORS.map((c) => (c.label === 'Primary' ? { ...c, value: colors.primary } : c.label === 'Accent' ? { ...c, value: colors.accent } : { ...c })) });
      kitId = k.id;
    }
    const details = {
      name: name.trim(), kind, description: description.trim() || undefined, audience: audience.trim() || undefined, language: language.trim() || undefined,
      format, voice: voice || undefined, kitId,
      captionDelay: captionDelay.trim() === '' || !Number.isFinite(Number(captionDelay)) ? undefined : Math.min(5, Math.max(-5, Number(captionDelay))),
      music,
      level: kind === 'course' ? level : undefined, website: kind === 'brand' ? website.trim() || undefined : undefined, cta: kind === 'brand' ? cta.trim() || undefined : undefined,
    };
    try {
      let c: Course;
      if (project) {
        s.updateCourse(project.id, details);
        c = { ...project, ...details };
        for (const url of removed) {
          const a = project.assets?.find((x) => x.url === url);
          if (a) await s.removeAsset(project.id, a);
        }
      } else {
        c = s.addCourse({ ...details, groups: groups.split('\n') });
      }
      let logoUrl = removed.includes(logo) ? '' : logo;
      if (pending.length) {
        const up = await s.uploadAssets(c.id, pending.map((p) => p.file));
        const i = pending.findIndex((p) => p.key === logo);
        if (i >= 0) logoUrl = up[i]?.url ?? '';
      }
      if (kind === 'brand' && (logoUrl || project?.logo)) s.updateCourse(c.id, { logo: logoUrl || undefined });
      s.toast(editing ? `Saved ${c.name}.` : `Created ${c.name}. Add ${kind === 'brand' ? 'a video' : 'a lesson'} to it next.`, 'ready');
      onCreated?.(c);
      onClose();
    } catch (e) {
      setError(`${(e as Error).message} The other details were saved. Images need the app running with npm run dev or npm run preview.`);
      setBusy(false);
    }
  };

  return (
    <Dialog wide title={editing ? `${TERMS[project!.kind ?? 'course'].project} details` : 'New project'} onClose={onClose} footer={<>
      {error && <p role="alert" className="mr-auto text-body-sm text-status-attention max-w-[60%]">{error}</p>}
      <button type="button" className="btn-secondary" onClick={onClose}>Cancel</button>
      <button type="button" className="btn-blue" disabled={!ok} onClick={save}>{busy ? 'Saving…' : editing ? 'Save details' : `Create ${t.project.toLowerCase()}`}</button>
    </>}>
      {!editing && (
        <div className="grid grid-cols-2 gap-3" role="radiogroup" aria-label="Project type">
          {(['course', 'brand'] as const).map((k) => (
            <button key={k} type="button" role="radio" aria-checked={kind === k} onClick={() => setKind(k)}
              className={cx('text-left rounded-lg border p-3.5 flex gap-3 transition-colors', kind === k ? 'border-primary ring-1 ring-primary bg-primary/5' : 'border-outline hover:bg-surface-container-low')}>
              <Icon name={TERMS[k].icon} size={24} className="text-primary shrink-0" />
              <span>
                <span className="block font-title text-title-md text-on-surface">{KIND_INFO[k].title}</span>
                <span className="block text-body-sm text-on-surface-variant">{KIND_INFO[k].body}</span>
              </span>
            </button>
          ))}
        </div>
      )}

      <div className="grid grid-cols-2 gap-3">
        <Field label={kind === 'brand' ? 'Brand or product name' : 'Course name'} className="col-span-2">
          <input autoFocus value={name} onChange={(e) => setName(e.target.value)} className="field" placeholder={kind === 'brand' ? 'Acme Sneakers' : 'Data Analysis with Excel'} aria-invalid={dupe} />
          {dupe && <span className="text-body-sm text-status-attention">You already have a project with this name.</span>}
        </Field>
        <Field label="Description" className="col-span-2">
          <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={2} className="field resize-y"
            placeholder={kind === 'brand' ? 'What the brand sells and how it should sound' : 'What learners will be able to do by the end'} />
        </Field>
        <Field label={kind === 'brand' ? 'Target customers' : 'Who it\'s for'}>
          <input value={audience} onChange={(e) => setAudience(e.target.value)} className="field" placeholder={kind === 'brand' ? 'Runners aged 18 to 35 in Lagos' : 'Career changers new to tech'} />
        </Field>
        <Field label="Language">
          <input value={language} onChange={(e) => setLanguage(e.target.value)} className="field" />
        </Field>
        {kind === 'course' ? (
          <Field label="Level">
            <select value={level} onChange={(e) => setLevel(e.target.value)} className="field">{LEVELS.map((x) => <option key={x}>{x}</option>)}</select>
          </Field>
        ) : (
          <>
            <Field label="Website or shop link">
              <input value={website} onChange={(e) => setWebsite(e.target.value)} className="field" placeholder="acme.com/shop" inputMode="url" />
            </Field>
            <Field label="Call to action" hint="Shown on end cards." className="col-span-2">
              <input value={cta} onChange={(e) => setCta(e.target.value)} className="field" placeholder="Shop now. Free delivery this week." />
            </Field>
          </>
        )}
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="flex flex-col gap-1">
          <span className="font-label text-label-sm text-on-surface-variant">Default video format</span>
          <Segmented label="Default video format" mono value={format} onChange={(v) => { touched.current.format = true; setFormat(v); }} options={FORMATS.map((f) => ({ value: f.value, label: f.label }))} />
          <span className="text-body-sm text-on-surface-variant">{FORMATS.find((f) => f.value === format)?.hint}. Each {t.item.toLowerCase()} can change it.</span>
        </div>
        <Field label="Voice">
          <select value={voice} onChange={(e) => setVoice(e.target.value as VoiceId | '')} className="field">
            <option value="">Workspace default ({VOICES[s.workspace.voice].name})</option>
            {(Object.keys(VOICES) as VoiceId[]).map((v) => <option key={v} value={v}>{VOICES[v].name}</option>)}
          </select>
        </Field>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <Field label="Caption delay for new videos (seconds)" hint="Captions ahead of the voice? Use a positive number, such as 0.3. Each video can change it.">
          <input value={captionDelay} onChange={(e) => setCaptionDelay(e.target.value)} inputMode="decimal" className="field font-mono" placeholder={`Workspace default (${s.workspace.captionDelay ?? 0})`} />
        </Field>
      </div>
      <div className="flex flex-col gap-2">
        <span className="font-label text-label-sm text-on-surface-variant">Default background music <span className="font-normal">· every video uses it unless it picks its own or none</span></span>
        <MusicControls course={project ?? { id: '', name, modules: [], audio: [] }} value={music} onChange={setMusic} quiet tonesOnly={!project} videoType={kind === 'course' ? 'Explainer' : 'Ad'} />
        {music && <button type="button" onClick={() => setMusic(undefined)} className="btn-ghost !min-h-[32px] self-start">No default music</button>}
      </div>

      <div className="flex flex-col gap-2">
        <Field label="Brand kit">
          <select value={kitChoice} onChange={(e) => { touched.current.kit = true; setKitChoice(e.target.value); }} className="field">
            <option value="">Workspace default{workspaceKit ? ` (${workspaceKit.name})` : ''}</option>
            {s.kits.map((k) => <option key={k.id} value={k.id}>{k.name}</option>)}
            <option value="new">New kit for this project…</option>
          </select>
        </Field>
        {kitChoice === 'new' && (
          <div className="flex flex-wrap items-center gap-4 rounded-lg bg-surface-container-low p-3">
            {(['primary', 'accent'] as const).map((c) => (
              <label key={c} className="flex items-center gap-2 text-body-sm text-on-surface">
                <input type="color" value={colors[c]} onChange={(e) => setColors((x) => ({ ...x, [c]: e.target.value }))} className="w-9 h-9 rounded border border-outline cursor-pointer" />
                {c === 'primary' ? 'Main colour' : 'Accent colour'} <span className="font-mono text-mono-sm text-on-surface-variant">{colors[c].toUpperCase()}</span>
              </label>
            ))}
            <span className="text-body-sm text-on-surface-variant">Add a logo, font and music in Brand kits.</span>
          </div>
        )}
      </div>

      {!editing && (
        <Field label={`${t.group}s, one per line`} hint={kind === 'brand' ? 'For example: Launch, Black Friday, Testimonials. You can add more later.' : 'You can add, rename and reorder them later.'}>
          <textarea value={groups} onChange={(e) => { touched.current.groups = true; setGroups(e.target.value); }} rows={3} className="field resize-y font-mono" />
        </Field>
      )}

      {kind === 'brand' && (
        <div className="flex flex-col gap-2">
          <span className="font-label text-label-sm text-on-surface-variant">Product images <span className="font-normal">· saved in projects/{project?.id ?? 'new project'}/assets/</span></span>
          <Thumbs
            items={[
              ...pending.map((p) => ({ key: p.key, url: p.url, name: p.file.name, note: `new, ${fmtBytes(p.file.size)}` })),
              ...saved.map((a: Asset) => ({ key: a.url, url: a.url, name: a.name })),
            ]}
            onRemove={(key) => {
              const p = pending.find((x) => x.key === key);
              if (p) { URL.revokeObjectURL(p.url); setPending((x) => x.filter((y) => y.key !== key)); } else setRemoved((r) => [...r, key]);
            }} />
          <ImageDrop onFiles={(files) => setPending((x) => [...x, ...files.map((file) => ({ key: `${file.name}-${file.size}-${Math.random()}`, file, url: URL.createObjectURL(file) }))])} />
          {(pending.length > 0 || saved.length > 0) && (
            <label className="flex items-center gap-2 text-body-sm text-on-surface">
              <span className="font-label text-label-sm text-on-surface-variant">Logo in videos</span>
              <select value={pending.some((p) => p.key === logo) || saved.some((a) => a.url === logo) ? logo : ''} onChange={(e) => setLogo(e.target.value)} className="field !w-auto !min-h-[32px] !py-1">
                <option value="">The brand kit's mark (letters)</option>
                {pending.map((p) => <option key={p.key} value={p.key}>{p.file.name} (new)</option>)}
                {saved.map((a) => <option key={a.url} value={a.url}>{a.name}</option>)}
              </select>
            </label>
          )}
          {removed.length > 0 && <p className="text-body-sm text-on-surface-variant">{removed.length} image{removed.length === 1 ? '' : 's'} will move to projects/{project?.id}/removed/ when you save. Nothing is deleted.</p>}
        </div>
      )}
    </Dialog>
  );
}
