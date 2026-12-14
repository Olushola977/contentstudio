import { useEffect, useState } from 'react';
import { byNumber, draftHandled, jobActive, jobsFor, latestBatch, markDraftHandled, useStore, words, type ClaudeStatus, type Course, type Draft, type DraftForm, type Job, type Lesson } from '../store';
import { Dialog } from './Common';
import { AIBadge, cx, Icon } from './ui';

const TONES = ['Friendly', 'Professional', 'Energetic', 'Calm', 'Playful', 'Serious'];

/** Drafts a script with Claude Code (signed in with the user's Claude subscription), then shows it for review before anything changes. */
export function DraftDialog({ l, onClose }: { l: Lesson; onClose: () => void }) {
  const s = useStore();
  const course = s.courseOf(l);
  const hasScript = l.scenes.some((x) => x.text.trim());
  const brand = course?.kind === 'brand';
  const [form, setForm] = useState<DraftForm>({ brief: l.title && !/^(lesson|video) /i.test(l.title) ? l.title : '', minutes: brand ? 0.5 : 3, tone: brand ? 'Energetic' : 'Friendly', mode: hasScript ? 'improve' : 'new' });
  const [status, setStatus] = useState<ClaudeStatus | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [, bump] = useState(0);

  const check = (refresh: boolean) => { setStatus(null); fetch(`/project/api/claude${refresh ? '?refresh=1' : ''}`).then((r) => r.json()).then(setStatus).catch(() => setStatus({ found: false, problem: "The app server isn't answering. Start the app with npm run dev." })); };
  useEffect(() => check(false), []); // eslint-disable-line react-hooks/exhaustive-deps

  const mine = jobsFor(s.jobs, l).filter((j) => j.type === 'draft' && !draftHandled(j.id));
  const job: Job | undefined = mine[0];
  const draft = job?.status === 'done' ? (job.result as Draft | undefined) : undefined;
  const otherRunning = s.jobs.some((j) => j.status === 'running' && j.id !== job?.id);
  const ready = status?.found && status.loggedIn;
  const active = job && jobActive(job);

  const start = async () => {
    setBusy(true); setError('');
    try { await s.startDraft(l, form); } catch (e) { setError((e as Error).message); }
    setBusy(false);
  };
  const done = (j: Job) => { markDraftHandled(j.id); bump((x) => x + 1); };
  const apply = (how: 'replace' | 'append') => {
    if (!draft || !job) return;
    s.applyDraft(l, draft, how, job.id, true);
    done(job);
    s.toast(`Added ${draft.scenes.length} scene${draft.scenes.length === 1 ? '' : 's'} to ${s.label(l)}${draft.factChecks.length ? ` and ${draft.factChecks.length} claim${draft.factChecks.length === 1 ? '' : 's'} to the fact-check list` : ''}. Read it through before voicing.`, 'ready');
    onClose();
  };

  /* ---- review */
  if (draft && job) {
    const total = draft.scenes.reduce((a, x) => a + words(x.text), 0);
    return (
      <Dialog wide title="Review the draft" onClose={onClose} footer={<>
        <button type="button" className="btn-ghost mr-auto" onClick={() => { done(job); }}>Discard</button>
        {hasScript && <button type="button" className="btn-secondary" onClick={() => apply('append')}>Add after my scenes</button>}
        <button type="button" className="btn-blue" onClick={() => apply('replace')}>{hasScript ? `Replace my ${l.scenes.filter((x) => x.text.trim()).length} scenes` : 'Use this script'}</button>
      </>}>
        <div className="flex items-center gap-2"><AIBadge label="Drafted by Claude" /><span className="text-body-sm text-on-surface-variant">{draft.scenes.length} scenes · {total} words · about {Math.max(1, Math.round(total / 150 * 10) / 10)} min of narration. Nothing has changed yet.</span></div>
        <div className="flex flex-col gap-2.5 max-h-[46vh] overflow-y-auto pr-1">
          {draft.scenes.map((x, i) => (
            <div key={i} className="rounded-lg border border-outline bg-surface p-3 flex flex-col gap-1">
              <div className="flex items-center justify-between gap-2">
                <span className="font-title text-title-md text-on-surface">{String(i + 1).padStart(2, '0')} · {x.name}</span>
                <span className="font-mono text-mono-sm text-on-surface-variant">{x.template}</span>
              </div>
              {(x.title || x.sub) && <p className="text-body-sm text-primary">{x.title}{x.sub ? ` — ${x.sub}` : ''}</p>}
              <p className="text-body-sm text-on-surface">{x.text}</p>
            </div>
          ))}
        </div>
        {draft.factChecks.length > 0 && (
          <div className="rounded-lg border border-status-attention/40 bg-status-attention/10 p-3 flex flex-col gap-1">
            <span className="font-label text-label-sm text-on-surface flex items-center gap-1"><Icon name="fact_check" size={16} className="text-status-attention" /> Check these before voicing ({draft.factChecks.length}). They go on the fact-check list.</span>
            <ul className="list-disc pl-5 text-body-sm text-on-surface">{draft.factChecks.map((f, i) => <li key={i}>{f}</li>)}</ul>
          </div>
        )}
        <p className="text-body-sm text-on-surface-variant">AI can state things that aren't true. Read every line, and check names, numbers and claims yourself.</p>
      </Dialog>
    );
  }

  /* ---- waiting or writing */
  if (active && job) {
    return (
      <Dialog title="Drafting the script" onClose={onClose} footer={<>
        <button type="button" className="btn-secondary" onClick={() => s.cancelJob(job.id)}>Cancel the draft</button>
        <button type="button" className="btn-blue" onClick={onClose}>Close and keep working</button>
      </>}>
        <div className="flex items-start gap-3">
          <Icon name="progress_activity" size={24} className="animate-spin text-primary shrink-0" />
          <div className="flex flex-col gap-1">
            <p className="text-body-md text-on-surface font-medium">{job.status === 'queued' ? (otherRunning ? 'Waiting for the current job to finish' : 'Starting') : 'Claude is writing your script'}</p>
            <p className="text-body-sm text-on-surface-variant">
              {job.status === 'queued' && otherRunning
                ? 'A render or voicing job is running. Drafts wait their turn, so they never slow it down. It will start by itself.'
                : 'This usually takes under a minute. You can close this window; the draft will be here when it is ready, and you will get a notification.'}
            </p>
          </div>
        </div>
      </Dialog>
    );
  }

  /* ---- the brief */
  const failed = job && (job.status === 'failed' || job.status === 'cancelled') ? job : undefined;
  return (
    <Dialog wide title="Draft with AI" onClose={onClose} footer={<>
      <button type="button" className="btn-secondary" onClick={onClose}>Cancel</button>
      <button type="button" className="btn-blue" disabled={!ready || busy || (!form.brief.trim() && !l.title.trim())} onClick={start}><Icon name="auto_awesome" size={16} /> {busy ? 'Sending…' : hasScript && form.mode === 'improve' ? 'Improve my script' : 'Draft the script'}</button>
    </>}>
      {status === null ? <p className="text-body-sm text-on-surface-variant flex items-center gap-2"><Icon name="progress_activity" size={16} className="animate-spin" /> Checking Claude Code…</p>
        : !status.found ? (
          <div className="rounded-lg border border-status-attention/40 bg-status-attention/10 p-3.5 flex flex-col gap-2">
            <p className="text-body-sm text-on-surface font-medium">Claude Code isn't installed on this laptop.</p>
            <p className="text-body-sm text-on-surface">The app uses it to write with your Claude subscription. Install the <b>Claude Code</b> extension in VS Code (or the command-line tool), open it once and sign in with your Claude account, then come back.</p>
            <button type="button" onClick={() => check(true)} className="btn-secondary !min-h-[32px] self-start">Check again</button>
          </div>
        ) : !status.loggedIn ? (
          <div className="rounded-lg border border-status-attention/40 bg-status-attention/10 p-3.5 flex flex-col gap-2">
            <p className="text-body-sm text-on-surface font-medium">Claude Code is installed but not signed in.</p>
            <p className="text-body-sm text-on-surface">Open Claude Code (in VS Code, or type <span className="font-mono text-mono-sm">claude</span> in a terminal) and sign in with your Claude account.</p>
            <button type="button" onClick={() => check(true)} className="btn-secondary !min-h-[32px] self-start">Check again</button>
          </div>
        ) : (
          <p className="text-body-sm text-on-surface-variant flex items-center gap-1.5"><Icon name="check_circle" size={16} className="text-status-ready" /> Claude Code {status.version} is signed in{status.method ? ` with your ${status.method} account` : ''}. A draft uses your plan's allowance and sends what you write here to Anthropic.</p>
        )}
      {failed && <p role="alert" className="text-body-sm text-status-attention">{failed.status === 'cancelled' ? 'The last draft was cancelled.' : `The last draft failed: ${failed.error}`}</p>}
      {error && <p role="alert" className="text-body-sm text-status-attention">{error}</p>}
      <label className="flex flex-col gap-1">
        <span className="font-label text-label-sm text-on-surface-variant">What should the {brand ? 'video' : 'lesson'} cover?</span>
        <textarea autoFocus value={form.brief} onChange={(e) => setForm({ ...form, brief: e.target.value })} rows={4} className="field resize-y"
          placeholder={brand ? 'The product, the offer, what makes it special, and what you want viewers to do' : 'The topic, the main points to teach, and anything to include or leave out'} />
      </label>
      <div className="grid grid-cols-3 gap-3">
        <label className="flex flex-col gap-1">
          <span className="font-label text-label-sm text-on-surface-variant">Length</span>
          <select value={form.minutes} onChange={(e) => setForm({ ...form, minutes: Number(e.target.value) })} className="field">
            {(brand ? [0.25, 0.5, 1, 2] : [1, 2, 3, 5, 8, 10, 15]).map((m) => <option key={m} value={m}>{m < 1 ? `${m * 60} seconds` : `${m} minute${m === 1 ? '' : 's'}`}</option>)}
          </select>
        </label>
        <label className="flex flex-col gap-1">
          <span className="font-label text-label-sm text-on-surface-variant">Tone</span>
          <select value={form.tone} onChange={(e) => setForm({ ...form, tone: e.target.value })} className="field">{TONES.map((t) => <option key={t}>{t}</option>)}</select>
        </label>
        <label className="flex flex-col gap-1">
          <span className="font-label text-label-sm text-on-surface-variant">Start from</span>
          <select value={form.mode} onChange={(e) => setForm({ ...form, mode: e.target.value as DraftForm['mode'] })} className="field">
            <option value="new">A blank page</option>
            {hasScript && <option value="improve">My current script</option>}
          </select>
        </label>
      </div>
      <p className={cx('text-body-sm text-on-surface-variant')}>
        Claude also sees the {brand ? 'brand' : 'course'}'s details (audience, language{brand ? ', offer link and call to action' : ', level'}) from Projects → Edit details. It can't read your files. You review the draft before anything in your script changes.
      </p>
    </Dialog>
  );
}


/** Drafts every empty lesson of a project, one after another, each written from its own lesson notes. */
export function BatchDraftDialog({ course, onClose }: { course: Course; onClose: () => void }) {
  const s = useStore();
  const brand = course.kind === 'brand';
  const drafting = new Set(s.jobs.filter((j) => j.type === 'draft' && jobActive(j)).map((j) => j.ref));
  const empty = s.lessons.filter((l) => l.courseId === course.id && !l.project && !l.scenes.some((x) => x.text.trim()) && !drafting.has(l.id)).sort(byNumber);
  const [picked, setPicked] = useState<Record<string, boolean>>(() => Object.fromEntries(empty.map((l) => [l.id, true])));
  const [minutes, setMinutes] = useState(brand ? 0.5 : 6);
  const [tone, setTone] = useState(brand ? 'Energetic' : 'Friendly');
  const [status, setStatus] = useState<ClaudeStatus | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => { fetch('/project/api/claude').then((r) => r.json()).then(setStatus).catch(() => setStatus({ found: false })); }, []);
  const chosen = empty.filter((l) => picked[l.id]);
  const mins = Math.max(1, Math.round((chosen.length * (0.5 + minutes * 0.12)) / 1));
  const ready = status?.found && status.loggedIn;
  const start = async () => {
    setBusy(true);
    const n = await s.startDraftBatch(chosen, { minutes, tone });
    setBusy(false);
    if (n) { s.toast(`Drafting ${n} script${n === 1 ? '' : 's'}, one after another. You can keep working; renders still go first.`, 'info'); onClose(); }
  };
  const modules = course.modules.map((m) => ({ m, items: empty.filter((l) => l.moduleId === m.id) })).filter((x) => x.items.length);
  return (
    <Dialog wide title={`Draft all empty ${brand ? 'videos' : 'lessons'}`} onClose={onClose} footer={<>
      <button type="button" className="btn-secondary" onClick={onClose}>Cancel</button>
      <button type="button" className="btn-blue" disabled={!ready || busy || !chosen.length} onClick={start}><Icon name="auto_awesome" size={16} /> {busy ? 'Queuing…' : `Draft ${chosen.length} script${chosen.length === 1 ? '' : 's'}`}</button>
    </>}>
      {empty.length === 0 ? <p className="text-body-md text-on-surface">Every {brand ? 'video' : 'lesson'} in {course.name} already has a script, or is being drafted.</p> : (
        <>
          <p className="text-body-sm text-on-surface">
            {empty.length} {brand ? 'video' : 'lesson'}{empty.length === 1 ? ' has' : 's have'} no script yet. Claude writes each one from its notes{brand ? '' : ' in the same style as your finished lesson'}, one after another, and puts it into the {brand ? 'video' : 'lesson'}. Lessons that already have text are never touched.
          </p>
          <div className="grid grid-cols-2 gap-3">
            <label className="flex flex-col gap-1"><span className="font-label text-label-sm text-on-surface-variant">Length of each</span>
              <select value={minutes} onChange={(e) => setMinutes(Number(e.target.value))} className="field">{(brand ? [0.25, 0.5, 1, 2] : [3, 4, 5, 6, 7, 8, 10]).map((m) => <option key={m} value={m}>{m < 1 ? `${m * 60} seconds` : `${m} minutes`}</option>)}</select></label>
            <label className="flex flex-col gap-1"><span className="font-label text-label-sm text-on-surface-variant">Tone</span>
              <select value={tone} onChange={(e) => setTone(e.target.value)} className="field">{TONES.map((t) => <option key={t}>{t}</option>)}</select></label>
          </div>
          <div className="flex items-center justify-between"><span className="font-label text-label-sm text-on-surface-variant">Which {brand ? 'videos' : 'lessons'}</span>
            <span className="flex gap-3"><button type="button" className="text-label-sm font-label text-primary hover:underline" onClick={() => setPicked(Object.fromEntries(empty.map((l) => [l.id, true])))}>All</button><button type="button" className="text-label-sm font-label text-primary hover:underline" onClick={() => setPicked({})}>None</button></span></div>
          <div className="max-h-[32vh] overflow-y-auto rounded-lg border border-outline-variant bg-surface p-3 flex flex-col gap-2">
            {modules.map(({ m, items }) => (
              <div key={m.id} className="flex flex-col gap-1">
                <span className="font-label text-label-sm text-on-surface-variant">{m.name}</span>
                {items.map((l) => (
                  <label key={l.id} className="flex items-center gap-2 text-body-sm text-on-surface cursor-pointer">
                    <input type="checkbox" checked={!!picked[l.id]} onChange={(e) => setPicked({ ...picked, [l.id]: e.target.checked })} className="rounded border-outline" /> {s.label(l)}
                  </label>
                ))}
              </div>
            ))}
          </div>
          <p className="text-body-sm text-on-surface-variant">
            About {mins} minutes in all for {chosen.length} {brand ? 'video' : 'lesson'}{chosen.length === 1 ? '' : 's'}, using {chosen.length} request{chosen.length === 1 ? '' : 's'} on your Claude plan. They run one at a time, and a render, voicing or compression you start meanwhile goes ahead of them. Each draft is marked <b>AI draft, not reviewed</b> and its claims go on the fact-check list, which still has to be ticked before voicing.
          </p>
          {status && !ready && <p role="alert" className="text-body-sm text-status-attention">{!status.found ? 'Claude Code is not installed.' : 'Claude Code is not signed in.'} Open Draft with AI on any lesson for setup help.</p>}
        </>
      )}
    </Dialog>
  );
}

/** The newest batch of drafts: how far it is, with a way to stop it. */
export function BatchBanner() {
  const s = useStore();
  const batch = latestBatch(s.jobs);
  const active = batch.filter(jobActive);
  if (!batch.length || !active.length) return null;
  const done = batch.filter((j) => j.status === 'done').length;
  return (
    <div className="rounded-lg border border-primary/40 bg-primary/5 px-4 py-3 flex flex-wrap items-center justify-between gap-3" role="status">
      <p className="text-body-sm text-on-surface flex items-center gap-2"><Icon name="progress_activity" size={18} className="animate-spin text-primary" /> Drafting scripts: <b>{done} of {batch.length}</b> done{active.some((j) => j.status === 'running') ? '' : ', waiting for the current job'}. Finished drafts appear in their lessons by themselves.</p>
      <button type="button" className="btn-secondary !min-h-[32px]" onClick={() => active.forEach((j) => s.cancelJob(j.id))}>Stop the rest</button>
    </div>
  );
}
