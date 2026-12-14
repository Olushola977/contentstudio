/* Browser audio: read-aloud previews and voice-sample recording. Everything here runs offline. */

/* ------------------------------------------------------------------ read aloud */

const VOICE_KEY = 'cs-read-voice';
const RATE_KEY = 'cs-read-rate';

let voiceCache: SpeechSynthesisVoice[] = [];

/** System voices load asynchronously in Chrome and Edge; this waits for them (at most 1.5 s). */
export function loadVoices(): Promise<SpeechSynthesisVoice[]> {
  if (!('speechSynthesis' in window)) return Promise.resolve([]);
  const now = window.speechSynthesis.getVoices();
  if (now.length) { voiceCache = now; return Promise.resolve(now); }
  return new Promise((resolve) => {
    const done = () => { voiceCache = window.speechSynthesis.getVoices(); resolve(voiceCache); };
    window.speechSynthesis.addEventListener('voiceschanged', done, { once: true });
    window.setTimeout(done, 1500);
  });
}

/** English voices, offline ones first. Online voices send text to a server, so they are listed last. */
export function englishVoices() {
  return voiceCache.filter((v) => /^en([-_]|$)/i.test(v.lang)).sort((a, b) => score(b) - score(a));
}

function score(v: SpeechSynthesisVoice) {
  let s = 0;
  if (v.localService) s += 100;
  if (/natural|neural|premium|enhanced/i.test(v.name)) s += 20;
  if (/^en[-_](US|GB)/i.test(v.lang)) s += 10;
  if (/aria|jenny|guy|zira|david|mark|samantha|daniel|serena|libby|ryan/i.test(v.name)) s += 5;
  return s;
}

export function readVoiceName() { return localStorage.getItem(VOICE_KEY) || ''; }
export function setReadVoiceName(name: string) { localStorage.setItem(VOICE_KEY, name); }
export function readRate() { return Number(localStorage.getItem(RATE_KEY)) || 0.95; }
export function setReadRate(r: number) { localStorage.setItem(RATE_KEY, String(r)); }

function pickVoice() {
  const list = englishVoices();
  return list.find((v) => v.name === readVoiceName()) ?? list.find((v) => v.localService) ?? list[0];
}

/** Replaces each term with how it should be said, e.g. "POS" -> "P O S". */
export function applyPronunciations(text: string, map: Record<string, string> = {}) {
  return Object.entries(map)
    .filter(([term, say]) => term.trim() && say.trim())
    .sort((a, b) => b[0].length - a[0].length)
    .reduce((t, [term, say]) => t.replace(new RegExp(`(?<![\\w])${term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\w])`, 'gi'), say), text);
}

/** Sentence-sized chunks. Chrome stops long utterances after about 15 seconds, so text is read in pieces. */
export function chunkText(text: string, max = 200) {
  const sentences = text.replace(/\s+/g, ' ').trim().match(/[^.!?]+[.!?]+["')\]]*|[^.!?]+$/g) ?? [];
  const out: string[] = [];
  for (const s of sentences.map((x) => x.trim()).filter(Boolean)) {
    if (s.length <= max) { out.push(s); continue; }
    let cur = '';
    for (const part of s.split(/(?<=[,;:])\s+|\s+/)) {
      if ((cur + ' ' + part).trim().length > max && cur) { out.push(cur); cur = part; } else cur = (cur + ' ' + part).trim();
    }
    if (cur) out.push(cur);
  }
  return out;
}

let token = 0;

export function stopSpeaking() {
  token++;
  if ('speechSynthesis' in window) window.speechSynthesis.cancel();
}

export interface SpeakOptions {
  pronunciations?: Record<string, string>;
  rate?: number;
  onEnd?: () => void;
  /** Called with the index of the chunk that starts playing. */
  onChunk?: (i: number, total: number) => void;
}

/**
 * Reads text with a system voice (a preview, not the lesson voice).
 * Returns false if the browser has no speech synthesis.
 */
export function speak(text: string, opts: SpeakOptions = {}) {
  stopSpeaking();
  if (!('speechSynthesis' in window) || !text.trim()) { opts.onEnd?.(); return false; }
  const my = ++token;
  const chunks = chunkText(applyPronunciations(text, opts.pronunciations));
  const run = async () => {
    await loadVoices();
    const voice = pickVoice();
    const next = (i: number) => {
      if (my !== token) return;
      if (i >= chunks.length) { opts.onEnd?.(); return; }
      const u = new SpeechSynthesisUtterance(chunks[i]);
      if (voice) { u.voice = voice; u.lang = voice.lang; }
      u.rate = opts.rate ?? readRate();
      u.pitch = 1;
      u.volume = 1;
      u.onstart = () => my === token && opts.onChunk?.(i, chunks.length);
      u.onend = () => next(i + 1);
      u.onerror = (e) => { if (my === token && e.error !== 'interrupted' && e.error !== 'canceled') opts.onEnd?.(); };
      window.speechSynthesis.speak(u);
    };
    next(0);
  };
  run();
  return true;
}

/* ------------------------------------------------------------------ levels */

export const db = (x: number) => 20 * Math.log10(Math.max(x, 1e-6));

/** RMS level in dBFS of 50 ms windows. */
function windowLevels(x: Float32Array, rate: number) {
  const n = Math.max(1, Math.round(rate * 0.05));
  const out: number[] = [];
  for (let i = 0; i + n <= x.length; i += n) {
    let sum = 0;
    for (let j = i; j < i + n; j++) sum += x[j] * x[j];
    out.push(db(Math.sqrt(sum / n)));
  }
  return out;
}

function percentile(v: number[], p: number) {
  if (!v.length) return -120;
  const s = [...v].sort((a, b) => a - b);
  return s[Math.min(s.length - 1, Math.max(0, Math.round((p / 100) * (s.length - 1))))];
}

/* ------------------------------------------------------------------ recorder */

/** The format clone_tts.py and prepare_reference.sh use. */
export const REF_RATE = 24000;

export interface TakeReport {
  seconds: number;
  peakDb: number;
  speechDb: number;
  noiseDb: number;
  snrDb: number;
  clipped: number;
  verdict: 'good' | 'ok' | 'redo';
  notes: string[];
}

export interface Take {
  url: string;
  blob: Blob;
  report: TakeReport;
  /** Peaks for drawing the real waveform, 0..1. */
  peaks: number[];
}

/** Collects raw samples on the audio thread; the main thread only receives copies. */
const WORKLET = `
class Collect extends AudioWorkletProcessor {
  constructor() { super(); this.on = false; this.port.onmessage = (e) => { this.on = e.data === 'start'; }; }
  process(inputs) {
    const ch = inputs[0] && inputs[0][0];
    if (this.on && ch) this.port.postMessage(ch.slice(0));
    return true;
  }
}
registerProcessor('cs-collect', Collect);
`;

export interface MicOptions {
  deviceId?: string;
  /** Browser noise suppression changes the voice; leave it off for clone references. */
  cleanup?: boolean;
}

export class Mic {
  stream!: MediaStream;
  ctx!: AudioContext;
  analyser!: AnalyserNode;
  private node!: AudioWorkletNode;
  private chunks: Float32Array[] = [];
  private meterBuf = new Float32Array(2048);
  noiseDb: number | null = null;
  recording = false;

  static async open(opts: MicOptions = {}) {
    const m = new Mic();
    m.stream = await navigator.mediaDevices.getUserMedia({
      audio: {
        deviceId: opts.deviceId ? { exact: opts.deviceId } : undefined,
        channelCount: 1,
        echoCancellation: !!opts.cleanup,
        noiseSuppression: !!opts.cleanup,
        autoGainControl: false,
      },
    });
    m.ctx = new AudioContext();
    const url = URL.createObjectURL(new Blob([WORKLET], { type: 'application/javascript' }));
    await m.ctx.audioWorklet.addModule(url);
    URL.revokeObjectURL(url);
    const src = m.ctx.createMediaStreamSource(m.stream);
    m.analyser = m.ctx.createAnalyser();
    m.analyser.fftSize = 2048;
    m.node = new AudioWorkletNode(m.ctx, 'cs-collect', { numberOfInputs: 1, numberOfOutputs: 1, channelCount: 1, channelCountMode: 'explicit' });
    m.node.port.onmessage = (e) => m.chunks.push(e.data as Float32Array);
    // A silent sink keeps the graph running without playing the mic back through the speakers.
    const mute = m.ctx.createGain();
    mute.gain.value = 0;
    src.connect(m.analyser);
    src.connect(m.node).connect(mute).connect(m.ctx.destination);
    return m;
  }

  get label() { return this.stream.getAudioTracks()[0]?.label ?? 'Microphone'; }

  /** Current RMS and peak in dBFS. */
  level() {
    this.analyser.getFloatTimeDomainData(this.meterBuf);
    let sum = 0, peak = 0;
    for (const x of this.meterBuf) { sum += x * x; peak = Math.max(peak, Math.abs(x)); }
    return { rms: db(Math.sqrt(sum / this.meterBuf.length)), peak: db(peak) };
  }

  /** Records `ms` of room tone and stores the noise floor in dBFS. */
  async measureNoise(ms = 1500) {
    this.chunks = [];
    this.node.port.postMessage('start');
    await new Promise((r) => window.setTimeout(r, ms));
    this.node.port.postMessage('stop');
    const x = concat(this.chunks);
    this.chunks = [];
    this.noiseDb = Math.round(percentile(windowLevels(x, this.ctx.sampleRate), 50));
    return this.noiseDb;
  }

  start() { this.chunks = []; this.recording = true; this.node.port.postMessage('start'); }

  get recordedSeconds() { return this.chunks.reduce((a, c) => a + c.length, 0) / this.ctx.sampleRate; }

  async stop(): Promise<Take> {
    this.recording = false;
    this.node.port.postMessage('stop');
    await new Promise((r) => window.setTimeout(r, 60)); // let the last block arrive
    const raw = concat(this.chunks);
    this.chunks = [];
    return processRecording(raw, this.ctx.sampleRate, this.noiseDb);
  }

  close() {
    this.stream?.getTracks().forEach((t) => t.stop());
    this.ctx?.close().catch(() => {});
  }
}

function concat(chunks: Float32Array[]) {
  const out = new Float32Array(chunks.reduce((a, c) => a + c.length, 0));
  let o = 0;
  for (const c of chunks) { out.set(c, o); o += c.length; }
  return out;
}

/** Turns raw mic samples into a checked, cleaned reference WAV. */
export async function processRecording(raw: Float32Array, rate: number, noise: number | null): Promise<Take> {
  // Measure the raw signal first: clipping can't be undone, so it must be caught here.
  let clipped = 0, peak = 0;
  for (const x of raw) { const a = Math.abs(x); if (a >= 0.999) clipped++; if (a > peak) peak = a; }
  const levels = windowLevels(raw, rate);
  const noiseDb = noise ?? Math.round(percentile(levels, 10));
  const speechDb = Math.round(percentile(levels, 90));

  const trimmed = trimSilence(raw, rate, levels, noiseDb, speechDb);
  const processed = await toReference(trimmed, rate, noiseDb);
  const blob = encodeWav(processed, REF_RATE);
  const seconds = processed.length / REF_RATE;
  const report = judge({ seconds: Math.round(seconds * 10) / 10, peakDb: Math.round(db(peak) * 10) / 10, speechDb, noiseDb, snrDb: speechDb - noiseDb, clipped });
  return { url: URL.createObjectURL(blob), blob, report, peaks: peaksOf(processed, 120) };
}

/** Cuts leading and trailing silence, keeping 0.3 s of room tone at each end. */
function trimSilence(x: Float32Array, rate: number, levels: number[], noiseDb: number, speechDb: number) {
  // Relative to this take's own levels, so quiet but clean recordings keep their soft word endings.
  const gate = Math.max(noiseDb + 10, speechDb - 30);
  const first = levels.findIndex((l) => l > gate);
  if (first < 0) return x;
  let last = levels.length - 1;
  while (last > first && levels[last] <= gate) last--;
  const win = Math.round(rate * 0.05), pad = Math.round(rate * 0.3);
  return x.slice(Math.max(0, first * win - pad), Math.min(x.length, (last + 1) * win + pad));
}

/**
 * 80 Hz high-pass (removes rumble), resample to 24 kHz, then peak-normalise to -1 dBFS.
 * The boost stops where the room noise would rise above -60 dBFS, and never exceeds +30 dB.
 */
async function toReference(x: Float32Array, rate: number, noiseDb: number) {
  if (!x.length) return x;
  const length = Math.ceil((x.length / rate) * REF_RATE);
  const off = new OfflineAudioContext(1, length, REF_RATE);
  const buf = off.createBuffer(1, x.length, rate);
  buf.copyToChannel(x as Float32Array<ArrayBuffer>, 0);
  const src = off.createBufferSource();
  src.buffer = buf;
  const hp = off.createBiquadFilter();
  hp.type = 'highpass';
  hp.frequency.value = 80;
  hp.Q.value = 0.707;
  src.connect(hp).connect(off.destination);
  src.start();
  const out = (await off.startRendering()).getChannelData(0);
  let peak = 0;
  for (const v of out) peak = Math.max(peak, Math.abs(v));
  const maxBoostDb = Math.max(0, Math.min(30, -60 - noiseDb));
  const gain = peak > 0 ? Math.min(10 ** (-1 / 20) / peak, 10 ** (maxBoostDb / 20)) : 1;
  return out.map((v) => v * gain);
}

function judge(r: Omit<TakeReport, 'verdict' | 'notes'>): TakeReport {
  const notes: string[] = [];
  let bad = 0, warn = 0;
  if (r.clipped > 0) { bad++; notes.push(`Clipped ${r.clipped} time${r.clipped === 1 ? '' : 's'}. Move a little further from the mic or lower its input gain, then record again.`); }
  if (r.seconds < 8) { bad++; notes.push('Shorter than 8 seconds. The clone needs at least 10 seconds of speech.'); }
  else if (r.seconds < 12) { warn++; notes.push('A little short. 15 to 30 seconds gives the clone more to work from.'); }
  if (r.snrDb < 20) { bad++; notes.push(`Speech is only ${r.snrDb} dB above the room noise. The clone will copy the noise too. Find a quieter room or move closer.`); }
  else if (r.snrDb < 30) { warn++; notes.push(`Speech is ${r.snrDb} dB above the room noise. Usable; above 30 dB is better.`); }
  if (r.peakDb < -24) { warn++; notes.push('Recorded very quietly, so it was boosted. Speak closer to the mic next time.'); }
  if (r.noiseDb > -45) { warn++; notes.push(`Room noise is ${r.noiseDb} dBFS. Turn off fans or air conditioning if you can.`); }
  if (!notes.length) notes.push('Clean take: good level, no clipping, quiet room.');
  return { ...r, verdict: bad ? 'redo' : warn ? 'ok' : 'good', notes };
}

function peaksOf(x: Float32Array, bins: number) {
  const step = Math.max(1, Math.floor(x.length / bins));
  const out: number[] = [];
  for (let i = 0; i < bins; i++) {
    let p = 0;
    for (let j = i * step; j < Math.min(x.length, (i + 1) * step); j++) p = Math.max(p, Math.abs(x[j]));
    out.push(p);
  }
  return out;
}

/** 16-bit PCM mono WAV, with TPDF dither. */
export function encodeWav(x: Float32Array, rate: number) {
  const buf = new ArrayBuffer(44 + x.length * 2);
  const v = new DataView(buf);
  const str = (o: number, s: string) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
  str(0, 'RIFF'); v.setUint32(4, 36 + x.length * 2, true); str(8, 'WAVE');
  str(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, rate, true); v.setUint32(28, rate * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true);
  str(36, 'data'); v.setUint32(40, x.length * 2, true);
  for (let i = 0; i < x.length; i++) {
    const d = (Math.random() - Math.random()) / 32768;
    const s = Math.max(-1, Math.min(1, x[i] + d));
    v.setInt16(44 + i * 2, Math.round(s * 32767), true);
  }
  return new Blob([buf], { type: 'audio/wav' });
}

export async function audioInputs() {
  if (!navigator.mediaDevices?.enumerateDevices) return [];
  return (await navigator.mediaDevices.enumerateDevices()).filter((d) => d.kind === 'audioinput' && d.deviceId);
}
