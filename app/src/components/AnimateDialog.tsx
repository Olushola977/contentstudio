import { useEffect, useState } from 'react';
import { draftHandled, jobActive, jobsFor, markDraftHandled, useStore, type AnimateOpts, type ClaudeStatus, type Lesson } from '../store';
import { go } from '../router';
import { Dialog } from './Common';
import { cx, Icon } from './ui';

type Result = { number: string; scenes: { id: string; status: 'ai' | 'stub' }[]; warnings: string[] };

/**
 * "Animate with AI": Claude Code writes each scene of the lesson as an animation in the style of lesson 1.1.
 * `only` pre-selects scenes (used by "Redo this animation" in the Timeline).
 */
export function AnimateDialog({ l, only, onClose }: { l: Lesson; only?: string[]; onClose: () => void }) {
  const s = useStore();
  const animated = !!l.animate;
  const handBuilt = !!l.project && !animated;
  const empty = l.scenes.filter((x) => !x.text.trim()).length;
  const [mode, setMode] = useState<AnimateOpts['mode']>(only?.length ? 'scenes' : 'all');
  const [picked, setPicked] = useState<Record<string, boolean>>(() => Object.fromEntries((only ?? []).map((id) => [id, true])));
  const [style, setStyle] = useState<AnimateOpts['style']>('match');
  const [note, setNote] = useState('');
  const [status, setStatus] = useState<ClaudeStatus | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [, bump] = useState(0);

  const check = () => { setStatus(null); fetch('/project/api/claude?refresh=1').then((r) => r.json()).then(setStatus).catch(() => setStatus({ found: false })); };
  useEffect(() => { fetch('/project/api/claude').then((r) => r.json()).then(setStatus).catch(() => setStatus({ found: false })); }, []);

  const job = jobsFor(s.jobs, l).find((j) => j.type === 'animate' && !j.scene && j.label.indexOf('Refresh previews') !== 0 && (jobActive(j) || (j.status !== 'cancelled' && !draftHandled(j.id))));
  const active = job && jobActive(job);
  const result = job?.status === 'done' ? (job.result as Result | undefined) : undefined;
  const otherRunning = s.jobs.some((j) => j.status === 'running' && j.id !== job?.id);
  const ready = status?.found && status.loggedIn;
  const count = mode === 'all' ? l.scenes.length : mode === 'scenes' ? l.scenes.filter((x) => picked[x.id]).length : 0;
  const minutes = Math.max(1, Math.round(count * 1.2 + (count ? 3 : 0.5)));

  const start = async () => {
    setBusy(true); setError('');
    try { await s.startAnimate(l, { mode, only: Object.keys(picked).filter((k) => picked[k]), note, style }); } catch (e) { setError((e as Error).message); }
    setBusy(false);
  };

  /* ---- running */
  if (active && job) {
    const step = job.step;
    return (
      <Dialog title="Animating the lesson" onClose={onClose} footer={<>
        <button type="button" className="btn-secondary" onClick={() => s.cancelJob(job.id)}>Cancel</button>
        <button type="button" className="btn-blue" onClick={onClose}>Close and keep working</button>
      </>}>
        <div className="flex items-start gap-3">
          <Icon name="progress_activity" size={24} className="animate-spin text-primary shrink-0" />
          <div className="flex flex-col gap-1.5 w-full">
            <p className="text-body-md text-on-surface font-medium">{job.status === 'queued' ? (otherRunning ? 'Waiting for the current job to finish' : 'Starting') : step}</p>
            {job.status === 'running' && (
              <div className="flex items-center gap-2"><div className="flex-1 h-2 rounded-full bg-surface-container-high overflow-hidden"><div className="h-full bg-primary transition-[width] duration-500" style={{ width: `${Math.round(job.progress * 100)}%` }} /></div><span className="font-mono text-mono-sm text-primary num">{Math.round(job.progress * 100)}%</span></div>
            )}
            <p className="text-body-sm text-on-surface-variant">
              {job.status === 'queued' && otherRunning ? 'A render or voicing job is running. Animating waits its turn, so it never slows that down.' : 'Claude writes one scene at a time, then the code is checked and a preview of every scene is rendered. You can close this window and keep working; you will get a notification when it is done.'}
            </p>
          </div>
        </div>
      </Dialog>
    );
  }

  /* ---- finished */
  if (result && job) {
    const ai = result.scenes.filter((x) => x.status === 'ai').length;
    const plain = result.scenes.length - ai;
    return (
      <Dialog title={job.label.startsWith('Update') ? 'Script and timing updated' : 'Animation ready'} onClose={onClose} footer={<>
        <button type="button" className="btn-ghost mr-auto" onClick={() => { markDraftHandled(job.id); bump((x) => x + 1); onClose(); }}>Done</button>
        <button type="button" className="btn-blue" onClick={() => { markDraftHandled(job.id); onClose(); go('timeline'); }}><Icon name="view_timeline" size={16} /> Open the scenes</button>
      </>}>
        <p className="text-body-md text-on-surface"><b>{ai}</b> of {result.scenes.length} scenes are animated{plain ? `; ${plain} use a plain layout` : ''}. Each scene's preview is in the scene list. Look at every one: if a scene isn't right, select it on the timeline and press <b>Redo this animation</b> with a note about what to change.</p>
        {result.warnings.length > 0 && (
          <div className="rounded-lg border border-status-attention/40 bg-status-attention/10 p-3 flex flex-col gap-1">
            <span className="font-label text-label-sm text-on-surface flex items-center gap-1"><Icon name="info" size={16} className="text-status-attention" /> Worth knowing</span>
            <ul className="list-disc pl-5 text-body-sm text-on-surface">{result.warnings.map((w, i) => <li key={i}>{w}</li>)}</ul>
          </div>
        )}
        <p className="text-body-sm text-on-surface-variant">Next: voice the lesson (Voice Studio) and render it. The animations follow the narrator once the voice exists.</p>
      </Dialog>
    );
  }

  /* ---- setup */
  const failed = job && job.status === 'failed' ? job : undefined;
  return (
    <Dialog wide title={animated ? 'Animation' : 'Animate with AI'} onClose={onClose} footer={<>
      <button type="button" className="btn-secondary" onClick={onClose}>Cancel</button>
      <button type="button" className="btn-blue" disabled={!ready || busy || handBuilt || empty > 0 || (mode === 'scenes' && !count)} onClick={start}>
        <Icon name="animation" size={16} /> {busy ? 'Starting…' : mode === 'sync' ? 'Update script and timing' : animated ? `Redo ${count} scene${count === 1 ? '' : 's'}` : `Animate ${count} scene${count === 1 ? '' : 's'}`}
      </button>
    </>}>
      {handBuilt ? <p className="text-body-md text-on-surface">Lesson {l.number} was built by hand in <span className="font-mono text-mono-sm">studio/src</span>, so the app doesn't change it.</p> : (
        <>
          {status === null ? <p className="text-body-sm text-on-surface-variant flex items-center gap-2"><Icon name="progress_activity" size={16} className="animate-spin" /> Checking Claude Code…</p>
            : !status.found || !status.loggedIn ? (
              <div className="rounded-lg border border-status-attention/40 bg-status-attention/10 p-3.5 flex flex-col gap-2">
                <p className="text-body-sm text-on-surface font-medium">{!status.found ? "Claude Code isn't installed on this laptop." : 'Claude Code is installed but not signed in.'}</p>
                <p className="text-body-sm text-on-surface">Install the <b>Claude Code</b> extension in VS Code (or the command-line tool) and sign in with your Claude account, then try again.</p>
                <button type="button" onClick={check} className="btn-secondary !min-h-[32px] self-start">Check again</button>
              </div>
            ) : <p className="text-body-sm text-on-surface-variant flex items-center gap-1.5"><Icon name="check_circle" size={16} className="text-status-ready" /> Claude Code {status.version} is signed in{status.method ? ` with your ${status.method} account` : ''}.</p>}
          {failed && <p role="alert" className="text-body-sm text-status-attention">The last try failed: {failed.error}</p>}
          {error && <p role="alert" className="text-body-sm text-status-attention">{error}</p>}
          {empty > 0 && <p role="alert" className="text-body-sm text-status-attention">{empty} scene{empty === 1 ? ' has' : 's have'} no narration yet. Write or draft the whole script first.</p>}
          <p className="text-body-sm text-on-surface">
            {animated
              ? <>This lesson is animated ({Object.values(l.animate!.scenes).filter((x) => x === 'ai').length} of {Object.keys(l.animate!.scenes).length} scenes by Claude). Choose what to do next.</>
              : <>Claude designs an animation for each scene of <b>{s.label(l)}</b>, in the style of lesson 1.1, with every element appearing when the narrator says it. The lesson then renders from the studio like lesson 1.1.</>}
          </p>
          <div className="flex flex-col gap-2" role="radiogroup" aria-label="What to animate">
            {([['all', animated ? `Redo all ${l.scenes.length} scenes` : `Animate all ${l.scenes.length} scenes`, 'Takes the longest.'], ['scenes', 'Only some scenes', 'Pick them below. Add a note to say what to change.'], ...(animated ? [['sync', 'Just update the script and timing', 'Keeps the animations. Use after editing the narration. Quick, nothing is sent to Claude.']] : [])] as const).map(([id, name, hint]) => (
              <button key={id} type="button" role="radio" aria-checked={mode === id} onClick={() => setMode(id as AnimateOpts['mode'])}
                className={cx('text-left rounded-lg border p-3 flex flex-col gap-0.5 transition-colors', mode === id ? 'border-primary ring-1 ring-primary bg-primary/5' : 'border-outline hover:bg-surface-container-low')}>
                <span className="font-label text-label-lg text-on-surface">{name}</span><span className="text-body-sm text-on-surface-variant">{hint}</span>
              </button>
            ))}
          </div>
          {mode === 'scenes' && (
            <div className="max-h-[22vh] overflow-y-auto rounded-lg border border-outline-variant bg-surface p-3 grid grid-cols-1 sm:grid-cols-2 gap-1.5">
              {l.scenes.map((x, i) => (
                <label key={x.id} className="flex items-center gap-2 text-body-sm text-on-surface cursor-pointer">
                  <input type="checkbox" checked={!!picked[x.id]} onChange={(e) => setPicked({ ...picked, [x.id]: e.target.checked })} className="rounded border-outline" /> {String(i + 1).padStart(2, '0')} · {x.name}
                  {l.animate?.scenes[x.id] === 'stub' && <span className="text-label-sm text-on-surface-variant">(plain)</span>}
                </label>
              ))}
            </div>
          )}
          {mode !== 'sync' && (
            <>
              <div className="grid grid-cols-2 gap-3">
                <label className="flex flex-col gap-1"><span className="font-label text-label-sm text-on-surface-variant">Style</span>
                  <select value={style} onChange={(e) => setStyle(e.target.value as AnimateOpts['style'])} className="field">
                    <option value="match">Like lesson 1.1</option><option value="simple">Simple and calm</option><option value="lively">Lively</option>
                  </select></label>
                <div className="flex flex-col gap-1"><span className="font-label text-label-sm text-on-surface-variant">Estimate</span>
                  <span className="field flex items-center text-body-sm">About {minutes} minutes · {count} request{count === 1 ? '' : 's'} on your Claude plan</span></div>
              </div>
              <label className="flex flex-col gap-1"><span className="font-label text-label-sm text-on-surface-variant">Note for Claude (optional)</span>
                <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={2} className="field resize-y" placeholder="For example: bigger icons, show the wallet app as a phone, keep the text short" /></label>
              <p className="text-body-sm text-on-surface-variant">
                Claude only writes text: it can't read your files or run anything. The app saves each scene as a file in <span className="font-mono text-mono-sm">studio/src/lesson-{l.number.replace('.', '-')}/scenes</span>, checks the code, and renders a preview of every scene. A scene that fails the checks gets a plain layout instead, so the lesson always renders. Earlier versions of a redone scene are kept in a <span className="font-mono text-mono-sm">backups</span> folder. Renders and voicing you start meanwhile go first.
              </p>
            </>
          )}
        </>
      )}
    </Dialog>
  );
}
