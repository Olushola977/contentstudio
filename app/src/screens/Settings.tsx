import { useState } from 'react';
import { MOTION, PRESET_LABEL, QUALITY, useStore, VOICES, type CaptionPreset, type Theme, type VoiceId } from '../store';
import { cx, Icon } from '../components/ui';
import { Dialog } from '../components/Common';

export function Settings() {
  const s = useStore();
  const [confirmClear, setConfirmClear] = useState(false);
  const w = s.workspace;

  const rows: { key: string; hint: string; control: React.ReactNode }[] = [
    {
      key: 'Voice', hint: 'Lessons use this unless they choose their own.',
      control: <select value={w.voice} onChange={(e) => s.setWorkspace({ voice: e.target.value as VoiceId })} className="field !w-64" aria-label="Default voice">
        {(Object.keys(VOICES) as VoiceId[]).map((id) => <option key={id} value={id}>{VOICES[id].name}</option>)}
      </select>,
    },
    {
      key: 'Brand kit', hint: 'Courses and lessons can pick a different kit.',
      control: <select value={w.kitId ?? ''} onChange={(e) => s.setWorkspace({ kitId: e.target.value || undefined })} className="field !w-64" aria-label="Default brand kit">
        <option value="">None</option>
        {s.kits.map((k) => <option key={k.id} value={k.id}>{k.name}</option>)}
      </select>,
    },
    {
      key: 'Caption style', hint: 'Each lesson can override it on the Captions page.',
      control: <select value={w.captionPreset} onChange={(e) => s.setWorkspace({ captionPreset: e.target.value as CaptionPreset })} className="field !w-64" aria-label="Default caption style">
        {(Object.keys(PRESET_LABEL) as CaptionPreset[]).map((p) => <option key={p} value={p}>{PRESET_LABEL[p]}</option>)}
      </select>,
    },
    {
      key: 'Caption delay', hint: 'Seconds. Captions ahead of the voice? Use a positive number. Projects and videos can override it.',
      control: <input type="number" step={0.05} min={-5} max={5} value={w.captionDelay ?? 0} onChange={(e) => s.setWorkspace({ captionDelay: Number(e.target.value) || 0 })} className="field !w-64 font-mono" aria-label="Default caption delay in seconds" />,
    },
    ...(['Explainer', 'Ad', 'Social', 'Product'] as const).map((type) => ({
      key: `Default tone: ${type}`, hint: type === 'Explainer' ? 'Background music for ' + type.toLowerCase() + ' videos with no music of their own. A project or video can choose differently.' : `For ${type.toLowerCase()} videos.`,
      control: (
        <select value={w.defaultTones?.[type] ?? ''} aria-label={`Default tone for ${type} videos`} className="field !w-64"
          onChange={(e) => s.setWorkspace({ defaultTones: { ...w.defaultTones, [type]: e.target.value || undefined } })}>
          <option value="">None (narration only)</option>
          {s.tones.filter((t) => t.type === type).map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
          {s.tones.some((t) => t.type !== type) && <optgroup label="Other types">{s.tones.filter((t) => t.type !== type).map((t) => <option key={t.id} value={t.id}>{t.name} ({t.type})</option>)}</optgroup>}
        </select>
      ),
    })),
    {
      key: 'Render quality', hint: 'Each lesson can override it on the Render page.',
      control: <select value={w.quality} onChange={(e) => s.setWorkspace({ quality: e.target.value })} className="field !w-64" aria-label="Default render quality">{QUALITY.map((q) => <option key={q}>{q}</option>)}</select>,
    },
    {
      key: 'Motion style', hint: 'Each scene can override it in the Timeline inspector.',
      control: <select value={w.motion} onChange={(e) => s.setWorkspace({ motion: e.target.value })} className="field !w-64" aria-label="Default motion style">{MOTION.map((m) => <option key={m}>{m}</option>)}</select>,
    },
  ];

  return (
    <div className="p-6 flex flex-col gap-6 max-w-5xl">
      <div>
        <h1 className="font-headline text-headline-lg text-on-surface">Settings</h1>
        <p className="text-body-md text-on-surface-variant">Content Studio runs on this laptop. It reads your lessons, voiced clips and renders from the project folder, and keeps your edits in this browser.</p>
      </div>

      <section className="card p-5 flex flex-col gap-4">
        <h2 className="font-title text-title-md text-on-surface">Appearance</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3" role="radiogroup" aria-label="Theme">
          {([
            ['light', 'Light', 'Default. White base, periwinkle surfaces.', 'light_mode'],
            ['dark', 'Dark', 'Deep navy glass with brand-blue glow.', 'dark_mode'],
            ['system', 'Match system', 'Follows the Windows setting.', 'contrast'],
          ] as [Theme, string, string, string][]).map(([id, name, body, icon]) => {
            const on = s.theme === id;
            return (
              <button key={id} type="button" role="radio" aria-checked={on} onClick={() => s.setTheme(id)}
                className={cx('rounded-lg border p-4 text-left flex flex-col gap-3 transition-colors', on ? 'border-primary ring-1 ring-primary bg-surface' : 'border-outline bg-surface hover:border-primary')}>
                <div className={cx('h-20 rounded-md border border-outline overflow-hidden flex', id === 'dark' ? 'bg-[#070A2E]' : id === 'light' ? 'bg-white' : 'bg-gradient-to-r from-white from-50% to-[#070A2E] to-50%')}>
                  <div className={cx('w-5 h-full', id === 'dark' ? 'bg-white/10' : 'bg-[#E8E9FB]')} />
                  <div className="flex-1 p-2 flex flex-col gap-1.5">
                    <div className={cx('h-2 w-16 rounded-full', id === 'dark' ? 'bg-white/40' : 'bg-[#070A2E]/60')} />
                    <div className="h-6 w-full rounded bg-[#0E13AF]/80" />
                    <div className="h-2 w-8 rounded-full bg-[#FFC20E]" />
                  </div>
                </div>
                <span className="flex items-center gap-2 font-label text-label-lg text-on-surface"><Icon name={icon} size={18} className="text-primary" /> {name} {on && <Icon name="check_circle" size={16} className="text-primary ml-auto" fill />}</span>
                <span className="text-body-sm text-on-surface-variant">{body}</span>
              </button>
            );
          })}
        </div>
      </section>

      <section className="card p-5 flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-title text-title-md text-on-surface">Workspace defaults</h2>
          <ol className="flex items-center gap-1 font-label text-label-sm text-on-surface-variant" aria-label="Inheritance order">
            {['Workspace', 'Course', 'Lesson', 'Scene'].map((x, i) => <li key={x} className="flex items-center gap-1">{i > 0 && <Icon name="chevron_right" size={14} />}{x}</li>)}
          </ol>
        </div>
        <p className="text-body-sm text-on-surface-variant">Everything starts from these values. A course, lesson or scene can override them, and overrides show a reset link where you set them.</p>
        <div className="flex flex-col divide-y divide-outline-variant rounded-lg bg-surface border border-outline-variant">
          {rows.map((r) => (
            <div key={r.key} className="flex flex-wrap items-center gap-4 px-4 py-3">
              <span className="w-36 text-body-sm font-medium text-on-surface">{r.key}</span>
              {r.control}
              <span className="ml-auto text-body-sm text-on-surface-variant">{r.hint}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="card p-5 flex flex-col gap-3">
        <h2 className="font-title text-title-md text-on-surface">Keyboard shortcuts</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-2">
          {[
            ['Command palette', 'Ctrl+K'], ['Play / pause', 'Space or K'], ['Rewind / faster rewind', 'J'], ['Play / faster forward', 'L'],
            ['Step one frame', '← →'], ['Step one second', 'Shift+← →'], ['Toggle snapping', 'S'], ['Close dialogs and menus', 'Esc'],
          ].map(([a, k]) => (
            <div key={a} className="flex items-center justify-between py-1.5 border-b border-outline-variant text-body-sm">
              <span className="text-on-surface">{a}</span><kbd className="kbd">{k}</kbd>
            </div>
          ))}
        </div>
      </section>

      <section className="card p-5 flex flex-wrap items-center justify-between gap-4 !border-status-attention/40">
        <div>
          <h2 className="font-title text-title-md text-on-surface">App data</h2>
          <p className="text-body-sm text-on-surface-variant">{s.courses.length} course{s.courses.length === 1 ? '' : 's'}, {s.lessons.length} lesson{s.lessons.length === 1 ? '' : 's'} and {s.kits.length} brand kit{s.kits.length === 1 ? '' : 's'} in the app. Project: {s.projectState === 'ready' ? `${s.project?.lessons.length ?? 0} studio lesson(s), ${s.project?.renders.length ?? 0} render(s) found` : s.projectState === 'loading' ? 'reading…' : 'not readable (start the app with npm run dev)'}.</p>
        </div>
        <button type="button" onClick={() => setConfirmClear(true)} className="btn border border-status-attention text-status-attention hover:bg-status-attention/10"><Icon name="restart_alt" size={18} /> Reset app data</button>
      </section>

      {confirmClear && (
        <Dialog title="Reset app data?" onClose={() => setConfirmClear(false)} footer={<>
          <button type="button" className="btn-secondary" onClick={() => setConfirmClear(false)}>Cancel</button>
          <button type="button" className="btn bg-status-attention text-white hover:opacity-90" onClick={() => { s.clearAll(); setConfirmClear(false); s.toast('App data reset. Your course and studio lessons were reloaded from the project.', 'info'); }}>Reset</button>
        </>}>
          <p className="text-body-md text-on-surface">This removes your edits and anything you added in the app (courses, lessons, kits, caption edits). The QA Track outline and the lessons in studio/src load again from the project. Files in the project folder are never touched.</p>
        </Dialog>
      )}
    </div>
  );
}
