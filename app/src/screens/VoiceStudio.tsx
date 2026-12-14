import { useEffect, useRef, useState } from 'react';
import { fmtDuration, fmtTime, isVoiced, jobActive, jobsFor, lessonSeconds, lessonWords, sceneSeconds, sceneStale, sceneVoiced, useStore, voicedCount, VOICES, type Lesson, type VoiceId } from '../store';
import { audioInputs, englishVoices, loadVoices, Mic, readRate, readVoiceName, REF_RATE, setReadRate, setReadVoiceName, type Take } from '../audio';
import { go } from '../router';
import { AIBadge, cx, Icon, InheritChip, StatusChip, Switch } from '../components/ui';
import { LessonPicker, useClipPlayer, useReadAloud, WithLesson } from '../components/Common';
import { ReVoiceDialog } from '../components/ReVoiceDialog';

export function VoiceStudio() {
  return <WithLesson screen="Voice Studio">{(l) => <VoiceScreen l={l} />}</WithLesson>;
}

function VoiceScreen({ l }: { l: Lesson }) {
  const s = useStore();
  const ra = useReadAloud();
  const clip = useClipPlayer();
  const [reVoice, setReVoice] = useState<{ ids?: string[] } | null>(null);
  const eff = s.effectiveVoice(l);
  const narration = lessonSeconds(l);
  const hasText = lessonWords(l) > 0;
  const voiced = voicedCount(l);
  // Only scenes without audio still need voicing.
  const todo = l.scenes.filter((x) => !sceneVoiced(x) && x.text.trim()).reduce((a, x) => a + sceneSeconds(x), 0);
  const job = jobsFor(s.jobs, l).find((j) => j.type === 'voice' && jobActive(j));
  const studio = !!l.project;
  const clipFolder = studio ? `studio/public/voiceover/${l.number}/` : `projects/${l.courseId}/videos/${l.exportDir ?? '…'}/voiceover/`;
  const est = (id: VoiceId) => fmtDuration(todo * VOICES[id].speed);

  return (
    <div className="p-6 flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <LessonPicker lesson={l} />
          <p className="text-body-md text-on-surface-variant">Choose the narrator, check pronunciation by ear, and record a clean reference for your cloned voice.</p>
        </div>
        {job ? (
          <button type="button" onClick={() => s.cancelJob(job.id)} className="btn-secondary" title="Stop voicing">
            <Icon name="progress_activity" size={18} className="animate-spin text-primary" /> {job.status === 'queued' ? 'Queued' : `${job.step} · ${Math.round(job.progress * 100)}%`} · Cancel
          </button>
        ) : (
          <button type="button" disabled={!hasText} onClick={() => (isVoiced(l) ? setReVoice({}) : s.startVoice(l))} className="btn-primary"
            title={hasText ? (isVoiced(l) ? 'Replace the voice of every scene with another voice. The current audio is saved first.' : 'Voices the scenes that have no audio yet.') : 'Write the script first'}>
            <Icon name="graphic_eq" size={18} /> {isVoiced(l) ? 'Re-voice all scenes…' : voiced ? 'Voice the remaining scenes' : 'Voice all scenes'}
          </button>
        )}
      </div>

      <div className="card px-5 py-3.5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Icon name="speed" size={20} className="text-primary" />
          {isVoiced(l) ? (
            <p className="text-body-sm text-on-surface">
              All {l.scenes.length} scenes are voiced: <span className="font-medium num">{fmtTime(narration)}</span> of video time, from <span className="font-mono text-mono-sm">{clipFolder}</span>.
              Re-voicing it with <span className="font-semibold text-primary">{VOICES[eff.id].name}</span> would take about <span className="font-medium num">{fmtDuration(narration * VOICES[eff.id].speed)}</span>.
            </p>
          ) : hasText ? (
            <p className="text-body-sm text-on-surface">
              {voiced > 0 && <>{voiced} of {l.scenes.length} scenes are voiced. </>}
              About <span className="font-medium num">{fmtTime(narration)}</span> of narration ({lessonWords(l)} words).
              Generating it with <span className="font-semibold text-primary">{VOICES[eff.id].name}</span> takes about <span className="font-medium num">{est(eff.id)}</span> on this laptop
              {eff.id === 'clone' ? <>, or about <span className="num">{est('michael')}</span> with a stock voice.</> : '.'}
            </p>
          ) : (
            <p className="text-body-sm text-on-surface">This lesson has no narration yet. <button type="button" className="text-primary hover:underline" onClick={() => go('scripts')}>Write the script</button> to see voicing estimates.</p>
          )}
        </div>
        <span className="font-label text-label-sm text-on-surface-variant">Estimates use speeds measured on this laptop · offline</span>
      </div>

      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <h1 className="font-headline text-headline-md text-on-surface">Lesson voice</h1>
            <InheritChip from={eff.from === 'Course' ? 'Project' : 'Workspace'} overridden={eff.from === 'Lesson'} onReset={() => s.updateLesson(l.id, { voice: undefined })} />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {(Object.keys(VOICES) as VoiceId[]).map((id) => {
              const v = VOICES[id];
              const selected = eff.id === id;
              const isClone = id === 'clone';
              return (
                <article key={id} className={cx('card p-4 flex flex-col justify-between gap-3', selected && '!border-2 !border-primary', isClone && 'sm:col-span-2')}>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <h2 className="font-title text-title-md text-on-surface">{v.name}</h2>
                        {isClone && <AIBadge />}
                      </div>
                      <p className="text-body-sm text-on-surface-variant">{v.blurb}</p>
                      <p className="font-mono text-mono-sm text-on-surface-variant mt-1">{v.engine}</p>
                    </div>
                    <span className="px-2.5 py-0.5 rounded-full bg-surface border border-outline text-on-surface-variant font-label text-label-sm num whitespace-nowrap">
                      {v.speed < 1 ? `${1 / v.speed}× faster than real time` : `${v.speed}× real time`}
                    </span>
                  </div>
                  {isClone && (
                    <p className="flex items-center gap-1.5 text-body-sm text-on-surface-variant">
                      <Icon name="info" size={16} className="text-primary" /> Uses <span className="font-mono text-mono-sm">voice-samples/realvoice-ref.wav</span>. Record one below. Use only your own voice.
                    </p>
                  )}
                  <div className="flex items-center justify-end">
                    {selected ? (
                      <span className="font-label text-label-sm text-primary font-medium flex items-center gap-1"><Icon name="check_circle" size={16} /> Voices this lesson · {eff.from === 'Lesson' ? 'override' : `from ${eff.from === 'Course' ? 'project' : 'Workspace'}`}</span>
                    ) : (
                      <button type="button" onClick={() => { s.updateLesson(l.id, { voice: id }); s.toast(`${v.name} will voice ${s.label(l)}.`, 'info'); }} className="btn-secondary !min-h-[32px]">Use for this lesson</button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
          <PreviewPanel l={l} ra={ra} />
        </div>

        <Recorder l={l} />
      </section>

      <section className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-headline text-headline-md text-on-surface">Scene narration</h2>
          <span className="font-label text-label-sm text-on-surface-variant">{voiced ? `${voiced} of ${l.scenes.length} scenes voiced · play the real clips, or read the script aloud with a system voice` : 'Read aloud uses a system voice to check pacing and pronunciation. Clips appear here once a scene is voiced.'}</span>
        </div>
        {l.scenes.map((sc, i) => {
          const key = `scene-${sc.id}`;
          const reading = ra.playing === key;
          const hasClip = sceneVoiced(sc) && !!sc.clips?.length;
          const stale = sceneStale(sc);
          const audioLen = sc.clips?.reduce((a, c) => a + c.seconds, 0) ?? 0;
          const playingClip = clip.playing === key;
          return (
            <article key={sc.id} className={cx('card p-4 flex flex-wrap items-center justify-between gap-4', (reading || playingClip) && '!border-primary')}>
              <div className="flex items-center gap-4 min-w-0 flex-1">
                {hasClip ? (
                  <button type="button" onClick={() => { ra.stop(); clip.play(key, sc.clips!.map((c) => c.url)); }} className="w-10 h-10 rounded-full bg-primary text-on-primary flex items-center justify-center shrink-0 hover:opacity-90"
                    aria-label={playingClip ? `Stop scene ${i + 1}` : `Play scene ${i + 1} narration`}>
                    <Icon name={playingClip ? 'stop' : 'play_arrow'} size={22} />
                  </button>
                ) : (
                  <button type="button" disabled={!sc.text.trim()} onClick={() => { clip.stop(); ra.play(key, sc.text, l.pronunciations); }} className="icon-btn border border-outline !w-10 !h-10 shrink-0"
                    aria-label={reading ? `Stop reading scene ${i + 1}` : `Read scene ${i + 1} aloud`}>
                    <Icon name={reading ? 'stop' : 'volume_up'} size={20} />
                  </button>
                )}
                <div className="min-w-0 flex-1">
                  <h3 className="font-title text-title-md text-on-surface truncate">Scene {String(i + 1).padStart(2, '0')} · {sc.name}</h3>
                  {playingClip ? (
                    <div className="flex items-center gap-2 mt-1">
                      <div className="flex-1 max-w-md h-1.5 rounded-full bg-surface-container-high overflow-hidden"><div className="h-full bg-primary" style={{ width: `${Math.min(100, (clip.time / Math.max(0.1, audioLen)) * 100)}%` }} /></div>
                      <span className="font-mono text-mono-sm text-primary num">{fmtTime(clip.time)} / {fmtTime(audioLen)}</span>
                    </div>
                  ) : (
                    <p className="text-body-sm text-on-surface-variant truncate max-w-[60ch]">
                      {hasClip ? <span className="font-mono text-mono-sm num">{fmtTime(audioLen)} · {sc.clips!.map((c) => `${c.key}.wav`).join(', ')}</span>
                        : sc.text.trim() ? <>~{fmtTime(sceneSeconds(sc))} · {reading && ra.chunk ? `reading sentence ${ra.chunk.i + 1} of ${ra.chunk.total}` : sc.text}</> : 'No narration yet'}
                    </p>
                  )}
                </div>
              </div>
              {hasClip ? (
                <span className="flex items-center gap-2">
                  {sc.text.trim() && <button type="button" onClick={() => { clip.stop(); ra.play(key, sc.text, l.pronunciations); }} className="icon-btn !w-8 !h-8" title="Read the script aloud (system voice)" aria-label={`Read scene ${i + 1} script aloud`}><Icon name={reading ? 'stop' : 'record_voice_over'} size={18} /></button>}
                  <button type="button" onClick={() => setReVoice({ ids: [sc.id] })} className="btn-ghost !min-h-[32px] !px-2" title="Replace this scene's voice"><Icon name="restart_alt" size={16} /> Re-voice</button>
                  <StatusChip status="Voiced" />
                </span>
              ) : (
                <span className="flex items-center gap-2">
                  {stale && <span className="font-label text-label-sm text-status-attention" title="The script changed after this scene was voiced">Script changed</span>}
                  {sc.text.trim() && !job && <button type="button" onClick={() => s.startVoice(l, [sc.id])} className="btn-secondary !min-h-[32px]"><Icon name="graphic_eq" size={16} /> Voice</button>}
                  <StatusChip status="Not voiced" />
                </span>
              )}
            </article>
          );
        })}
      </section>
      {reVoice && <ReVoiceDialog l={l} sceneIds={reVoice.ids} onClose={() => setReVoice(null)} />}
    </div>
  );
}

/* ------------------------------------------------------------------ system voice preview */

function PreviewPanel({ l, ra }: { l: Lesson; ra: ReturnType<typeof useReadAloud> }) {
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [name, setName] = useState(readVoiceName());
  const [rate, setRate] = useState(readRate());
  const supported = 'speechSynthesis' in window;
  useEffect(() => { loadVoices().then(() => setVoices(englishVoices())); }, []);
  const terms = Object.keys(l.pronunciations).length;
  const firstText = l.scenes.find((x) => x.text.trim())?.text ?? '';
  const current = voices.find((v) => v.name === name) ?? voices.find((v) => v.localService) ?? voices[0];

  return (
    <div className="card p-4 flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-title text-title-md text-on-surface flex items-center gap-2"><Icon name="record_voice_over" size={18} className="text-primary" /> Read-aloud preview</h2>
        <span className="font-label text-label-sm text-on-surface-variant">{terms ? `Applies ${terms} pronunciation${terms === 1 ? '' : 's'}` : 'No pronunciations set'}</span>
      </div>
      {!supported ? (
        <p className="text-body-sm text-on-surface-variant">This browser has no speech synthesis. Previews need Chrome, Edge or Safari.</p>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-[1fr_200px] gap-3">
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm text-on-surface-variant">System voice</span>
              <select className="field" value={current?.name ?? ''} onChange={(e) => { setName(e.target.value); setReadVoiceName(e.target.value); }}>
                {voices.length === 0 && <option value="">Default voice</option>}
                {voices.map((v) => <option key={v.name} value={v.name}>{v.name} · {v.lang}{v.localService ? '' : ' · online'}</option>)}
              </select>
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm text-on-surface-variant">Speed <span className="font-mono num">{rate.toFixed(2)}×</span></span>
              <input type="range" min={0.7} max={1.3} step={0.05} value={rate} onChange={(e) => { const r = Number(e.target.value); setRate(r); setReadRate(r); }} className="accent-[rgb(var(--primary))] mt-2.5" />
            </label>
          </div>
          {current && !current.localService && (
            <p className="text-body-sm text-on-surface flex items-center gap-1.5"><Icon name="cloud" size={16} className="text-status-attention" /> This voice is online: the text is sent to the browser maker's server. Pick an offline voice to keep scripts on this laptop.</p>
          )}
          <div className="flex items-center gap-3">
            <button type="button" disabled={!firstText} onClick={() => ra.play('preview', firstText, l.pronunciations)} className="btn-secondary">
              <Icon name={ra.playing === 'preview' ? 'stop' : 'play_arrow'} size={16} /> {ra.playing === 'preview' ? 'Stop' : 'Read the first scene'}
            </button>
            <span className="text-body-sm text-on-surface-variant">{firstText ? 'A preview of pacing and wording, not the lesson voice.' : 'Write some narration to preview it.'}</span>
          </div>
        </>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ recorder */

const PASSAGE = [
  'When the sunlight strikes raindrops in the air, they act as a prism and form a rainbow.',
  'The rainbow is a division of white light into many beautiful colors.',
  'These take the shape of a long round arch, with its path high above, and its two ends apparently beyond the horizon.',
  'There is, according to legend, a boiling pot of gold at one end.',
];
const MAX_SECONDS = 60;

type RecState = 'idle' | 'opening' | 'checking' | 'ready' | 'recording' | 'processing' | 'blocked';

function Recorder({ l }: { l: Lesson }) {
  const s = useStore();
  const [state, setState] = useState<RecState>('idle');
  const [meter, setMeter] = useState({ rms: -90, peak: -90, hold: -90 });
  const [noise, setNoise] = useState<number | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const [take, setTake] = useState<Take | null>(null);
  const [devices, setDevices] = useState<MediaDeviceInfo[]>([]);
  const [deviceId, setDeviceId] = useState('');
  const [cleanup, setCleanup] = useState(false);
  const mic = useRef<Mic | null>(null);
  const raf = useRef(0);
  const holdAt = useRef(0);
  const stopping = useRef(false);

  // The lesson's own sentences make the best reference, because they match the words the clone will say.
  const own = l.scenes.flatMap((x) => x.text.match(/[^.!?]+[.!?]+/g) ?? []).map((x) => x.trim()).filter((x) => x.split(' ').length >= 6).slice(0, 8);
  const lines = own.length >= 3 ? own : PASSAGE;
  const line = Math.min(lines.length - 1, Math.floor(elapsed / 6));

  const close = () => { cancelAnimationFrame(raf.current); mic.current?.close(); mic.current = null; };
  useEffect(() => close, []);
  useEffect(() => () => { if (take) URL.revokeObjectURL(take.url); }, [take]);

  const stop = async () => {
    const m = mic.current;
    if (!m || stopping.current) return;
    stopping.current = true;
    setState('processing');
    const t = await m.stop();
    stopping.current = false;
    setTake(t);
    setState('ready');
  };

  const tick = () => {
    const m = mic.current;
    if (!m) return;
    const { rms, peak } = m.level();
    const now = performance.now();
    setMeter((p) => {
      const hold = peak >= p.hold || now - holdAt.current > 1200 ? (holdAt.current = now, peak) : p.hold;
      return { rms, peak, hold };
    });
    const secs = m.recording ? m.recordedSeconds : 0;
    if (m.recording) setElapsed(Math.floor(secs));
    if (secs >= MAX_SECONDS) stop();
    raf.current = requestAnimationFrame(tick);
  };

  const open = async (id = deviceId, clean = cleanup) => {
    close();
    setState('opening');
    setNoise(null);
    try {
      mic.current = await Mic.open({ deviceId: id || undefined, cleanup: clean });
      setDevices(await audioInputs());
      setState('checking');
      raf.current = requestAnimationFrame(tick);
      setNoise(await mic.current.measureNoise(1500));
      setState('ready');
    } catch {
      close();
      setState('blocked');
    }
  };

  const record = () => {
    if (!mic.current) return;
    setTake(null);
    setElapsed(0);
    mic.current.start();
    setState('recording');
  };

  const pct = (dbv: number) => Math.max(0, Math.min(100, ((dbv + 60) / 60) * 100));
  const live = state === 'checking' || state === 'ready' || state === 'recording';
  const noiseTone = noise === null ? '' : noise <= -55 ? 'good' : noise <= -45 ? 'ok' : 'bad';

  return (
    <article className="lg:col-span-5 card p-5 flex flex-col gap-4 lg:sticky lg:top-20">
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-title text-title-md text-on-surface">Record your reference voice</h2>
        {noise !== null ? (
          <span className={cx('chip text-on-surface num', noiseTone === 'good' ? 'bg-status-ready/15 border-status-ready/40' : noiseTone === 'ok' ? 'bg-accent/25 border-accent' : 'bg-status-attention/15 border-status-attention/40')}>
            <Icon name={noiseTone === 'good' ? 'check_circle' : 'warning'} size={14} className={noiseTone === 'good' ? 'text-status-ready' : noiseTone === 'bad' ? 'text-status-attention' : ''} />
            {noiseTone === 'good' ? 'Quiet room' : noiseTone === 'ok' ? 'Some room noise' : 'Noisy room'} ({noise} dBFS)
          </span>
        ) : (
          <span className="chip bg-surface border-outline text-on-surface-variant"><Icon name={live ? 'mic' : 'mic_off'} size={14} /> {state === 'opening' ? 'Opening mic…' : live ? 'Mic on' : 'Mic off'}</span>
        )}
      </div>

      {state === 'blocked' ? (
        <div className="rounded-lg bg-status-attention/10 border border-status-attention/40 p-3 text-body-sm text-on-surface flex gap-2">
          <Icon name="mic_off" size={18} className="text-status-attention shrink-0" />
          <span>Couldn't open the microphone. Allow access in the browser's site settings and check one is plugged in, then try again.</span>
        </div>
      ) : state === 'idle' || state === 'opening' ? (
        <ul className="text-body-sm text-on-surface-variant flex flex-col gap-1.5">
          {['Use a quiet room with soft furnishings; turn off fans.', 'Keep the mic a hand-width from your mouth, slightly off to the side.', 'Speak at your normal teaching pace for 15 to 30 seconds.', 'Record only your own voice.'].map((t) => (
            <li key={t} className="flex gap-2"><Icon name="check" size={16} className="text-primary shrink-0 mt-0.5" />{t}</li>
          ))}
        </ul>
      ) : (
        <div className="rounded-lg bg-surface border border-outline p-4 flex flex-col gap-2" aria-live="polite">
          {state === 'checking' ? (
            <p className="text-title-md font-title text-on-surface flex items-center gap-2"><Icon name="hearing" size={20} className="text-primary" /> Stay quiet for a moment: measuring room noise…</p>
          ) : (
            <>
              <span className="font-label text-label-sm text-on-surface-variant flex items-center gap-1.5">
                <Icon name="subject" size={14} /> {own.length >= 3 ? 'From your script' : 'Reading passage'} · line {(state === 'recording' ? line : 0) + 1} of {lines.length}
              </span>
              <p key={line} className="text-title-md font-title text-on-surface leading-snug animate-surface-enter">{lines[state === 'recording' ? line : 0]}</p>
              {state === 'recording' && line + 1 < lines.length && <p className="text-body-sm text-on-surface-variant">Next: {lines[line + 1]}</p>}
            </>
          )}
        </div>
      )}

      {/* level meter: green is the target zone for speech peaks */}
      <div className="flex flex-col gap-1.5">
        <div className="flex justify-between font-mono text-mono-sm text-on-surface-variant num">
          <span>Input{live ? ` ${Math.max(-60, Math.round(meter.peak))} dBFS` : ''}</span>
          <span>{state === 'recording' ? `${fmtTime(elapsed)} / ${fmtTime(MAX_SECONDS)}` : 'Aim for peaks in the green'}</span>
        </div>
        <div className="relative w-full h-3 rounded-full bg-surface-container-high overflow-hidden" role="meter" aria-label="Input level" aria-valuenow={Math.round(meter.peak)} aria-valuemin={-60} aria-valuemax={0}>
          <div className="absolute inset-y-0 bg-status-ready/25" style={{ left: `${pct(-18)}%`, width: `${pct(-6) - pct(-18)}%` }} aria-hidden="true" />
          <div className="absolute inset-y-0 bg-status-attention/25" style={{ left: `${pct(-1)}%`, right: 0 }} aria-hidden="true" />
          <div className={cx('absolute inset-y-0 left-0 rounded-full', meter.peak > -1 ? 'bg-status-attention' : meter.peak > -6 ? 'bg-accent' : 'bg-status-ready')} style={{ width: `${live ? pct(meter.peak) : 0}%` }} />
          {[-18, -6].map((v) => <div key={v} className="absolute inset-y-0 w-px bg-surface-container-lowest/90" style={{ left: `${pct(v)}%` }} aria-hidden="true" />)}
          {live && <div className="absolute inset-y-0 w-0.5 bg-on-surface" style={{ left: `${pct(meter.hold)}%` }} aria-hidden="true" />}
        </div>
        <div className="relative h-3 font-mono text-[10px] text-on-surface-variant num" aria-hidden="true">
          {[-60, -18, -6, 0].map((v) => <span key={v} className="absolute -translate-x-1/2 first:translate-x-0 last:-translate-x-full" style={{ left: `${pct(v)}%` }}>{v}</span>)}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        {devices.length > 1 ? (
          <select className="field !w-auto !min-h-[36px] !py-1 max-w-[220px]" aria-label="Microphone" value={deviceId} disabled={state === 'recording' || state === 'processing'}
            onChange={(e) => { setDeviceId(e.target.value); open(e.target.value); }}>
            <option value="">Default microphone</option>
            {devices.map((d) => <option key={d.deviceId} value={d.deviceId}>{d.label || 'Microphone'}</option>)}
          </select>
        ) : <span className="text-body-sm text-on-surface-variant truncate max-w-[220px]">{mic.current?.label ?? 'Default microphone'}</span>}
        {state === 'recording' ? (
          <button type="button" onClick={stop} className="btn !min-h-10 !px-4 bg-status-attention text-white hover:opacity-90"><Icon name="stop" size={18} /> Stop ({fmtTime(elapsed)})</button>
        ) : state === 'ready' ? (
          <button type="button" onClick={record} className="btn-blue !min-h-10 !px-4"><Icon name="fiber_manual_record" size={18} /> {take ? 'Record again' : 'Record'}</button>
        ) : state === 'processing' ? (
          <button type="button" disabled className="btn-blue !min-h-10 !px-4"><Icon name="progress_activity" size={18} className="animate-spin" /> Processing…</button>
        ) : (
          <button type="button" onClick={() => open()} disabled={state === 'opening' || state === 'checking'} className="btn-blue !min-h-10 !px-4"><Icon name="mic" size={18} /> {state === 'blocked' ? 'Try again' : 'Turn on mic'}</button>
        )}
      </div>

      <div className="flex items-center justify-between gap-3 text-body-sm text-on-surface">
        <span>
          Browser noise cleanup
          <span className="block text-on-surface-variant">Off records your real voice, which clones best. Turn on only in a noisy room.</span>
        </span>
        <Switch label="Browser noise cleanup" checked={cleanup} onChange={(v) => { setCleanup(v); if (mic.current && state === 'ready') open(deviceId, v); }} />
      </div>

      {take && <TakeCard take={take} onDiscard={() => setTake(null)} onSaved={() => s.toast('Saved. Move it to voice-samples/realvoice-ref.wav so the clone tools use it.', 'ready')} />}
    </article>
  );
}

function TakeCard({ take, onDiscard, onSaved }: { take: Take; onDiscard: () => void; onSaved: () => void }) {
  const r = take.report;
  const tone = r.verdict === 'good' ? 'ready' : r.verdict === 'ok' ? 'accent' : 'attention';
  const stats: [string, string][] = [
    ['Length', fmtTime(r.seconds)], ['Peak (raw)', `${r.peakDb} dBFS`], ['Speech', `${r.speechDb} dBFS`],
    ['Room noise', `${r.noiseDb} dBFS`], ['Speech over noise', `${r.snrDb} dB`], ['Clipping', r.clipped ? `${r.clipped} samples` : 'None'],
  ];
  return (
    <div className={cx('rounded-lg border p-4 flex flex-col gap-3 animate-surface-enter',
      tone === 'ready' ? 'bg-status-ready/10 border-status-ready/40' : tone === 'accent' ? 'bg-accent/15 border-accent' : 'bg-status-attention/10 border-status-attention/40')}>
      <div className="flex items-center justify-between gap-2">
        <span className="font-title text-title-md text-on-surface flex items-center gap-1.5">
          <Icon name={r.verdict === 'good' ? 'check_circle' : r.verdict === 'ok' ? 'info' : 'error'} size={18} className={tone === 'ready' ? 'text-status-ready' : tone === 'attention' ? 'text-status-attention' : 'text-primary'} />
          {r.verdict === 'good' ? 'Good reference take' : r.verdict === 'ok' ? 'Usable take' : 'Record this again'}
        </span>
        <button type="button" onClick={onDiscard} className="font-label text-label-sm text-on-surface-variant hover:text-on-surface">Discard</button>
      </div>
      <div className="h-12 flex items-center gap-[2px]" aria-hidden="true">
        {take.peaks.map((p, i) => <span key={i} className="flex-1 rounded-full bg-primary/70" style={{ height: `${Math.max(4, p * 100)}%` }} />)}
      </div>
      <audio controls src={take.url} className="w-full h-10" preload="metadata" />
      <dl className="grid grid-cols-3 gap-2">
        {stats.map(([k, v]) => (
          <div key={k} className="rounded-md bg-surface border border-outline-variant px-2.5 py-1.5">
            <dt className="font-label text-label-sm text-on-surface-variant">{k}</dt>
            <dd className="font-mono text-mono-sm text-on-surface num">{v}</dd>
          </div>
        ))}
      </dl>
      <ul className="text-body-sm text-on-surface flex flex-col gap-1">{r.notes.map((n) => <li key={n} className="flex gap-1.5"><Icon name="arrow_right" size={16} className="shrink-0 mt-0.5 text-on-surface-variant" />{n}</li>)}</ul>
      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
        <span className="font-mono text-mono-sm text-on-surface-variant">WAV · {REF_RATE / 1000} kHz mono 16-bit · trimmed, 80 Hz high-pass, peak −1 dBFS</span>
        <a href={take.url} download="realvoice-ref.wav" onClick={onSaved} className={cx('btn !min-h-9 !px-3.5', r.verdict === 'redo' ? 'btn-secondary' : 'btn-primary')}>
          <Icon name="download" size={16} /> Save WAV
        </a>
      </div>
    </div>
  );
}
