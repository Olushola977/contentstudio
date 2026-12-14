import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { ago, DEFAULT_COLORS, fmtBytes, type Kit, type Lesson, type Render, type Scene, useStore } from '../store';
import { go } from '../router';
import { speak, stopSpeaking } from '../audio';
import { cx, EmptyState, Icon } from './ui';

/* ------------------------------------------------------------------ scene preview */

/** Draws a scene from its own text and the brand kit colours. No stock imagery. */
export function ScenePreview({ scene, kit, caption, lowerThird = true, small, className, children }: {
  scene?: Scene; kit?: Kit; caption?: ReactNode; lowerThird?: boolean; small?: boolean; className?: string; children?: ReactNode;
}) {
  const [ground, primary, accent, secondary] = (kit?.colors ?? DEFAULT_COLORS).map((c) => c.value);
  const title = scene?.title || scene?.name || 'Untitled scene';
  if (scene?.preview) {
    // A still from the rendered video: show it as it really looks.
    return (
      <div className={cx('relative w-full aspect-video overflow-hidden select-none bg-white', small ? 'rounded-sm' : 'rounded-lg border border-outline', className)}>
        <img src={scene.preview} alt={small ? '' : `${title}, still from the rendered video`} className="absolute inset-0 w-full h-full object-cover" draggable={false} />
        {caption && !small && (
          <div className="absolute bottom-3 inset-x-6 flex items-center justify-center">
            <p className="px-3.5 py-1.5 rounded-md bg-brand-navy-deep/90 border border-white/15 text-body-sm text-white text-center">{caption}</p>
          </div>
        )}
        {children}
      </div>
    );
  }
  return (
    <div
      className={cx('relative w-full aspect-video overflow-hidden select-none', small ? 'rounded-sm' : 'rounded-lg border border-outline', className)}
      style={{ background: `radial-gradient(120% 90% at 20% 10%, ${primary} 0%, ${ground} 62%)` }}
    >
      <div className="absolute -right-[10%] -bottom-[30%] w-[55%] aspect-square rounded-full opacity-30" style={{ background: secondary }} aria-hidden="true" />
      {scene?.image && (
        // The product sits on the right half, the words on the left.
        <div className={cx('absolute inset-y-0 right-0 w-[48%] flex items-center justify-center', small ? 'p-1' : 'p-[4%]')}>
          <img src={scene.image} alt="" className="max-w-full max-h-full object-contain drop-shadow-[0_12px_24px_rgba(0,0,0,0.45)]" draggable={false} />
        </div>
      )}
      <div className={cx('absolute inset-y-0 left-0 flex flex-col justify-center', scene?.image ? 'right-[48%]' : 'right-0', small ? 'px-1.5 gap-0.5' : 'px-[7%] gap-2')}>
        {!small && scene?.template && <span className="font-mono text-mono-sm uppercase tracking-wide" style={{ color: accent }}>{scene.template}</span>}
        <p className={cx('font-headline text-white leading-tight line-clamp-2', small ? 'text-[7px]' : 'text-[clamp(16px,2.4vw,30px)]')}>{title}</p>
        <span className={cx('block rounded-full', small ? 'h-[2px] w-4' : 'h-1 w-16')} style={{ background: accent }} />
        {!small && scene?.sub && <p className="text-body-md text-white/80 line-clamp-2 max-w-[80%]">{scene.sub}</p>}
      </div>
      {kit && !small && (
        <div className={cx('absolute w-8 h-8 rounded flex items-center justify-center font-headline text-label-sm',
          kit.watermark.position === 'Top-left' ? 'top-3 left-3' : kit.watermark.position === 'Bottom-right' ? 'bottom-3 right-3' : 'top-3 right-3')}
          style={{ background: primary, color: accent, opacity: Math.min(1, kit.watermark.opacity / 30 + 0.3) }}>
          {kit.logo ? <img src={kit.logo} alt="" className="w-full h-full object-contain p-0.5" /> : kit.mark}
        </div>
      )}
      {lowerThird && !small && scene?.title && !scene.image && (
        <div className="absolute bottom-14 left-6 max-w-[60%] px-3.5 py-2 rounded-md border-l-4 backdrop-blur-md" style={{ background: `${ground}D9`, borderColor: accent }}>
          <p className="font-headline text-title-md text-white truncate">{scene.title}</p>
          {scene.sub && <p className="text-body-sm text-white/75 truncate">{scene.sub}</p>}
        </div>
      )}
      {caption && !small && (
        <div className="absolute bottom-3 inset-x-6 flex items-center justify-center">
          <p className="px-3.5 py-1.5 rounded-md bg-brand-navy-deep/90 border border-white/15 text-body-sm text-white text-center">{caption}</p>
        </div>
      )}
      {children}
    </div>
  );
}

export function LessonThumb({ lesson, kit, className }: { lesson: Lesson; kit?: Kit; className?: string }) {
  return (
    <div className={cx('shrink-0 rounded-md overflow-hidden border border-outline-variant', className)}>
      <ScenePreview scene={lesson.scenes[0] && { ...lesson.scenes[0], title: lesson.scenes[0].title || lesson.title }} kit={kit} small />
    </div>
  );
}

/* ------------------------------------------------------------------ video */

export function VideoDialog({ render, onClose }: { render: Render; onClose: () => void }) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-[70] bg-brand-navy-deep/75 backdrop-blur-sm flex items-center justify-center p-6" onMouseDown={onClose} role="dialog" aria-modal="true" aria-label={render.file}>
      <div className="w-full max-w-5xl rounded-xl overflow-hidden bg-brand-navy-deep border border-white/15 shadow-2xl animate-surface-enter" onMouseDown={(e) => e.stopPropagation()}>
        <video src={render.url} controls autoPlay className="w-full max-h-[78vh] bg-black" />
        <div className="px-4 py-3 flex items-center justify-between gap-3 text-media-on-variant text-body-sm">
          <span className="truncate"><span className="text-media-on font-medium">{render.file}</span> · {fmtBytes(render.bytes)} · {ago(render.modified)} · in {/\/projects\/([^/]+)\/out\//.exec(render.url)?.[0].replace("/project/files/", "").replace(/^\//, "") ?? "out/"}</span>
          <span className="flex items-center gap-2 shrink-0">
            <a href={`${render.url}?download=1`} download={render.file} className="btn !min-h-8 !px-3 bg-brand-yellow text-brand-navy-deep hover:opacity-90"><Icon name="download" size={16} /> Download</a>
            <button type="button" onClick={onClose} className="btn !min-h-8 !px-3 bg-white/10 text-media-on hover:bg-white/20">Close <kbd className="font-mono text-mono-sm opacity-70">Esc</kbd></button>
          </span>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ voiced clips */

/** Plays a scene's real narration files, one after another (quiz scenes have several). */
export function useClipPlayer() {
  const [playing, setPlaying] = useState<string | null>(null);
  const [time, setTime] = useState(0);
  const audio = useRef<HTMLAudioElement | null>(null);
  const stop = () => { audio.current?.pause(); audio.current = null; setPlaying(null); setTime(0); };
  useEffect(() => () => { audio.current?.pause(); }, []);
  const play = (key: string, urls: string[]) => {
    if (playing === key) { stop(); return; }
    stopSpeaking();
    audio.current?.pause();
    setPlaying(key);
    let i = 0, before = 0;
    const next = () => {
      if (i >= urls.length) { stop(); return; }
      const a = new Audio(urls[i++]);
      audio.current = a;
      a.ontimeupdate = () => setTime(before + a.currentTime);
      a.onended = () => { before += a.duration || 0; if (audio.current === a) next(); };
      a.onerror = () => { if (audio.current === a) stop(); };
      a.play().catch(() => stop());
    };
    next();
  };
  return { playing, time, play, stop };
}

const peakCache = new Map<string, Promise<number[]>>();

/** Peak levels of an audio file, 0..1, decoded in the browser. */
export function wavePeaks(url: string, bins = 240) {
  if (!peakCache.has(url)) {
    peakCache.set(url, fetch(url).then((r) => r.arrayBuffer()).then((buf) => new OfflineAudioContext(1, 1, 24000).decodeAudioData(buf)).then((audio) => {
      const x = audio.getChannelData(0);
      const step = Math.max(1, Math.floor(x.length / bins));
      return Array.from({ length: bins }, (_, i) => {
        let p = 0;
        for (let j = i * step; j < Math.min(x.length, (i + 1) * step); j++) p = Math.max(p, Math.abs(x[j]));
        return p;
      });
    }).catch(() => []));
  }
  return peakCache.get(url)!;
}

/** The real waveform of a voiced clip. */
export function ClipWave({ url, className, style }: { url: string; className?: string; style?: CSSProperties }) {
  const [peaks, setPeaks] = useState<number[]>([]);
  useEffect(() => { let live = true; wavePeaks(url).then((p) => live && setPeaks(p)); return () => { live = false; }; }, [url]);
  if (!peaks.length) return <div className={cx('animate-pulse bg-primary/10', className)} style={style} />;
  return (
    <svg viewBox={`0 0 ${peaks.length} 100`} preserveAspectRatio="none" className={className} style={style} aria-hidden="true">
      {peaks.map((p, i) => <rect key={i} x={i + 0.15} width={0.7} y={50 - Math.max(1, p * 48)} height={Math.max(2, p * 96)} className="fill-primary" />)}
    </svg>
  );
}

/* ------------------------------------------------------------------ read aloud */

/** One read-aloud at a time across a screen; stops when the screen unmounts. */
export function useReadAloud() {
  const [playing, setPlaying] = useState<string | null>(null);
  const [chunk, setChunk] = useState<{ i: number; total: number } | null>(null);
  useEffect(() => () => stopSpeaking(), []);
  const play = (key: string, text: string, pronunciations?: Record<string, string>) => {
    if (playing === key) { stopSpeaking(); setPlaying(null); setChunk(null); return; }
    setPlaying(key);
    const ok = speak(text, {
      pronunciations,
      onChunk: (i, total) => setChunk({ i, total }),
      onEnd: () => { setPlaying((p) => (p === key ? null : p)); setChunk(null); },
    });
    if (!ok) setPlaying(null);
    return ok;
  };
  return { playing, chunk, play, stop: () => { stopSpeaking(); setPlaying(null); setChunk(null); } };
}

/* ------------------------------------------------------------------ dialog */

export function Dialog({ title, children, onClose, footer, wide }: { title: string; children: ReactNode; onClose: () => void; footer: ReactNode; wide?: boolean }) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [onClose]);
  return (
    <div className={cx('fixed inset-0 z-[70] flex items-start justify-center bg-brand-navy-deep/40 backdrop-blur-sm', wide ? 'pt-[5vh]' : 'pt-[14vh]')} onMouseDown={onClose}>
      <div role="dialog" aria-modal="true" aria-label={title} onMouseDown={(e) => e.stopPropagation()}
        className={cx('max-w-[94vw] rounded-lg bg-surface-container-lowest dark:bg-[#11164f] border border-outline shadow-2xl animate-surface-enter flex flex-col', wide ? 'w-[720px] max-h-[90vh]' : 'w-[480px] max-h-[80vh]')}>
        <div className="flex items-center justify-between px-5 pt-4">
          <h2 className="font-title text-title-lg text-on-surface">{title}</h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close"><Icon name="close" size={20} /></button>
        </div>
        <div className="px-5 py-4 flex flex-col gap-3 overflow-y-auto min-h-0">{children}</div>
        <div className="px-5 pb-4 pt-1 flex justify-end gap-2 border-t border-transparent">{footer}</div>
      </div>
    </div>
  );
}

/** A one-field prompt dialog. */
export function PromptDialog({ title, label, initial = '', confirm, onSubmit, onClose }: {
  title: string; label: string; initial?: string; confirm: string; onSubmit: (v: string) => void; onClose: () => void;
}) {
  const [v, setV] = useState(initial);
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => { ref.current?.focus(); ref.current?.select(); }, []);
  const submit = () => { if (v.trim()) { onSubmit(v.trim()); onClose(); } };
  return (
    <Dialog title={title} onClose={onClose} footer={<>
      <button type="button" className="btn-secondary" onClick={onClose}>Cancel</button>
      <button type="button" className="btn-blue" disabled={!v.trim()} onClick={submit}>{confirm}</button>
    </>}>
      <label className="flex flex-col gap-1">
        <span className="font-label text-label-sm text-on-surface-variant">{label}</span>
        <input ref={ref} value={v} onChange={(e) => setV(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && submit()} className="field" />
      </label>
    </Dialog>
  );
}

/* ------------------------------------------------------------------ lesson gate and picker */

/** Renders children with the open lesson, or an empty state that leads to the library. */
export function WithLesson({ screen, children }: { screen: string; children: (l: Lesson) => ReactNode }) {
  const { lesson, lessons, openLesson, label } = useStore();
  if (lesson) return <>{children(lesson)}</>;
  return (
    <div className="p-6">
      <EmptyState
        icon="movie_edit"
        title={lessons.length ? `Open a lesson or video to use ${screen}` : 'No lessons or videos yet'}
        body={lessons.length ? 'Pick one below, or create a new one in Projects.' : `Create a project and a lesson or video in Projects, then come back to ${screen}.`}
        action={lessons.length ? (
          <div className="flex flex-col gap-2 items-stretch min-w-[320px]">
            {lessons.map((l) => (
              <button key={l.id} type="button" onClick={() => openLesson(l.id)} className="btn-secondary !justify-start">
                <Icon name="movie" size={16} className="text-primary" /> {label(l)}
              </button>
            ))}
          </div>
        ) : <button type="button" className="btn-primary" onClick={() => go('courses')}><Icon name="add" size={16} /> Go to Projects</button>}
      />
    </div>
  );
}

export function LessonPicker({ lesson }: { lesson: Lesson }) {
  const { lessons, openLesson, label, courses } = useStore();
  return (
    <label className="relative inline-flex items-center">
      <span className="sr-only">Lesson or video</span>
      <select value={lesson.id} onChange={(e) => openLesson(e.target.value)}
        className="field !w-auto !min-h-[40px] !border-transparent hover:!border-outline !bg-transparent font-headline !text-headline-md !pl-0 pr-9 text-on-surface">
        {courses.map((c) => <optgroup key={c.id} label={c.name}>{lessons.filter((l) => l.courseId === c.id).map((l) => <option key={l.id} value={l.id}>{label(l)}</option>)}</optgroup>)}
      </select>
    </label>
  );
}

export { captionLines } from '../captions';
