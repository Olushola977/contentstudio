/*
 * Serves the Content Studio project's own files to the app, from disk, on the dev and preview servers.
 *   GET /project/api/index   lessons found in studio/src/lesson-*, their voiced clips, scene stills and renders in out/
 *   GET /project/files/...   media from out/, previews/, studio/public/ and projects/ (with byte ranges, so audio and video can seek)
 *   GET  /project/files/...?download=1                          the same file as a download
 *   POST /project/api/reveal                                    { url } opens the folder of a finished video in the file manager
 *   POST /project/api/assets?project=<id>&name=<file>          saves an uploaded image to projects/<id>/assets/
 *                      (&kind=music: an audio file, saved to projects/<id>/music/)
 *   POST /project/api/assets/remove?project=<id>&name=<file>   moves it to projects/<id>/removed/ (never deleted)
 * Voicing and rendering jobs: see jobs.ts.
 * Only those folders are served, and only to this machine.
 */
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import type { Connect, Plugin } from 'vite';
import { jobsApi, loadTones, PYTHON, VOICE_TOOLS } from './jobs';

const ROOT = path.resolve(__dirname, '..');
const SERVED: Record<string, string> = {
  out: path.join(ROOT, 'out'),
  previews: path.join(ROOT, 'previews'),
  studio: path.join(ROOT, 'studio', 'public'),
  projects: path.join(ROOT, 'projects'),
};
const IMAGE = /\.(png|jpe?g|webp|gif)$/i;
const AUDIO = /\.(mp3|wav|m4a|aac|ogg|flac)$/i;
const MAX_UPLOAD = 50 * 1024 * 1024;
const MAX_MUSIC = 120 * 1024 * 1024;
const PROJECT_ID = /^[a-z0-9][a-z0-9-]{0,63}$/;
const TYPES: Record<string, string> = { '.mov': 'video/quicktime', '.mp4': 'video/mp4', '.wav': 'audio/wav', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif', '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4', '.aac': 'audio/aac', '.ogg': 'audio/ogg', '.flac': 'audio/flac', '.json': 'application/json' };

const readJson = (p: string) => { try { return JSON.parse(fs.readFileSync(p, 'utf8')); } catch { return undefined; } };
const list = (dir: string) => { try { return fs.readdirSync(dir); } catch { return []; } };

/** Length of a PCM WAV file in seconds, read from its header. */
function wavSeconds(file: string) {
  try {
    const fd = fs.openSync(file, 'r');
    const head = Buffer.alloc(4096);
    fs.readSync(fd, head, 0, 4096, 0);
    fs.closeSync(fd);
    const byteRate = head.readUInt32LE(28);
    let o = 12;
    while (o < head.length - 8) {
      const id = head.toString('ascii', o, o + 4), size = head.readUInt32LE(o + 4);
      if (id === 'data') return size / byteRate;
      o += 8 + size;
    }
  } catch { /* unreadable */ }
  return undefined;
}

function buildIndex() {
  const src = path.join(ROOT, 'studio', 'src');
  const previews = list(SERVED.previews).filter((f) => /\.(png|jpe?g)$/i.test(f));
  const lessons = list(src).filter((d) => /^lesson-\d+-\d+$/.test(d)).map((dir) => {
    const number = dir.replace(/^lesson-/, '').replace('-', '.');
    const base = path.join(src, dir);
    const narration = (readJson(path.join(base, 'narration.json')) ?? []) as { id: string; title: string; segments: string[] }[];
    const voiceDir = path.join(SERVED.studio, 'voiceover', number);
    const voiced = new Set(list(voiceDir));
    const plan = (() => { try { return fs.readFileSync(path.join(base, 'plan.ts'), 'utf8'); } catch { return ''; } })();
    const title = plan.match(/LABEL\s*=\s*"[^·"]*·\s*([^"]+)"/)?.[1]?.trim();
    const prefix = `L${number.replace('.', '')}-`;
    const scenes = narration.map((s) => {
      const keys = s.segments.length > 1 ? s.segments.map((_, i) => `${s.id}-${i}`) : [s.id];
      const clips = keys.filter((k) => voiced.has(`${k}.wav`)).map((k) => ({
        key: k, url: `/project/files/studio/voiceover/${number}/${k}.wav`, seconds: wavSeconds(path.join(voiceDir, `${k}.wav`)) ?? 0,
      }));
      const still = previews.filter((f) => f.startsWith(`${prefix}${s.id}`)).sort((a, b) => a.length - b.length)[0];
      return { id: s.id, title: s.title, segments: s.segments, clips, complete: clips.length === keys.length, preview: still && `/project/files/previews/${still}` };
    });
    const script = list(path.join(ROOT, 'scripts')).find((f) => f.startsWith(`${number}-`));
    return {
      number, dir, title, composition: `Lesson-${number.replace('.', '-')}`, scenes,
      pronunciations: readJson(path.join(base, 'pronunciations.json')) ?? {},
      align: readJson(path.join(base, 'align.json')) ?? {},
      animate: readJson(path.join(base, '.animate.json')),
      script: script && `scripts/${script}`,
    };
  });
  const renders = list(SERVED.out).filter((f) => f.endsWith('.mp4')).map((f) => {
    const st = fs.statSync(path.join(SERVED.out, f));
    return { file: f, url: `/project/files/out/${encodeURIComponent(f)}`, bytes: st.size, modified: st.mtimeMs, lesson: f.match(/^lesson-(\d+\.\d+)/)?.[1] };
  }).sort((a, b) => b.modified - a.modified);
  const logo = fs.existsSync(path.join(SERVED.studio, 'brand', 'logo.png')) ? '/project/files/studio/brand/logo.png' : undefined;
  // Images added to each project, newest first; and its exported videos with their clips and renders.
  const assets: Record<string, { name: string; url: string; bytes: number; modified: number }[]> = {};
  const music: typeof assets = {};
  const videos: Record<string, Record<string, ProjectVideo>> = {};
  for (const id of list(SERVED.projects).filter((d) => PROJECT_ID.test(d))) {
    const dir = path.join(SERVED.projects, id, 'assets');
    assets[id] = list(dir).filter((f) => IMAGE.test(f)).map((f) => {
      const st = fs.statSync(path.join(dir, f));
      return { name: f, url: `/project/files/projects/${id}/assets/${encodeURIComponent(f)}`, bytes: st.size, modified: st.mtimeMs };
    }).sort((a, b) => b.modified - a.modified);
    const mdir = path.join(SERVED.projects, id, 'music');
    music[id] = list(mdir).filter((f) => AUDIO.test(f)).map((f) => {
      const st = fs.statSync(path.join(mdir, f));
      return { name: f, url: `/project/files/projects/${id}/music/${encodeURIComponent(f)}`, bytes: st.size, modified: st.mtimeMs };
    }).sort((a, b) => b.modified - a.modified);
    videos[id] = projectVideos(id);
  }
  return { lessons, renders, logo, assets, music, videos, tones: loadTones().tones };
}

type ProjectVideo = {
  /** When each word is spoken, from align_captions.py (align.json). */
  align: Record<string, unknown>;
  clips: Record<string, { url: string; seconds: number }>;
  /** The words each clip was voiced from (voiced.json). */
  voiced: Record<string, string>;
  renders: { file: string; url: string; bytes: number; modified: number }[];
};

/** Exported videos in projects/<id>/videos/, with voiced clips and finished renders in projects/<id>/out/. */
function projectVideos(id: string) {
  const base = path.join(SERVED.projects, id);
  const out = path.join(base, 'out');
  const outFiles = list(out).filter((f) => /\.(mp4|mov)$/i.test(f));
  const result: Record<string, ProjectVideo> = {};
  for (const v of list(path.join(base, 'videos')).filter((d) => PROJECT_ID.test(d))) {
    const vo = path.join(base, 'videos', v, 'voiceover');
    const clips: ProjectVideo['clips'] = {};
    for (const f of list(vo).filter((x) => x.endsWith('.wav') && !x.includes('.leveling.'))) {
      clips[f.replace(/\.wav$/, '')] = { url: `/project/files/projects/${id}/videos/${v}/voiceover/${encodeURIComponent(f)}`, seconds: wavSeconds(path.join(vo, f)) ?? 0 };
    }
    const renders = outFiles.filter((f) => new RegExp(`^${v}(-draft|-master|-light|-smallest)?\\.(mp4|mov)$`, 'i').test(f)).map((f) => {
      const st = fs.statSync(path.join(out, f));
      return { file: f, url: `/project/files/projects/${id}/out/${encodeURIComponent(f)}`, bytes: st.size, modified: st.mtimeMs };
    }).sort((a, b) => b.modified - a.modified);
    result[v] = { align: readJson(path.join(base, 'videos', v, 'align.json')) ?? {}, clips, voiced: readJson(path.join(base, 'videos', v, 'voiced.json')) ?? {}, renders };
  }
  return result;
}

/** A safe file name that doesn't overwrite one already in dir. */
function freeName(dir: string, wanted: string) {
  const ext = path.extname(wanted).toLowerCase();
  const stem = path.basename(wanted, path.extname(wanted)).replace(/[^\w .()-]+/g, '-').replace(/^[.\s-]+/, '').slice(0, 80) || 'image';
  let name = `${stem}${ext}`;
  for (let n = 2; fs.existsSync(path.join(dir, name)); n++) name = `${stem}-${n}${ext}`;
  return name;
}

function json(res: import('node:http').ServerResponse, status: number, body: unknown) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json');
  res.end(JSON.stringify(body));
}

/** Upload and remove project images. Writes only inside projects/<id>/. */
function assetApi(req: Connect.IncomingMessage, res: import('node:http').ServerResponse, url: string, query: URLSearchParams) {
  // Other web pages can't send a custom header here without a CORS preflight, so they can't write files.
  if (req.method !== 'POST' || req.headers['x-content-studio'] !== '1') return json(res, 405, { error: 'POST with x-content-studio: 1' });
  const id = query.get('project') ?? '', wanted = path.basename(query.get('name') ?? '');
  const kind = query.get('kind') === 'music' ? 'music' : 'assets';
  if (!PROJECT_ID.test(id)) return json(res, 400, { error: 'Unknown project.' });
  if (kind === 'music' ? !AUDIO.test(wanted) : !IMAGE.test(wanted)) return json(res, 400, { error: kind === 'music' ? 'Audio files only: MP3, WAV, M4A, AAC, OGG or FLAC.' : 'Images only: PNG, JPEG, WebP or GIF.' });
  const assets = path.join(SERVED.projects, id, kind);
  const limit = kind === 'music' ? MAX_MUSIC : MAX_UPLOAD;
  if (url.endsWith('/remove')) {
    const from = path.join(assets, wanted);
    if (!fs.existsSync(from)) return json(res, 404, { error: 'Not found' });
    const bin = path.join(SERVED.projects, id, 'removed');
    fs.mkdirSync(bin, { recursive: true });
    fs.renameSync(from, path.join(bin, freeName(bin, wanted)));
    return json(res, 200, { removed: wanted });
  }
  const chunks: Buffer[] = [];
  let size = 0, tooBig = false;
  req.on('data', (c: Buffer) => { size += c.length; if (size > limit) tooBig = true; else chunks.push(c); });
  req.on('end', () => {
    if (tooBig) return json(res, 413, { error: kind === 'music' ? 'Music files can be up to 120 MB.' : 'Images can be up to 50 MB.' });
    if (!size) return json(res, 400, { error: 'Empty file' });
    fs.mkdirSync(assets, { recursive: true });
    const name = freeName(assets, wanted);
    const file = path.join(assets, name);
    fs.writeFileSync(file, Buffer.concat(chunks));
    const st = fs.statSync(file);
    json(res, 201, { name, url: `/project/files/projects/${id}/${kind}/${encodeURIComponent(name)}`, bytes: st.size, modified: st.mtimeMs });
  });
  req.on('error', () => json(res, 500, { error: 'Upload failed' }));
}

function sendFile(req: Connect.IncomingMessage, res: import('node:http').ServerResponse, file: string, download = false) {
  const size = fs.statSync(file).size;
  if (download) res.setHeader('Content-Disposition', `attachment; filename="${path.basename(file).replace(/[^\w. ()-]/g, '_')}"; filename*=UTF-8''${encodeURIComponent(path.basename(file))}`);
  const type = TYPES[path.extname(file).toLowerCase()] ?? 'application/octet-stream';
  const range = /bytes=(\d*)-(\d*)/.exec(req.headers.range ?? '');
  res.setHeader('Accept-Ranges', 'bytes');
  res.setHeader('Content-Type', type);
  res.setHeader('Cache-Control', 'no-cache');
  if (range) {
    const start = range[1] ? Number(range[1]) : Math.max(0, size - Number(range[2]));
    const end = range[1] && range[2] ? Math.min(size - 1, Number(range[2])) : size - 1;
    if (start >= size) { res.statusCode = 416; res.setHeader('Content-Range', `bytes */${size}`); res.end(); return; }
    res.statusCode = 206;
    res.setHeader('Content-Range', `bytes ${start}-${end}/${size}`);
    res.setHeader('Content-Length', end - start + 1);
    fs.createReadStream(file, { start, end }).pipe(res);
  } else {
    res.setHeader('Content-Length', size);
    fs.createReadStream(file).pipe(res);
  }
}

const middleware: Connect.NextHandleFunction = (req, res, next) => {
  const [rawPath, rawQuery = ''] = (req.url ?? '').split('?');
  const url = decodeURIComponent(rawPath);
  if (url === '/project/api/assets' || url === '/project/api/assets/remove') return assetApi(req, res, url, new URLSearchParams(rawQuery));
  if (url === '/project/api/reveal') return reveal(req, res);
  const tone = /^\/project\/tones\/([a-z0-9-]+)\.wav$/.exec(url);
  if (tone) return toneFile(req, res, tone[1], Number(new URLSearchParams(rawQuery).get('seconds')) || 30);
  if (jobsApi(req, res, url, new URLSearchParams(rawQuery))) return;
  if (url === '/project/api/index') {
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Cache-Control', 'no-cache');
    res.end(JSON.stringify(buildIndex()));
    return;
  }
  const m = /^\/project\/files\/(out|previews|studio|projects)\/(.+)$/.exec(url);
  if (!m) return next();
  const base = SERVED[m[1]];
  const file = path.resolve(base, m[2]);
  // Refuse anything that escapes the served folder.
  if (!file.startsWith(base + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) { res.statusCode = 404; res.end(); return; }
  sendFile(req, res, file, new URLSearchParams(rawQuery).get('download') === '1');
};

const composing = new Map<string, Promise<boolean>>();

/** A built-in tone composed to the requested length (cached in tones-cache/), for previews and the timeline. */
function toneFile(req: Connect.IncomingMessage, res: import('node:http').ServerResponse, id: string, seconds: number) {
  const { version, tones } = loadTones();
  if (!tones.some((t) => t.id === id) || !fs.existsSync(PYTHON)) return json(res, 404, { error: 'Unknown tone.' });
  const secs = Math.min(1800, Math.max(4, Math.round(seconds)));
  const dir = path.join(ROOT, 'tones-cache');
  const file = path.join(dir, `${id}-${secs}s-v${version}.wav`);
  const ready = fs.existsSync(file) ? Promise.resolve(true) : composing.get(file) ?? (() => {
    fs.mkdirSync(dir, { recursive: true });
    const tmp = `${file}.part.wav`;
    const p = new Promise<boolean>((resolve) => {
      const child = spawn(PYTHON, ['make_tone.py', id, String(secs), tmp], { cwd: VOICE_TOOLS, windowsHide: true, stdio: 'ignore' });
      child.on('error', () => resolve(false));
      child.on('close', (code) => { if (code === 0) { fs.renameSync(tmp, file); resolve(true); } else resolve(false); });
    }).finally(() => composing.delete(file));
    composing.set(file, p);
    return p;
  })();
  ready.then((ok) => (ok ? sendFile(req, res, file) : json(res, 500, { error: 'Could not compose this tone.' })));
}

/** The file a /project/files/ URL points to, if it is one. */
function fileForUrl(url: string) {
  const m = /^\/project\/files\/(out|previews|studio|projects)\/(.+)$/.exec(decodeURIComponent(url.split('?')[0]));
  if (!m) return undefined;
  const file = path.resolve(SERVED[m[1]], m[2]);
  return file.startsWith(SERVED[m[1]] + path.sep) && fs.existsSync(file) && fs.statSync(file).isFile() ? file : undefined;
}

function reveal(req: Connect.IncomingMessage, res: import('node:http').ServerResponse) {
  if (req.method !== 'POST' || req.headers['x-content-studio'] !== '1') return json(res, 405, { error: 'POST with x-content-studio: 1' });
  const chunks: Buffer[] = [];
  req.on('data', (c: Buffer) => { if (chunks.length < 64) chunks.push(c); });
  req.on('end', () => {
    let file: string | undefined;
    try { file = fileForUrl(String(JSON.parse(Buffer.concat(chunks).toString('utf8')).url ?? '')); } catch { /* bad body */ }
    if (!file) return json(res, 404, { error: 'That file is gone.' });
    // Only the folder of a video or image already served by this plugin; the path is never built from user text.
    const root = process.env.SystemRoot ?? 'C:\\Windows';
    const child = process.platform === 'win32' ? spawn(path.join(root, 'explorer.exe'), [`/select,${file}`], { detached: true, stdio: 'ignore' })
      : process.platform === 'darwin' ? spawn('open', ['-R', file], { detached: true, stdio: 'ignore' })
      : spawn('xdg-open', [path.dirname(file)], { detached: true, stdio: 'ignore' });
    child.on('error', () => undefined);
    child.unref();
    json(res, 200, { ok: true });
  });
}

export function projectFiles(): Plugin {
  return {
    name: 'content-studio-project-files',
    configureServer(server) { server.middlewares.use(middleware); },
    configurePreviewServer(server) { server.middlewares.use(middleware); },
  };
}
