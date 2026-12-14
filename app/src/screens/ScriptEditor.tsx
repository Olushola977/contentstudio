import { Fragment, useState } from 'react';
import { draftHandled, jobActive, jobsFor, fmtTime, isVoiced, lessonSeconds, newScene, sceneSeconds, TEMPLATES, uid, useStore, words, type Lesson, type Scene } from '../store';
import { go } from '../router';
import { SceneImagePicker } from '../components/ProjectDialog';
import { DraftDialog } from '../components/DraftDialog';
import { AnimateDialog } from '../components/AnimateDialog';
import { cx, EmptyState, Icon } from '../components/ui';
import { LessonPicker, ScenePreview, useReadAloud, WithLesson } from '../components/Common';

export function ScriptEditor() {
  return <WithLesson screen="the script editor">{(l) => <Editor key={l.id} l={l} />}</WithLesson>;
}

const esc = (t: string) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function Editor({ l }: { l: Lesson }) {
  const s = useStore();
  const ra = useReadAloud();
  const [activeId, setActiveId] = useState(l.scenes[0]?.id ?? '');
  const [newTerm, setNewTerm] = useState({ term: '', say: '' });
  const [drafting, setDrafting] = useState(false);
  const [animating, setAnimating] = useState(false);
  const allText = l.scenes.length > 0 && l.scenes.every((x) => x.text.trim());
  const anim = jobsFor(s.jobs, l).find((j) => j.type === 'animate' && jobActive(j));
  const drafts = jobsFor(s.jobs, l).filter((j) => j.type === 'draft' && !draftHandled(j.id)).slice(0, 1);
  const [newCheck, setNewCheck] = useState('');
  const scene = l.scenes.find((x) => x.id === activeId) ?? l.scenes[0];
  const kit = s.effectiveKit(l).kit;

  const terms = Object.keys(l.pronunciations).filter((t) => t.trim());
  const termRe = terms.length ? new RegExp(`(?<![\\w])(${terms.sort((a, b) => b.length - a.length).map(esc).join('|')})(?![\\w])`, 'gi') : null;
  const checksDone = l.factChecks.filter((f) => f.done).length;
  const hasText = l.scenes.some((x) => x.text.trim());
  const ready = hasText && checksDone === l.factChecks.length;

  const setScene = (id: string, p: Partial<Scene>) => s.updateLesson(l.id, (x) => ({ scenes: x.scenes.map((sc) => (sc.id === id ? { ...sc, ...p } : sc)) }));
  const addScene = () => {
    const sc = newScene(l.scenes.length + 1);
    s.updateLesson(l.id, (x) => ({ scenes: [...x.scenes, sc] }));
    setActiveId(sc.id);
  };
  const move = (i: number, d: -1 | 1) => s.updateLesson(l.id, (x) => {
    const a = [...x.scenes];
    [a[i], a[i + d]] = [a[i + d], a[i]];
    return { scenes: a };
  });
  const remove = (id: string) => s.updateLesson(l.id, (x) => ({ scenes: x.scenes.filter((sc) => sc.id !== id) }));

  const highlight = (text: string) => !termRe ? text : text.split(termRe).map((part, i) => {
    const key = terms.find((t) => t.toLowerCase() === part.toLowerCase());
    return key ? (
      <span key={i} className="underline decoration-primary decoration-wavy underline-offset-4 text-primary font-medium" title={`Said as "${l.pronunciations[key]}"`}>{part}</span>
    ) : <Fragment key={i}>{part}</Fragment>;
  });

  const addTerm = () => {
    const term = newTerm.term.trim(), say = newTerm.say.trim();
    if (!term || !say) return;
    s.updateLesson(l.id, (x) => ({ pronunciations: { ...x.pronunciations, [term]: say } }));
    setNewTerm({ term: '', say: '' });
  };
  const addCheck = () => {
    if (!newCheck.trim()) return;
    s.updateLesson(l.id, (x) => ({ factChecks: [...x.factChecks, { id: uid(), text: newCheck.trim(), done: false }] }));
    setNewCheck('');
  };

  return (
    <div className="p-6 flex flex-col gap-5">
      {l.aiDraft && !l.aiDraft.reviewed && (
        <div className="rounded-lg border border-status-attention/40 bg-status-attention/10 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <p className="text-body-sm text-on-surface flex items-start gap-2"><Icon name="auto_awesome" size={18} className="text-status-attention shrink-0 mt-0.5" /> <span><b>AI draft, not reviewed yet.</b> Claude wrote this from your lesson notes. Read every scene, tick off the fact-check list on the right, then mark it reviewed.</span></p>
          <button type="button" onClick={() => { s.updateLesson(l.id, { aiDraft: { ...l.aiDraft!, reviewed: true } }); s.toast(`${s.label(l)} marked as reviewed.`, 'ready'); }} className="btn-secondary !min-h-[34px]"><Icon name="task_alt" size={16} /> Mark as reviewed</button>
        </div>
      )}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <LessonPicker lesson={l} />
          <p className="font-mono text-mono-sm text-on-surface-variant num">{l.scenes.length} scene{l.scenes.length === 1 ? '' : 's'} · {l.scenes.reduce((a, x) => a + words(x.text), 0)} words · {isVoiced(l) ? `${fmtTime(lessonSeconds(l))} voiced` : `~${fmtTime(lessonSeconds(l))} at 150 words a minute`}</p>
          {l.project && (
            <p className="text-body-sm text-on-surface-variant flex flex-wrap items-center gap-1.5 mt-1">
              <Icon name="folder_open" size={16} className="text-primary" />
              From <span className="font-mono text-mono-sm">studio/src/{l.project.dir}/narration.json</span>{l.project.script && <> and <span className="font-mono text-mono-sm">{l.project.script}</span></>}. Edits here stay in the app; the video uses the project's files.
              <button type="button" className="text-primary hover:underline" onClick={() => { s.reimportLesson(l.id); s.toast(`Reloaded Lesson ${l.number} from the project.`, 'ready'); }}>Reload from project</button>
            </p>
          )}
        </div>
        <div className="flex items-center gap-3">
          <button type="button" disabled={!!l.project} title={l.project ? 'This lesson already has animated scenes, so its script is fixed by them. Use Animate to update it.' : undefined} onClick={() => setDrafting(true)} className="btn !min-h-10 !px-4 bg-surface-container border border-outline text-on-surface hover:bg-surface-container-high">
            <Icon name={drafts.some(jobActive) ? 'progress_activity' : 'auto_awesome'} size={18} className={drafts.some(jobActive) ? 'animate-spin text-primary' : 'text-primary'} /> {drafts.some(jobActive) ? 'Drafting…' : drafts.some((j) => j.status === 'done') ? 'Review AI draft' : 'Draft with AI'}
          </button>
          <button type="button" disabled={(!allText && !l.animate) || (!!l.project && !l.animate)} onClick={() => setAnimating(true)} className="btn !min-h-10 !px-4 bg-surface-container border border-outline text-on-surface hover:bg-surface-container-high"
            title={!allText && !l.animate ? 'Finish the script first: every scene needs narration.' : l.project && !l.animate ? 'Lesson built by hand in studio/src.' : undefined}>
            <Icon name={anim ? 'progress_activity' : 'animation'} size={18} className={anim ? 'animate-spin text-primary' : 'text-primary'} /> {anim ? 'Animating…' : l.animate ? 'Animation' : 'Animate with AI'}
          </button>
          {ready ? (
            <button type="button" onClick={() => go('voice')} className="btn-primary !min-h-10 !px-5 !text-label-lg"><Icon name="graphic_eq" size={18} /> Send to Voice</button>
          ) : (
            <button type="button" disabled title={hasText ? 'Tick every fact-check item first' : 'Write some narration first'} className="btn !min-h-10 !px-5 !text-label-lg bg-surface-container-high text-on-surface-variant !opacity-100 cursor-not-allowed">
              <Icon name="lock" size={18} /> Send to Voice
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-7 flex flex-col gap-4" aria-label="Script by scene">
          {l.scenes.length === 0 && <EmptyState icon="segment" title="No scenes" body="Each scene is one screen of the video with its own narration." />}
          {l.scenes.map((sc, i) => {
            const active = sc.id === scene?.id;
            const key = `scene-${sc.id}`;
            return (
              <article key={sc.id} onClick={() => setActiveId(sc.id)} className={cx('card p-5 flex flex-col gap-3 transition-colors', active ? '!border-2 !border-primary' : 'cursor-pointer hover:!border-outline')}>
                <div className="flex items-center justify-between gap-2">
                  <span className={cx('font-mono text-mono-sm text-primary num', active && 'font-semibold')}>
                    SCENE {String(i + 1).padStart(2, '0')} · ~{fmtTime(sceneSeconds(sc))} · {sc.name}
                  </span>
                  <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                    <button type="button" disabled={!sc.text.trim()} onClick={() => ra.play(key, sc.text, l.pronunciations)} className="icon-btn !w-8 !h-8" aria-label={ra.playing === key ? 'Stop reading' : 'Read aloud'} title="Read aloud (system voice)">
                      <Icon name={ra.playing === key ? 'stop' : 'volume_up'} size={18} />
                    </button>
                    <button type="button" disabled={i === 0} onClick={() => move(i, -1)} className="icon-btn !w-8 !h-8" aria-label="Move scene up"><Icon name="arrow_upward" size={18} /></button>
                    <button type="button" disabled={i === l.scenes.length - 1} onClick={() => move(i, 1)} className="icon-btn !w-8 !h-8" aria-label="Move scene down"><Icon name="arrow_downward" size={18} /></button>
                    <button type="button" disabled={l.scenes.length === 1} onClick={() => remove(sc.id)} className="icon-btn !w-8 !h-8 hover:!text-status-attention" aria-label="Delete scene"><Icon name="delete" size={18} /></button>
                  </div>
                </div>

                {active ? (
                  <div className="flex flex-col gap-3">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <label className="flex flex-col gap-1">
                        <span className="font-label text-label-sm text-on-surface-variant">Scene name</span>
                        <input value={sc.name} onChange={(e) => setScene(sc.id, { name: e.target.value })} className="field" />
                      </label>
                      <label className="flex flex-col gap-1">
                        <span className="font-label text-label-sm text-on-surface-variant">Template</span>
                        <select value={sc.template} onChange={(e) => setScene(sc.id, { template: e.target.value })} className="field">
                          {TEMPLATES.map((t) => <option key={t}>{t}</option>)}
                        </select>
                      </label>
                      <label className="flex flex-col gap-1">
                        <span className="font-label text-label-sm text-on-surface-variant">On-screen title</span>
                        <input value={sc.title} onChange={(e) => setScene(sc.id, { title: e.target.value })} className="field" />
                      </label>
                      <label className="flex flex-col gap-1">
                        <span className="font-label text-label-sm text-on-surface-variant">Subtitle</span>
                        <input value={sc.sub} onChange={(e) => setScene(sc.id, { sub: e.target.value })} className="field" />
                      </label>
                    </div>
                    <SceneImagePicker lessonCourseId={l.courseId} value={sc.image} onChange={(image) => setScene(sc.id, { image })} />
                    <label className="flex flex-col gap-1">
                      <span className="font-label text-label-sm text-on-surface-variant flex justify-between"><span>Narration</span><span className="font-mono num">{words(sc.text)} words</span></span>
                      <textarea value={sc.text} rows={5} onChange={(e) => setScene(sc.id, { text: e.target.value })} className="field !text-body-md leading-relaxed resize-y" placeholder="What the narrator says during this scene." />
                    </label>
                  </div>
                ) : (
                  <p className={cx('text-body-md leading-relaxed', sc.text.trim() ? 'text-on-surface' : 'text-on-surface-variant italic')}>{sc.text.trim() ? highlight(sc.text) : 'No narration yet. Click to write it.'}</p>
                )}
              </article>
            );
          })}
          <button type="button" onClick={addScene} className="rounded-lg border border-dashed border-outline p-3 text-body-md text-on-surface-variant hover:text-primary hover:border-primary flex items-center justify-center gap-1.5">
            <Icon name="add" size={18} /> Add scene
          </button>
        </section>

        <aside className="lg:col-span-5 flex flex-col gap-5 lg:sticky lg:top-20">
          <div className="card p-4 flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <h2 className="font-title text-title-md text-on-surface">Live scene preview</h2>
              <span className="font-mono text-mono-sm text-on-surface-variant">{kit ? kit.name : 'No brand kit'}</span>
            </div>
            <ScenePreview key={scene?.id} scene={scene} kit={kit} className="animate-surface-enter" />
            <button type="button" onClick={() => go('timeline')} className="btn-secondary self-start"><Icon name="view_timeline" size={16} /> Open in Scenes</button>
          </div>

          <div className="card p-5 flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <h2 className="font-title text-title-md text-on-surface flex items-center gap-2"><Icon name="record_voice_over" size={18} className="text-primary" /> Pronunciations</h2>
              <span className="font-mono text-mono-sm text-on-surface-variant num">{terms.length}</span>
            </div>
            <p className="text-body-sm text-on-surface-variant">Tell the voice how to say acronyms and names. Used by read-aloud and by the voice engine.</p>
            {terms.map((t) => (
              <div key={t} className="flex items-center gap-2 rounded-md bg-surface-container-low px-2.5 py-1.5">
                <span className="font-mono text-mono-md text-on-surface min-w-[56px]">{t}</span>
                <Icon name="arrow_forward" size={16} className="text-on-surface-variant" />
                <input value={l.pronunciations[t]} onChange={(e) => s.updateLesson(l.id, (x) => ({ pronunciations: { ...x.pronunciations, [t]: e.target.value } }))}
                  aria-label={`How to say ${t}`} className="field !min-h-[30px] !py-0.5 font-mono flex-1" />
                <button type="button" onClick={() => ra.play(`term-${t}`, l.pronunciations[t])} className="icon-btn !w-8 !h-8" aria-label={`Hear ${t}`}><Icon name={ra.playing === `term-${t}` ? 'stop' : 'volume_up'} size={18} /></button>
                <button type="button" onClick={() => s.updateLesson(l.id, (x) => { const p = { ...x.pronunciations }; delete p[t]; return { pronunciations: p }; })} className="icon-btn !w-8 !h-8" aria-label={`Remove ${t}`}><Icon name="close" size={18} /></button>
              </div>
            ))}
            <div className="flex items-center gap-2">
              <input value={newTerm.term} onChange={(e) => setNewTerm({ ...newTerm, term: e.target.value })} placeholder="POS" aria-label="Term" className="field !min-h-[34px] !py-1 font-mono !w-24" />
              <Icon name="arrow_forward" size={16} className="text-on-surface-variant" />
              <input value={newTerm.say} onChange={(e) => setNewTerm({ ...newTerm, say: e.target.value })} onKeyDown={(e) => e.key === 'Enter' && addTerm()} placeholder="P O S" aria-label="Say it as" className="field !min-h-[34px] !py-1 font-mono flex-1" />
              <button type="button" onClick={addTerm} disabled={!newTerm.term.trim() || !newTerm.say.trim()} className="btn-secondary !min-h-[34px]">Add</button>
            </div>
          </div>

          <div className={cx('card p-5 flex flex-col gap-3', l.factChecks.length > 0 && '!border', l.factChecks.length > 0 && (checksDone === l.factChecks.length ? '!border-status-ready' : '!border-status-working'))}>
            <div className="flex items-center justify-between">
              <h2 className="font-title text-title-md text-on-surface flex items-center gap-2"><Icon name="fact_check" size={18} className="text-primary" /> Fact-check</h2>
              <span className="font-mono text-mono-sm text-primary font-semibold num">{checksDone} / {l.factChecks.length}</span>
            </div>
            <p className="text-body-sm text-on-surface-variant">List claims to verify before voicing. Send to Voice unlocks when every item is ticked.</p>
            {l.factChecks.map((f) => (
              <div key={f.id} className={cx('flex items-start gap-3 p-2.5 rounded-md border', f.done ? 'bg-surface border-outline-variant' : 'bg-status-attention/10 border-status-attention/40')}>
                <input type="checkbox" checked={f.done} aria-label={f.text}
                  onChange={(e) => s.updateLesson(l.id, (x) => ({ factChecks: x.factChecks.map((y) => (y.id === f.id ? { ...y, done: e.target.checked } : y)) }))}
                  className="form-checkbox mt-0.5 rounded border-outline text-primary focus:ring-primary bg-surface" />
                <span className={cx('text-body-sm flex-1', f.done ? 'text-on-surface-variant line-through decoration-on-surface-variant/40' : 'text-on-surface')}>{f.text}</span>
                <button type="button" onClick={() => s.updateLesson(l.id, (x) => ({ factChecks: x.factChecks.filter((y) => y.id !== f.id) }))} className="icon-btn !w-7 !h-7 -my-1" aria-label="Remove item"><Icon name="close" size={16} /></button>
              </div>
            ))}
            <div className="flex items-center gap-2">
              <input value={newCheck} onChange={(e) => setNewCheck(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && addCheck()} placeholder="e.g. Check the outage date" aria-label="New fact-check item" className="field !min-h-[34px] !py-1 flex-1" />
              <button type="button" onClick={addCheck} disabled={!newCheck.trim()} className="btn-secondary !min-h-[34px]">Add</button>
            </div>
          </div>
        </aside>
      </div>
      {drafting && <DraftDialog l={l} onClose={() => setDrafting(false)} />}
      {animating && <AnimateDialog l={l} onClose={() => setAnimating(false)} />}
    </div>
  );
}
