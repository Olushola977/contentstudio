import { useEffect, useRef, useState } from 'react';
import { jobActive, useStore, type Lesson, type Scene } from '../store';
import { go } from '../router';
import { cx, Icon } from './ui';

const IDEAS = ['Make the text bigger and easier to read', 'Slow down the reveals so they follow the narrator', 'Add a simple icon or diagram for the main idea', 'Make it simpler: fewer words on screen'];

/** Describe a change to one scene in plain words; Claude rewrites its animation, and the live preview above shows the result. */
export function SceneChat({ l, scene, index }: { l: Lesson; scene: Scene; index: number }) {
  const s = useStore();
  const msgs = l.chat?.[scene.id] ?? [];
  const [text, setText] = useState('');
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => { end.current?.scrollIntoView({ block: 'nearest' }); }, [msgs.length, msgs[msgs.length - 1]?.status]);
  const working = msgs.some((m) => m.status === 'working');
  const queued = s.jobs.some((j) => j.type === 'animate' && jobActive(j));
  const plain = l.animate?.scenes[scene.id] === 'stub';
  const lastDone = [...msgs].reverse().find((m) => m.role === 'ai' && m.status === 'done' && !m.undone);
  const n = String(index + 1).padStart(2, '0');

  if (l.project && !l.animate) {
    return <section aria-label="Change this scene with AI" className="card p-4"><p className="text-body-sm text-on-surface-variant">Lesson {l.number} was built by hand in <span className="font-mono text-mono-sm">studio/src</span>, so the app doesn't change its scenes.</p></section>;
  }
  if (!l.animate) {
    return (
      <section aria-label="Change this scene with AI" className="card p-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-body-sm text-on-surface flex items-center gap-2"><Icon name="chat" size={18} className="text-primary" /> Animate the lesson first, then describe changes to any scene here.</p>
        <button type="button" onClick={() => go('scripts')} className="btn-secondary !min-h-[34px]"><Icon name="animation" size={16} /> Go to Animate with AI</button>
      </section>
    );
  }

  const send = () => {
    const t = text.trim();
    if (!t || working) return;
    setText('');
    void s.chatSend(l, scene.id, t);
  };

  return (
    <section aria-label="Change this scene with AI" className="card p-4 flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-title text-title-md text-on-surface flex items-center gap-2"><Icon name="chat" size={18} className="text-primary" /> Change scene {n} with AI</h2>
        <span className="font-label text-label-sm text-on-surface-variant truncate">{scene.name}{plain ? ' · plain layout so far' : ''}</span>
      </div>

      {msgs.length > 0 && (
        <div className="flex flex-col gap-2 max-h-60 overflow-y-auto pr-1" role="log" aria-live="polite">
          {msgs.map((m) => m.role === 'user' ? (
            <div key={m.id} className="self-end max-w-[85%] rounded-lg rounded-br-sm bg-primary text-on-primary px-3 py-2 text-body-sm">{m.text}</div>
          ) : (
            <div key={m.id} className={cx('self-start max-w-[92%] rounded-lg rounded-bl-sm border px-3 py-2 text-body-sm flex flex-col gap-1.5', m.status === 'failed' ? 'border-status-attention/40 bg-status-attention/10 text-on-surface' : 'border-outline bg-surface text-on-surface')}>
              {m.status === 'working' ? (
                <span className="flex items-center gap-2 text-on-surface-variant"><Icon name="progress_activity" size={16} className="animate-spin text-primary" /> {queued && !s.jobs.some((j) => j.id === m.jobId && j.status === 'running') ? 'Waiting for the current job to finish…' : 'Rewriting the animation. About a minute.'}</span>
              ) : (
                <>
                  <span>{m.undone ? <><s>{m.text}</s> <span className="text-on-surface-variant">(undone)</span></> : m.text}</span>
                  {m === lastDone && (
                    <button type="button" onClick={() => void s.chatUndo(l, scene.id, m.id)} className="self-start text-label-sm font-label text-primary hover:underline flex items-center gap-1"><Icon name="undo" size={14} /> Undo this change</button>
                  )}
                </>
              )}
            </div>
          ))}
          <div ref={end} />
        </div>
      )}

      {msgs.length === 0 && (
        <div className="flex flex-wrap gap-1.5" aria-label="Ideas">
          {IDEAS.map((i) => <button key={i} type="button" onClick={() => setText(i)} className="px-2.5 py-1 rounded-full border border-outline bg-surface text-label-sm font-label text-on-surface-variant hover:border-primary hover:text-on-surface">{i}</button>)}
        </div>
      )}

      <div className="flex items-end gap-2">
        <textarea value={text} onChange={(e) => setText(e.target.value)} rows={2} disabled={working} aria-label="Describe the change"
          onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); } }}
          className="field flex-1 resize-none" placeholder={plain ? 'Describe how this scene should look and move…' : 'Describe the change, for example: show the amounts in yellow and bring the phone in from the left'} />
        <button type="button" onClick={send} disabled={!text.trim() || working} className="btn-primary !min-h-10"><Icon name="send" size={16} /> Send</button>
      </div>
      <p className="text-body-sm text-on-surface-variant">Claude rewrites only this scene, checks the code, and the preview above updates by itself. Each request uses one request on your Claude plan, and you can undo it.</p>
    </section>
  );
}
