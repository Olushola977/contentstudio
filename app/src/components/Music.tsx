import { useCallback, useEffect, useRef, useState } from 'react';
import { DEFAULT_MUSIC, useStore, type Course, type Lesson, type MusicSetting, type ToneInfo, type VideoType } from '../store';
import { cx, Icon, Segmented, Switch } from './ui';

/* ------------------------------------------------------------------ loudness, as the renderer measures it */

/** Integrated loudness (ITU-R BS.1770, as ffmpeg's loudnorm reads it) and the highest peak of decoded audio. */
function measure(channels: Float32Array[], sr: number) {
  const biquad = (x: Float32Array, b: number[], a: number[]) => {
    const y = new Float32Array(x.length);
    let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
    for (let i = 0; i < x.length; i++) {
      const v = b[0] * x[i] + b[1] * x1 + b[2] * x2 - a[1] * y1 - a[2] * y2;
      x2 = x1; x1 = x[i]; y2 = y1; y1 = v; y[i] = v;
    }
    return y;
  };
  const kWeight = (x: Float32Array) => {
    let f0 = 1681.974450955533, Q = 0.7071752369554196, K = Math.tan((Math.PI * f0) / sr);
    const Vh = 10 ** (3.999843853973347 / 20), Vb = Vh ** 0.4996667741545416;
    let a0 = 1 + K / Q + K * K;
    const s1 = biquad(x, [(Vh + (Vb * K) / Q + K * K) / a0, (2 * (K * K - Vh)) / a0, (Vh - (Vb * K) / Q + K * K) / a0], [1, (2 * (K * K - 1)) / a0, (1 - K / Q + K * K) / a0]);
    f0 = 38.13547087602444; Q = 0.5003270373238773; K = Math.tan((Math.PI * f0) / sr); a0 = 1 + K / Q + K * K;
    return biquad(s1, [1, -2, 1], [1, (2 * (K * K - 1)) / a0, (1 - K / Q + K * K) / a0]);
  };
  let peak = 0;
  const sums = channels.map((c) => {
    const y = kWeight(c);
    const cum = new Float64Array(y.length + 1);
    for (let i = 0; i < y.length; i++) { cum[i + 1] = cum[i] + y[i] * y[i]; const a = Math.abs(c[i]); if (a > peak) peak = a; }
    return cum;
  });
  const n = Math.round(0.4 * sr), hop = Math.round(0.1 * sr);
  const blocks: number[] = [];
  for (let i = 0; i + n <= channels[0].length; i += hop) blocks.push(sums.reduce((acc, cum) => acc + (cum[i + n] - cum[i]) / n, 0));
  const load = (ms: number) => -0.691 + 10 * Math.log10(ms);
  const above = blocks.filter((b) => b > 0 && load(b) > -70);
  if (!above.length) return { lufs: -70, peak };
  const rel = load(above.reduce((a, b) => a + b, 0) / above.length) - 10;
  const kept = above.filter((b) => load(b) > rel);
  return { lufs: load(kept.reduce((a, b) => a + b, 0) / kept.length), peak };
}

type Decoded = { buffer: AudioBuffer; lufs: number; peak: number };
const decodedCache = new Map<string, Promise<Decoded>>();
const decode = (url: string) => {
  if (!decodedCache.has(url)) {
    decodedCache.set(url, fetch(url).then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.arrayBuffer(); })
      .then((b) => new OfflineAudioContext(2, 1, 44100).decodeAudioData(b))
      .then((buffer) => ({ buffer, ...measure([buffer.getChannelData(0), buffer.numberOfChannels > 1 ? buffer.getChannelData(1) : buffer.getChannelData(0)], buffer.sampleRate) })));
    decodedCache.get(url)!.catch(() => decodedCache.delete(url));
  }
  return decodedCache.get(url)!;
};

/** What renders use: music is levelled to this before the volume setting applies (studio/scripts/level-music.mjs). */
const TARGET_LUFS = -18;
const TARGET_PEAK = 10 ** (-1.5 / 20);
const DUCK = 0.4;

/**
 * Plays a song the way the renderer will: levelled to -18 LUFS, then scaled by the volume setting, and lowered under
 * the narrator when `ducked`. Preview only; the levelling in the render is done by ffmpeg.
 */
export function useMusicPlayer(url?: string) {
  const [state, setState] = useState<'idle' | 'loading' | 'ready' | 'error'>('idle');
  const [info, setInfo] = useState<{ lufs: number; peak: number; seconds: number } | null>(null);
  const [playing, setPlaying] = useState(false);
  const ctx = useRef<AudioContext | null>(null);
  const src = useRef<AudioBufferSourceNode | null>(null);
  const gain = useRef<GainNode | null>(null);
  const data = useRef<Decoded | null>(null);
  const level = useRef(1);

  useEffect(() => {
    let live = true;
    data.current = null; setInfo(null);
    if (!url) { setState('idle'); return; }
    setState('loading');
    decode(url).then((d) => { if (!live) return; data.current = d; setInfo({ lufs: d.lufs, peak: d.peak, seconds: d.buffer.duration }); setState('ready'); }).catch(() => live && setState('error'));
    return () => { live = false; };
  }, [url]);

  const stop = useCallback(() => {
    try { src.current?.stop(); } catch { /* already stopped */ }
    src.current?.disconnect();
    src.current = null;
    setPlaying(false);
  }, []);
  useEffect(() => () => { stop(); ctx.current?.close(); }, [stop]);

  /** The gain that levels the song to -18 LUFS without passing -1.5 dBTP, like loudnorm. */
  const leveling = useCallback(() => {
    const d = data.current;
    return d && d.lufs > -70 ? Math.min(10 ** ((TARGET_LUFS - d.lufs) / 20), TARGET_PEAK / Math.max(d.peak, 1e-6)) : 1;
  }, []);

  const setLevel = useCallback((volume: number, ducked = false) => {
    level.current = volume * (ducked ? DUCK : 1);
    if (gain.current && ctx.current) gain.current.gain.setTargetAtTime(leveling() * level.current, ctx.current.currentTime, 0.06);
  }, [leveling]);

  const play = useCallback((volume: number, from = 0, ducked = false) => {
    const d = data.current;
    if (!d) return;
    stop();
    ctx.current ??= new AudioContext();
    void ctx.current.resume();
    const g = ctx.current.createGain();
    g.gain.value = leveling() * volume * (ducked ? DUCK : 1);
    level.current = volume * (ducked ? DUCK : 1);
    const s = ctx.current.createBufferSource();
    s.buffer = d.buffer; s.loop = true;
    s.connect(g).connect(ctx.current.destination);
    s.start(0, from % d.buffer.duration);
    gain.current = g; src.current = s;
    setPlaying(true);
  }, [stop, leveling]);

  return { state, info, playing, play, stop, setLevel, seconds: info?.seconds ?? 0 };
}
export type MusicPlayer = ReturnType<typeof useMusicPlayer>;

/* ------------------------------------------------------------------ song, tone and volume controls */

export const songUrl = (courseId: string, file: string) => `/project/files/projects/${courseId}/music/${encodeURIComponent(file)}`;
/** A built-in tone composed to `seconds` (the server caches it), or an uploaded song. */
export const musicUrl = (courseId: string, m: MusicSetting, seconds: number) =>
  m.tone ? `/project/tones/${m.tone}.wav?seconds=${Math.max(4, Math.ceil(seconds))}` : m.file ? songUrl(courseId, m.file) : undefined;
export const musicName = (m: MusicSetting, tones: ToneInfo[]) => (m.tone ? `${tones.find((t) => t.id === m.tone)?.name ?? m.tone} (built-in tone)` : m.file);
export const dB = (volume: number) => (volume <= 0 ? '−∞ dB' : `${(20 * Math.log10(volume / 100)).toFixed(0).replace('-', '−')} dB`);

/** Plays a built-in tone's 20-second sample, one at a time. */
function useAudition() {
  const [id, setId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const audio = useRef<HTMLAudioElement | null>(null);
  const stop = useCallback(() => { audio.current?.pause(); audio.current = null; setId(null); setLoading(false); }, []);
  useEffect(() => stop, [stop]);
  const toggle = (tone: string) => {
    if (id === tone) { stop(); return; }
    stop();
    const a = new Audio(`/project/tones/${tone}.wav?seconds=20`);
    a.volume = 0.8;
    audio.current = a;
    setId(tone); setLoading(true);
    a.onplaying = () => setLoading(false);
    a.onended = () => { if (audio.current === a) stop(); };
    a.onerror = () => { if (audio.current === a) stop(); };
    a.play().catch(() => { if (audio.current === a) stop(); });
  };
  return { id, loading, toggle, stop };
}

/** The built-in tones, the ones made for this kind of video first. */
function ToneGrid({ value, videoType, onPick }: { value?: string; videoType?: VideoType; onPick: (id: string) => void }) {
  const s = useStore();
  const hear = useAudition();
  const first = videoType ? s.tones.filter((t) => t.type === videoType) : [];
  const rest = s.tones.filter((t) => !first.includes(t));
  const card = (t: ToneInfo) => {
    const on = value === t.id;
    return (
      <div key={t.id} className={cx('rounded-lg border p-3 flex flex-col gap-1.5', on ? 'border-primary ring-1 ring-primary bg-primary/5' : 'border-outline bg-surface')}>
        <div className="flex items-start justify-between gap-2">
          <span className="font-title text-title-md text-on-surface">{t.name}</span>
          <span className="font-mono text-mono-sm text-on-surface-variant num whitespace-nowrap">{t.bpm} bpm</span>
        </div>
        <p className="text-body-sm text-on-surface-variant flex-1">{t.blurb}</p>
        <div className="flex items-center justify-between gap-2">
          <button type="button" onClick={() => hear.toggle(t.id)} className="btn-ghost !min-h-[32px] !px-2" aria-label={hear.id === t.id ? `Stop ${t.name}` : `Hear ${t.name}`}>
            <Icon name={hear.id === t.id ? (hear.loading ? 'progress_activity' : 'stop') : 'play_arrow'} size={18} className={hear.loading && hear.id === t.id ? 'animate-spin' : ''} /> {hear.id === t.id ? (hear.loading ? 'Composing…' : 'Stop') : 'Hear it'}
          </button>
          {on ? <span className="font-label text-label-sm text-primary font-medium flex items-center gap-1"><Icon name="check_circle" size={16} /> In use</span>
            : <button type="button" onClick={() => { hear.stop(); onPick(t.id); }} className="btn-secondary !min-h-[32px]">Use this tone</button>}
        </div>
      </div>
    );
  };
  if (!s.tones.length) return <p className="text-body-sm text-on-surface-variant rounded-md border border-dashed border-outline px-3.5 py-3">The built-in tones come from the app server. Start the app with npm run dev.</p>;
  return (
    <div className="flex flex-col gap-3">
      {first.length > 0 && (
        <>
          <span className="font-label text-label-sm text-on-surface-variant">Made for {videoType!.toLowerCase()} videos</span>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">{first.map(card)}</div>
        </>
      )}
      {rest.length > 0 && (
        <details className="group" open={!first.length}>
          <summary className="cursor-pointer font-label text-label-sm text-primary hover:underline list-none flex items-center gap-1"><Icon name="expand_more" size={16} className="group-open:rotate-180 transition-transform" /> {first.length ? `More tones (${rest.length})` : 'Tones'}</summary>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-2">{rest.map(card)}</div>
        </details>
      )}
      <p className="text-body-sm text-on-surface-variant">Original music composed by the app, free to use anywhere. Every render composes the tone to the exact length of the video and ends it cleanly.</p>
    </div>
  );
}

/** Song or tone, volume and ducking: the settings of one MusicSetting. */
export function MusicControls({ course, value, onChange, player, quiet, videoType, tonesOnly }: {
  course: Course; value?: MusicSetting; onChange: (m: MusicSetting | undefined) => void; player?: MusicPlayer; quiet?: boolean; videoType?: VideoType;
  /** Hide "My own song": songs are uploaded to a project, which a new project doesn't have yet. */
  tonesOnly?: boolean;
}) {
  const s = useStore();
  const songs = course.audio ?? [];
  const [busy, setBusy] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const [tab, setTab] = useState<'tone' | 'song'>(value?.file && !value.tone ? 'song' : 'tone');
  const known = !value?.file || songs.some((x) => x.name === value.file);
  const base = value ?? { file: '', ...DEFAULT_MUSIC };
  const active = !!(value?.tone || value?.file);

  const upload = async (f?: File) => {
    if (!f) return;
    setBusy(true);
    try { const a = await s.uploadMusic(course.id, f); onChange({ ...base, file: a.name, tone: undefined }); s.toast(`Saved ${a.name} to projects/${course.id}/music/.`, 'ready'); } catch (e) { s.toast((e as Error).message, 'attention'); }
    setBusy(false);
  };
  const volume = value?.volume ?? DEFAULT_MUSIC.volume;

  return (
    <div className="flex flex-col gap-3">
      {!tonesOnly && <Segmented label="Where the music comes from" value={tab} onChange={setTab} options={[{ value: 'tone', label: 'Built-in tones' }, { value: 'song', label: 'My own song' }]} />}
      {tab === 'tone' || tonesOnly ? (
        <ToneGrid value={value?.tone} videoType={videoType} onPick={(tone) => onChange({ ...base, file: '', tone })} />
      ) : (
        <div className="flex flex-wrap items-end gap-3">
          <label className="flex flex-col gap-1 flex-1 min-w-[220px]">
            <span className="font-label text-label-sm text-on-surface-variant">Song</span>
            <select value={value?.tone ? '' : value?.file ?? ''} onChange={(e) => onChange(e.target.value ? { ...base, file: e.target.value, tone: undefined } : undefined)} className="field">
              <option value="">{songs.length ? 'Choose a song…' : 'No songs yet'}</option>
              {!known && value && <option value={value.file}>{value.file} (missing)</option>}
              {songs.map((a) => <option key={a.url} value={a.name}>{a.name}</option>)}
            </select>
          </label>
          <button type="button" disabled={busy} onClick={() => input.current?.click()} className="btn-secondary !min-h-10"><Icon name="library_music" size={16} /> {busy ? 'Saving…' : 'Upload a song'}</button>
          <input ref={input} type="file" accept="audio/*,.mp3,.wav,.m4a,.aac,.ogg,.flac" className="hidden" onChange={(e) => { void upload(e.target.files?.[0]); e.target.value = ''; }} />
        </div>
      )}
      {active && (
        <>
          <p className="text-body-sm text-on-surface">Now using: <span className="font-medium">{musicName(value!, s.tones)}</span></p>
          <label className="flex flex-col gap-1">
            <span className="flex items-center justify-between font-label text-label-sm text-on-surface-variant">
              <span>Music volume (the narration stays the same)</span>
              <span className="font-mono text-mono-sm text-primary num">{volume}% · {dB(volume)}</span>
            </span>
            <input type="range" min={0} max={100} step={1} value={volume} aria-label="Music volume"
              onChange={(e) => { const v = Number(e.target.value); onChange({ ...base, volume: v }); player?.setLevel(v / 100); }}
              className="w-full accent-[rgb(var(--primary))]" />
            <span className="flex justify-between text-label-sm font-label text-on-surface-variant"><span>Silent</span><span>Background ≈ 15 to 35%</span><span>As loud as the voice</span></span>
          </label>
          <div className="flex items-center justify-between gap-3">
            <span className="text-body-sm text-on-surface">Lower the music while the narrator speaks</span>
            <Switch checked={base.duck} onChange={(duck) => onChange({ ...base, duck })} label="Lower the music under the narration" />
          </div>
          {player && !quiet && (
            <div className="flex flex-wrap items-center gap-3">
              <button type="button" disabled={player.state !== 'ready'} onClick={() => (player.playing ? player.stop() : player.play(volume / 100))} className="btn-secondary !min-h-[34px]">
                <Icon name={player.playing ? 'stop' : player.state === 'loading' ? 'progress_activity' : 'play_arrow'} size={16} className={player.state === 'loading' ? 'animate-spin' : ''} /> {player.state === 'loading' ? (value?.tone ? 'Composing…' : 'Loading…') : player.playing ? 'Stop' : 'Preview music alone'}
              </button>
              {player.state === 'error' && <span className="text-body-sm text-status-attention">Couldn't load this music.</span>}
              {player.info && <span className="text-body-sm text-on-surface-variant num">{Math.floor(player.seconds / 60)}:{String(Math.round(player.seconds % 60)).padStart(2, '0')} · measured {player.info.lufs.toFixed(1).replace('-', '−')} LUFS, levelled to −18 in the render</span>}
            </div>
          )}
        </>
      )}
    </div>
  );
}

/** Music for one lesson or video: the default, its own tone or song, or none. */
export function MusicPanel({ l, player }: { l: Lesson; player: MusicPlayer }) {
  const s = useStore();
  const course = s.courseOf(l);
  const eff = s.effectiveMusic(l);
  const [own, setOwn] = useState(!!l.music);
  if (!course) return null;
  const mode = l.noMusic ? 'off' : l.music || own ? 'own' : 'inherit';
  const set = (p: Partial<Lesson>) => s.updateLesson(l.id, p);
  const inherited = mode === 'inherit' ? eff.music : undefined;
  const where = eff.from === 'Project' ? `${course.name}'s default` : eff.from === 'Workspace' ? `the default tone for ${l.type.toLowerCase()} videos (Settings)` : 'chosen for this video';

  return (
    <section aria-label="Music" className="card p-5 flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-title text-title-md text-on-surface flex items-center gap-2"><Icon name="music_note" size={18} className="text-primary" /> Music</h2>
          <p className="text-body-sm text-on-surface-variant">
            {eff.off ? 'No music in this video.' : eff.music ? `${musicName(eff.music, s.tones)} · ${where}` : `No music yet. Pick a built-in tone or a song for this video, or set a default for all of ${course.name}.`}
          </p>
        </div>
        <Segmented label="Music for this video" value={mode} onChange={(m) => {
          if (m === 'inherit') { setOwn(false); set({ music: undefined, noMusic: false }); player.stop(); }
          else if (m === 'off') { setOwn(false); set({ music: undefined, noMusic: true }); player.stop(); }
          else { setOwn(true); set({ noMusic: false, music: l.music ?? (eff.music ? { ...eff.music } : undefined) }); }
        }} options={[
          { value: 'inherit', label: 'Default' },
          { value: 'own', label: 'Choose for this video' },
          { value: 'off', label: 'No music' },
        ]} />
      </div>
      {mode === 'off' ? (
        <p className="text-body-sm text-on-surface-variant rounded-md border border-dashed border-outline px-3.5 py-3">This video is narration only.{course.music ? ` ${course.name}'s default music is ignored for this video.` : ''}</p>
      ) : mode === 'inherit' && !inherited ? (
        <p className="text-body-sm text-on-surface-variant rounded-md border border-dashed border-outline px-3.5 py-3">
          Nothing is set as the default. Choose “Choose for this video” to pick a tone or a song here, or set a default for the whole project (Projects → Edit details), or a default tone per video type (Settings).
        </p>
      ) : (
        <MusicControls course={course} value={eff.music} videoType={l.type} player={player}
          onChange={(m) => { if (mode === 'inherit') setOwn(true); set({ music: m, noMusic: false }); }} />
      )}
      {mode === 'inherit' && inherited && <p className="text-body-sm text-on-surface-variant">Changing the music or the volume here applies to this video only; it replaces {where} for this video.</p>}
      <p className="text-body-sm text-on-surface-variant flex items-start gap-1.5"><Icon name="info" size={16} className="shrink-0 mt-0.5 text-primary" /> The music is levelled to a steady loudness in every render, so the volume slider means the same for every tone and song. Press Play on the timeline to hear it mixed with the narration.</p>
    </section>
  );
}
