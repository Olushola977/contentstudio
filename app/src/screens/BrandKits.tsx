import { useEffect, useState } from 'react';
import { useStore, type Kit } from '../store';
import { go } from '../router';
import { cx, EmptyState, Icon, Menu, MenuItem } from '../components/ui';
import { Dialog, PromptDialog, ScenePreview } from '../components/Common';

export function BrandKits() {
  const s = useStore();
  const [activeId, setActiveId] = useState(s.kits[0]?.id ?? '');
  const [prompt, setPrompt] = useState<'new' | 'rename' | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const kit = s.kits.find((k) => k.id === activeId) ?? s.kits[0];

  const create = (name: string) => {
    const k = s.addKit(name);
    setActiveId(k.id);
    s.toast(`Created ${name}${s.kits.length === 0 ? '. It is now the workspace default.' : '.'}`, 'ready');
  };

  return (
    <div className="p-6 flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="font-headline text-headline-lg text-on-surface">Brand kits</h1>
          <div className="flex flex-wrap gap-2" role="tablist" aria-label="Brand kits">
            {s.kits.map((k) => (
              <button key={k.id} role="tab" aria-selected={k.id === kit?.id} type="button" onClick={() => setActiveId(k.id)}
                className={cx('chip !px-3 transition-colors', k.id === kit?.id ? 'bg-primary/10 border-primary/40 text-primary' : 'bg-surface border-outline text-on-surface-variant hover:text-on-surface')}>
                <span className="w-3 h-3 rounded-full border border-outline" style={{ background: k.colors[1].value }} aria-hidden="true" />
                {k.name}{k.id === s.workspace.kitId ? ' (Default)' : ''}
              </button>
            ))}
          </div>
        </div>
        <div className="flex items-center gap-3">
          {kit && <button type="button" onClick={() => go('timeline')} className="btn !min-h-10 !px-4 bg-surface-container border border-outline text-on-surface hover:bg-surface-container-high">Preview in Scenes <Icon name="arrow_forward" size={16} /></button>}
          <button type="button" onClick={() => setPrompt('new')} className="btn-primary !min-h-10 !px-5 !text-label-lg"><Icon name="add" size={18} /> New brand kit</button>
        </div>
      </div>

      {!kit ? (
        <EmptyState icon="palette" title="No brand kits yet" body="A brand kit holds your colours, logo mark, watermark and music bed. Videos use the kit from their lesson, course or workspace."
          action={<button type="button" className="btn-primary" onClick={() => setPrompt('new')}><Icon name="add" size={16} /> Create a brand kit</button>} />
      ) : (
        <KitEditor kit={kit} onRename={() => setPrompt('rename')} onDelete={() => setConfirmDelete(true)} />
      )}

      {prompt === 'new' && <PromptDialog title="New brand kit" label="Kit name" confirm="Create kit" onSubmit={create} onClose={() => setPrompt(null)} />}
      {prompt === 'rename' && kit && <PromptDialog title="Rename brand kit" label="Kit name" initial={kit.name} confirm="Save" onSubmit={(v) => s.updateKit(kit.id, { name: v })} onClose={() => setPrompt(null)} />}
      {confirmDelete && kit && (
        <Dialog title="Delete brand kit?" onClose={() => setConfirmDelete(false)} footer={<>
          <button type="button" className="btn-secondary" onClick={() => setConfirmDelete(false)}>Cancel</button>
          <button type="button" className="btn bg-status-attention text-white hover:opacity-90" onClick={() => { s.deleteKit(kit.id); s.toast(`Deleted ${kit.name}.`, 'info'); setConfirmDelete(false); }}>Delete</button>
        </>}>
          <p className="text-body-md text-on-surface">Courses and lessons using {kit.name} fall back to the workspace kit. It can't be undone.</p>
        </Dialog>
      )}
    </div>
  );
}

function KitEditor({ kit, onRename, onDelete }: { kit: Kit; onRename: () => void; onDelete: () => void }) {
  const s = useStore();
  const [lowerThird, setLowerThird] = useState(s.lesson?.title ?? 'Lower-third title');
  const [musicUrl, setMusicUrl] = useState<string | null>(null);
  useEffect(() => () => { if (musicUrl) URL.revokeObjectURL(musicUrl); }, [musicUrl]);
  useEffect(() => setMusicUrl(null), [kit.id]);

  const update = (p: Partial<Kit>) => s.updateKit(kit.id, p);
  const setColor = (i: number, value: string) => update({ colors: kit.colors.map((c, j) => (j === i ? { ...c, value } : c)) });
  const [, primary, accent] = kit.colors.map((c) => c.value);

  const usedBy: { id: string; label: string; kind: string; clear: () => void; to: string; open?: () => void }[] = [
    ...(s.workspace.kitId === kit.id ? [{ id: 'ws', label: 'Workspace default', kind: 'Default', clear: () => s.setWorkspace({ kitId: undefined }), to: 'settings' }] : []),
    ...s.courses.filter((c) => c.kitId === kit.id).map((c) => ({ id: c.id, label: c.name, kind: 'Course', clear: () => s.updateCourse(c.id, { kitId: undefined }), to: 'courses' })),
    ...s.lessons.filter((l) => l.kitId === kit.id).map((l) => ({ id: l.id, label: s.label(l), kind: s.courseOf(l)?.kind === 'brand' ? 'Video' : 'Lesson', clear: () => s.updateLesson(l.id, { kitId: undefined }), to: 'timeline', open: () => s.openLesson(l.id) })),
  ];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <section className="lg:col-span-6 card p-6 flex flex-col gap-5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-title text-title-lg text-on-surface">{kit.name}</h2>
          <Menu trigger={({ toggle }) => <button type="button" onClick={toggle} className="icon-btn" aria-label={`Actions for ${kit.name}`}><Icon name="more_horiz" size={20} /></button>}>
            {(close) => (
              <>
                {s.workspace.kitId !== kit.id && <MenuItem icon="star" onClick={() => { close(); s.setWorkspace({ kitId: kit.id }); s.toast(`${kit.name} is now the workspace default.`, 'ready'); }}>Make workspace default</MenuItem>}
                <MenuItem icon="edit" onClick={() => { close(); onRename(); }}>Rename</MenuItem>
                <MenuItem icon="delete" danger onClick={() => { close(); onDelete(); }}>Delete kit</MenuItem>
              </>
            )}
          </Menu>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="rounded-lg bg-surface border border-outline-variant p-4 flex flex-col gap-3">
            <span className="font-label text-label-sm text-on-surface-variant">Logo mark &amp; watermark</span>
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-md border border-outline flex items-center justify-center font-headline text-title-lg shrink-0" style={{ background: primary, color: accent }}>{kit.mark || '?'}</div>
              <label className="flex flex-col gap-1 flex-1">
                <span className="font-label text-label-sm text-on-surface-variant">Mark (2 letters)</span>
                <input value={kit.mark} maxLength={2} onChange={(e) => update({ mark: e.target.value.toUpperCase() })} className="field !min-h-[32px] !py-1 font-headline" />
              </label>
            </div>
            <div className="flex items-center gap-2">
              <select value={kit.watermark.position} onChange={(e) => update({ watermark: { ...kit.watermark, position: e.target.value as Kit['watermark']['position'] } })} className="field !min-h-[32px] !py-1" aria-label="Watermark position">
                {['Top-right', 'Top-left', 'Bottom-right'].map((p) => <option key={p}>{p}</option>)}
              </select>
              <input type="range" min={5} max={60} value={kit.watermark.opacity} onChange={(e) => update({ watermark: { ...kit.watermark, opacity: Number(e.target.value) } })} aria-label="Watermark opacity" className="w-20 accent-[rgb(var(--primary))]" />
              <span className="font-mono text-mono-sm text-on-surface-variant num w-9">{kit.watermark.opacity}%</span>
            </div>
          </div>

          <div className="rounded-lg bg-surface border border-outline-variant p-4 flex flex-col gap-2">
            <span className="font-label text-label-sm text-on-surface-variant">Palette · click a swatch to change it</span>
            <div className="flex items-center gap-2.5 pt-1 flex-wrap">
              {kit.colors.map((c, i) => (
                <label key={c.label} className="relative group cursor-pointer flex flex-col items-center gap-1" title={`${c.label} ${c.value}`}>
                  <span className="block w-9 h-9 rounded-full border border-outline ring-offset-2 ring-offset-surface group-hover:ring-2 group-hover:ring-primary transition-shadow" style={{ background: c.value }} />
                  <span className="font-label text-[10px] text-on-surface-variant">{c.label}</span>
                  <input type="color" value={c.value} onChange={(e) => setColor(i, e.target.value.toUpperCase())} className="absolute inset-0 opacity-0 cursor-pointer" aria-label={`${c.label} colour`} />
                </label>
              ))}
            </div>
            <p className="font-mono text-mono-sm text-on-surface-variant">{kit.colors.map((c) => c.value).join(' · ')}</p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="rounded-lg bg-surface border border-outline-variant p-4 flex flex-col gap-1">
            <span className="font-label text-label-sm text-on-surface-variant">Fonts</span>
            <p className="font-headline text-title-md text-on-surface">{kit.heading}</p>
            <p className="font-mono text-mono-sm text-on-surface-variant">Source Code Pro · timecodes</p>
          </div>
          <div className="rounded-lg bg-surface border border-outline-variant p-4 flex flex-col gap-2">
            <span className="font-label text-label-sm text-on-surface-variant">Music bed</span>
            {kit.music ? (
              <div className="flex items-center justify-between gap-2">
                <span className="text-body-sm font-medium text-on-surface truncate">{kit.music}</span>
                <button type="button" onClick={() => { update({ music: '' }); setMusicUrl(null); }} className="icon-btn !w-7 !h-7" aria-label="Remove music bed"><Icon name="close" size={16} /></button>
              </div>
            ) : <p className="text-body-sm text-on-surface-variant">None. Narration plays on its own.</p>}
            <label className="btn-secondary !min-h-[32px] self-start cursor-pointer">
              <Icon name="library_music" size={16} /> {kit.music ? 'Replace' : 'Choose audio file'}
              <input type="file" accept="audio/*" className="sr-only" onChange={(e) => {
                const f = e.target.files?.[0];
                if (!f) return;
                update({ music: f.name });
                setMusicUrl(URL.createObjectURL(f));
                e.target.value = '';
              }} />
            </label>
            {musicUrl && <audio controls src={musicUrl} className="w-full h-9" />}
            {kit.music && <p className="text-label-sm font-label text-on-surface-variant">This is only a note about the kit. The song that plays in a video is set per project (Projects → Edit details) or per video (Scenes → Music), where you also set its volume.</p>}
          </div>
        </div>

        <label className="flex flex-col gap-1">
          <span className="font-label text-label-sm text-on-surface-variant">Lower-third preview text</span>
          <input value={lowerThird} onChange={(e) => setLowerThird(e.target.value)} className="field" />
        </label>

        <div className="flex flex-col gap-3 pt-2 border-t border-outline-variant">
          <div className="flex items-center justify-between">
            <h3 className="font-title text-title-md text-on-surface">Where this kit is used</h3>
            <Menu trigger={({ toggle }) => <button type="button" onClick={toggle} disabled={!s.courses.length} className="font-label text-label-sm text-primary hover:underline disabled:opacity-50 disabled:no-underline">Assign to course or lesson</button>}>
              {(close) => (
                <>
                  {s.courses.map((c) => (
                    <MenuItem key={c.id} icon="folder" onClick={() => { close(); s.updateCourse(c.id, { kitId: kit.id }); s.toast(`${kit.name} assigned to ${c.name}.`, 'ready'); }}>{c.name} <span className="text-on-surface-variant">· Course</span></MenuItem>
                  ))}
                  {s.lessons.map((l) => (
                    <MenuItem key={l.id} icon="movie" onClick={() => { close(); s.updateLesson(l.id, { kitId: kit.id }); s.toast(`${kit.name} assigned to ${s.label(l)}.`, 'ready'); }}>{s.label(l)}</MenuItem>
                  ))}
                </>
              )}
            </Menu>
          </div>
          <div className="flex flex-col gap-2">
            {usedBy.length === 0 && <p className="text-body-sm text-on-surface-variant rounded-md border border-dashed border-outline px-3.5 py-3">Not used yet. Assign it to a course or lesson, or make it the workspace default.</p>}
            {usedBy.map((u) => (
              <div key={u.id} className="rounded-md bg-surface border border-outline-variant px-3.5 py-2 flex items-center justify-between gap-2">
                <button type="button" onClick={() => { u.open?.(); go(u.to); }} className="text-body-sm text-on-surface hover:text-primary text-left truncate">{u.label}</button>
                <span className="flex items-center gap-1.5 shrink-0">
                  <span className="px-2.5 py-0.5 rounded-full bg-surface-container text-on-surface-variant font-label text-label-sm">{u.kind}</span>
                  <button type="button" onClick={u.clear} className="icon-btn !w-7 !h-7" aria-label={`Unassign from ${u.label}`}><Icon name="link_off" size={16} /></button>
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="lg:col-span-6 card p-6 flex flex-col gap-4 lg:sticky lg:top-20">
        <div className="flex items-center justify-between">
          <h2 className="font-title text-title-lg text-on-surface">Live preview across formats</h2>
          <span className="font-label text-label-sm text-on-surface-variant">Lower-third &amp; watermark</span>
        </div>
        <div className="grid grid-cols-2 gap-4 items-start">
          {([['16:9 YouTube', 'col-span-2'], ['9:16 Reels', '!aspect-[9/14]'], ['1:1 LinkedIn', '!aspect-square']] as const).map(([tag, cls]) => (
            <div key={tag} className={cls.startsWith('col') ? cls : undefined}>
              <ScenePreview scene={{ id: tag, name: tag, template: tag, title: lowerThird, sub: kit.name, text: '', triggers: [] }} kit={kit} className={cls.startsWith('!') ? cls : undefined} />
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
