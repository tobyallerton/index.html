// UGC Studio: a small server that keeps the kie.ai key private and serves the web app.
// No dependencies. Needs Node 18+ (built-in fetch).
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { spawn } = require('child_process');

const PORT = process.env.PORT || 3000;
const KIE_KEY = process.env.KIE_API_KEY || '';
const PASSWORD = process.env.APP_PASSWORD || '';
const KIE = 'https://api.kie.ai';
const UPLOAD = 'https://kieai.redpandaai.co';

if (!KIE_KEY) console.warn('Warning: KIE_API_KEY is not set. Generation will fail.');
if (!PASSWORD) console.warn('Warning: APP_PASSWORD is not set. Anyone with the link can spend your credits.');

const PUB = path.join(__dirname, 'public');
const TYPES = { '.mov': 'video/quicktime', '.webp': 'image/webp', '.ttf': 'font/ttf', '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.mp4': 'video/mp4' };

// ---- Storage: history, characters and logins shared by all your devices ----
// On Railway, attach a Volume mounted at /data so this survives redeploys.
const DATA_DIR = process.env.DATA_DIR || (fs.existsSync('/data') ? '/data' : path.join(__dirname, 'data'));
const FILES = path.join(DATA_DIR, 'files');
fs.mkdirSync(FILES, { recursive: true });
const DB_FILE = path.join(DATA_DIR, 'db.json');
let db = { sessions: [], photos: [], videos: [], characters: [], formats: [], slideshows: [] };
try { db = { ...db, ...JSON.parse(fs.readFileSync(DB_FILE, 'utf8')) }; } catch {}
console.log(`Storing data in ${DATA_DIR}${fs.existsSync('/data') ? '' : ' (no /data volume: history resets on redeploy)'}`);
let saveTimer;
function saveDb() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    const tmp = DB_FILE + '.tmp';
    fs.writeFileSync(tmp, JSON.stringify(db)); fs.renameSync(tmp, DB_FILE);
  }, 200);
}
const sessions = new Set(db.sessions);
const newId = () => crypto.randomBytes(12).toString('hex');
const pub = r => ({ ...r, url: '/files/' + r.file });
const localFile = u => {
  const m = /^\/files\/([a-f0-9]+(?:-ref)?\.(jpg|png|webp|mp4|mov))$/.exec(u || '');
  return m && fs.existsSync(path.join(FILES, m[1])) ? path.join(FILES, m[1]) : null;
};

// Copy a generated file from kie.ai's temporary storage into our own storage
const FILE_HOSTS = ['tempfile.aiquickdraw.com', 'tempfile.redpandaai.co'];
async function keepFile(src, ext) {
  const u = new URL(src);
  if (u.protocol !== 'https:' || !(FILE_HOSTS.includes(u.hostname) || /(^|\.)(aiquickdraw\.com|redpandaai\.co)$/.test(u.hostname))) throw new Error('Not a generated file');
  const r = await fetch(u.href);
  if (!r.ok) throw new Error('Could not fetch the generated file');
  const name = `${newId()}.${ext}`;
  fs.writeFileSync(path.join(FILES, name), Buffer.from(await r.arrayBuffer()));
  return name;
}

// Seedance takes reference videos of 2-15 s at 480p/720p: re-encode a copy that fits (returns a /files URL)
function trimTo15(file) {
  return new Promise(resolve => {
    const base = '/files/' + path.basename(file);
    const out = file.replace(/\.(mp4|mov)$/, '-ref.mp4');
    if (fs.existsSync(out)) return resolve('/files/' + path.basename(out));
    const f = spawn('ffmpeg', ['-v', 'error', '-y', '-i', file, '-t', '14.9', '-r', '30', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '20',
      '-vf', "scale='if(gt(iw,ih),min(1280,iw),min(720,iw))':-2", '-c:a', 'aac', out]);
    f.on('error', () => resolve(base)); // no ffmpeg: send the original
    f.on('close', code => resolve(code === 0 && fs.existsSync(out) ? '/files/' + path.basename(out) : base));
  });
}

// Models need a public URL: upload our stored copy to kie.ai temp storage (cached for a day)
const kieUrlCache = new Map();
async function toKieUrl(u) {
  const file = localFile(u);
  if (!file) return u;
  const c = kieUrlCache.get(file);
  if (c && Date.now() - c.at < 86400000) return c.url;
  if (/\.(mp4|mov)$/.test(file)) { // videos: multipart upload
    const fd = new FormData();
    fd.append('file', new Blob([fs.readFileSync(file)], { type: file.endsWith('.mov') ? 'video/quicktime' : 'video/mp4' }), path.basename(file));
    fd.append('uploadPath', 'ugc-studio'); fd.append('fileName', path.basename(file));
    const r = await fetch(`${UPLOAD}/api/file-stream-upload`, { method: 'POST', headers: { Authorization: `Bearer ${KIE_KEY}` }, body: fd });
    const j = await r.json().catch(() => ({}));
    if (!j.data?.downloadUrl) throw new Error(j.msg || 'Video upload to kie.ai failed');
    kieUrlCache.set(file, { url: j.data.downloadUrl, at: Date.now() });
    return j.data.downloadUrl;
  }
  const d = await kie(`${UPLOAD}/api/file-base64-upload`, {
    method: 'POST',
    body: JSON.stringify({ base64Data: `data:image/${{ '.png': 'png', '.webp': 'webp' }[path.extname(file)] || 'jpeg'};base64,` + fs.readFileSync(file).toString('base64'), uploadPath: 'ugc-studio', fileName: path.basename(file) }),
  });
  kieUrlCache.set(file, { url: d.downloadUrl, at: Date.now() });
  return d.downloadUrl;
}

function send(res, code, body) {
  res.writeHead(code, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(body));
}

function readBody(req, limit = 25 * 1024 * 1024) {
  return new Promise((resolve, reject) => {
    let size = 0; const chunks = [];
    req.on('data', c => { size += c.length; if (size > limit) { reject(new Error('Upload too large (max 25 MB)')); req.destroy(); } else chunks.push(c); });
    req.on('end', () => { try { resolve(chunks.length ? JSON.parse(Buffer.concat(chunks).toString()) : {}); } catch { reject(new Error('Bad JSON')); } });
    req.on('error', reject);
  });
}

function authed(req) {
  if (!PASSWORD) return true;
  const m = /(?:^|;\s*)ugc_session=([a-f0-9]+)/.exec(req.headers.cookie || '');
  return !!(m && sessions.has(m[1]));
}

async function kie(url, opts = {}) {
  const r = await fetch(url, {
    ...opts,
    headers: { Authorization: `Bearer ${KIE_KEY}`, 'Content-Type': 'application/json', ...(opts.headers || {}) },
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || (j.code && j.code !== 200)) throw new Error(j.msg || `kie.ai error ${r.status}`);
  return j.data;
}

const routes = {
  'POST /api/login': async (req, res) => {
    const { password } = await readBody(req);
    const ok = PASSWORD && typeof password === 'string' &&
      password.length === PASSWORD.length && crypto.timingSafeEqual(Buffer.from(password), Buffer.from(PASSWORD));
    if (!ok) return send(res, 401, { error: 'Wrong password' });
    const id = crypto.randomBytes(24).toString('hex');
    sessions.add(id); db.sessions = [...sessions].slice(-50); saveDb();
    res.setHeader('Set-Cookie', `ugc_session=${id}; HttpOnly; Path=/; SameSite=Strict; Max-Age=2592000${req.headers['x-forwarded-proto'] === 'https' ? '; Secure' : ''}`);
    send(res, 200, { ok: true });
  },
  'GET /api/silent': async (req, res, url) => silentDownload(req, res, url),
  'GET /api/me': async (req, res) => send(res, 200, { authed: authed(req), needsPassword: !!PASSWORD }),
  'GET /api/credits': async (req, res) => send(res, 200, { credits: await kie(`${KIE}/api/v1/chat/credit`) }),

  // Product photo -> public URL the models can read (kie.ai temp storage)
  'POST /api/upload': async (req, res) => {
    const { dataUrl, fileName } = await readBody(req);
    if (!/^data:image\/(png|jpe?g|webp);base64,/.test(dataUrl || '')) return send(res, 400, { error: 'Please upload a PNG, JPG or WEBP image' });
    const d = await kie(`${UPLOAD}/api/file-base64-upload`, {
      method: 'POST',
      body: JSON.stringify({ base64Data: dataUrl, uploadPath: 'ugc-studio', fileName: `${Date.now()}-${String(fileName || 'product').replace(/[^\w.-]/g, '_')}` }),
    });
    send(res, 200, { url: d.downloadUrl });
  },

  // Creator photo: Nano Banana Pro
  'POST /api/image': async (req, res) => {
    const { prompt, imageUrls = [], aspect } = await readBody(req);
    if (!prompt) return send(res, 400, { error: 'Missing prompt' });
    const input = { prompt, aspect_ratio: aspect === '3:4' ? '3:4' : '9:16', resolution: '1K', output_format: 'jpg' };
    if (imageUrls.length) input.image_input = await Promise.all(imageUrls.slice(0, 8).map(toKieUrl));
    const d = await kie(`${KIE}/api/v1/jobs/createTask`, { method: 'POST', body: JSON.stringify({ model: 'nano-banana-pro', input }) });
    send(res, 200, { taskId: d.taskId });
  },

  // Talking video: Veo 3.1 image-to-video with native audio
  'POST /api/video': async (req, res) => {
    const { prompt, imageUrl, model = 'veo3_fast' } = await readBody(req);
    if (!prompt || !imageUrl) return send(res, 400, { error: 'Missing prompt or image' });
    if (!['veo3', 'veo3_fast', 'veo3_lite'].includes(model)) return send(res, 400, { error: 'Unknown model' });
    const d = await kie(`${KIE}/api/v1/veo/generate`, {
      method: 'POST', body: JSON.stringify({ prompt, imageUrls: [await toKieUrl(imageUrl)], model, aspectRatio: '9:16' }),
    });
    send(res, 200, { taskId: d.taskId });
  },

  // Shared history and characters
  'GET /api/history': async (req, res) => send(res, 200, {
    photos: db.photos.map(pub), videos: db.videos.map(pub), characters: db.characters.map(pub),
  }),
  'POST /api/history': async (req, res) => {
    const { kind, src, photo } = await readBody(req);
    if (!['photo', 'video'].includes(kind)) return send(res, 400, { error: 'Bad kind' });
    const local = localFile(src); // already stored (e.g. a photo edited in the browser)
    const rec = { id: newId(), file: local ? path.basename(local) : await keepFile(src, kind === 'video' ? 'mp4' : 'jpg'), at: Date.now() };
    if (kind === 'video') rec.photo = localFile(photo) ? photo : '';
    db[kind + 's'].push(rec); saveDb();
    send(res, 200, pub(rec));
  },
  'POST /api/history/delete': async (req, res) => {
    const { id } = await readBody(req);
    for (const k of ['photos', 'videos']) {
      const i = db[k].findIndex(r => r.id === id);
      if (i >= 0) {
        const [r] = db[k].splice(i, 1);
        if (!db.characters.some(c => c.file === r.file)) fs.rmSync(path.join(FILES, r.file), { force: true });
      }
    }
    saveDb(); send(res, 200, { ok: true });
  },
  'POST /api/characters': async (req, res) => {
    const { photo } = await readBody(req);
    const file = localFile(photo);
    if (!file) return send(res, 400, { error: 'Photo not found' });
    const name = path.basename(file);
    if (!db.characters.some(c => c.file === name)) db.characters.push({ id: newId(), file: name, name: 'Character ' + (db.characters.length + 1) });
    saveDb(); send(res, 200, { characters: db.characters.map(pub) });
  },
  'POST /api/characters/delete': async (req, res) => {
    const { id } = await readBody(req);
    db.characters = db.characters.filter(c => c.id !== id); saveDb();
    send(res, 200, { characters: db.characters.map(pub) });
  },

  // Store an uploaded image (e.g. screenshots of a trending slideshow) and return its /files URL
  'POST /api/files': async (req, res) => {
    const { dataUrl } = await readBody(req);
    const m = /^data:image\/(png|jpe?g|webp);base64,(.+)$/.exec(dataUrl || '');
    if (!m) return send(res, 400, { error: 'Please upload a PNG, JPG or WEBP image' });
    const name = `${newId()}.${m[1] === 'jpeg' ? 'jpg' : m[1]}`;
    fs.writeFileSync(path.join(FILES, name), Buffer.from(m[2], 'base64'));
    send(res, 200, { url: '/files/' + name });
  },
  // Copy a generated image into storage without adding it to the photo history
  'POST /api/keep': async (req, res) => {
    const { src } = await readBody(req);
    send(res, 200, { url: '/files/' + await keepFile(src, 'jpg') });
  },

  // Upload a video to recreate (raw body, up to 100 MB)
  'POST /api/upload-video': async (req, res) => {
    const type = req.headers['content-type'] || '';
    const ext = /quicktime/.test(type) ? 'mov' : /mp4/.test(type) ? 'mp4' : null;
    if (!ext) return send(res, 400, { error: 'Please upload an MP4 or MOV video' });
    const name = `${newId()}.${ext}`, dest = path.join(FILES, name);
    let size = 0, tooBig = false;
    await new Promise((resolve, reject) => {
      const out = fs.createWriteStream(dest);
      req.on('data', c => { size += c.length; if (size > 100 * 1024 * 1024) { tooBig = true; req.destroy(); out.destroy(); resolve(); } else out.write(c); });
      req.on('end', () => out.end(resolve)); req.on('error', reject);
    });
    if (tooBig) { fs.rmSync(dest, { force: true }); return send(res, 400, { error: 'Video is too big (max 100 MB)' }); }
    send(res, 200, { url: '/files/' + name, size });
  },

  // Recreate a video: your character copies its moves (Kling) or replaces its person (Wan)
  'POST /api/motion': async (req, res) => {
    const { video, image, prompt = '', engine = 'kling-2.6', quality = '720p' } = await readBody(req);
    if (!localFile(video) || !image) return send(res, 400, { error: 'Missing video or photo' });
    const [v, i] = await Promise.all([toKieUrl(video), toKieUrl(image)]);
    let body;
    if (engine === 'kling-2.6' || engine === 'kling-3.0') {
      body = { model: `${engine}/motion-control`, input: { prompt: String(prompt).slice(0, 2500), input_urls: [i], video_urls: [v], mode: quality === '1080p' ? '1080p' : '720p', character_orientation: 'video' } };
    } else if (engine === 'wan-replace') {
      body = { model: 'wan/2-2-animate-replace', input: { video_url: v, image_url: i, resolution: ['480p', '580p', '720p'].includes(quality) ? quality : '480p' } };
    } else if (engine === 'wan-edit') { // keep the video, swap the product (reference image)
      body = { model: 'wan/2-7-videoedit', input: { video_url: v, reference_image: i, prompt: String(prompt).slice(0, 5000), resolution: quality === '1080p' ? '1080p' : '720p', duration: 0 } };
    } else if (engine === 'happyhorse') { // same, for videos up to 60 s
      body = { model: 'happyhorse/video-edit', input: { video_url: v, reference_image: [i], prompt: String(prompt).slice(0, 5000), resolution: quality === '1080p' ? '1080p' : '720p', audio_setting: 'origin' } };
    } else return send(res, 400, { error: 'Unknown engine' });
    const d = await kie(`${KIE}/api/v1/jobs/createTask`, { method: 'POST', body: JSON.stringify(body) });
    console.log(`motion task ${d.taskId} (${body.model})`);
    send(res, 200, { taskId: d.taskId });
  },

  // AI remake of a whole video with Seedance 2.0 (prompt + reference images, optionally the original video)
  'POST /api/seedance': async (req, res) => {
    const { prompt, images = [], video, model = 'seedance-2-mini', resolution = '720p', duration = 10, audio = false } = await readBody(req);
    if (!prompt || String(prompt).length < 3) return send(res, 400, { error: 'Missing prompt' });
    if (!['seedance-2', 'seedance-2-fast', 'seedance-2-mini'].includes(model)) return send(res, 400, { error: 'Unknown model' });
    const allowed = model === 'seedance-2' ? ['480p', '720p', '1080p'] : ['480p', '720p'];
    const input = {
      prompt: String(prompt).slice(0, 20000),
      reference_image_urls: await Promise.all(images.slice(0, 9).map(toKieUrl)),
      resolution: allowed.includes(resolution) ? resolution : '720p',
      aspect_ratio: '9:16',
      duration: Math.min(15, Math.max(4, Math.round(+duration) || 10)),
      generate_audio: !!audio,
    };
    if (video && localFile(video)) input.reference_video_urls = [await toKieUrl(await trimTo15(localFile(video)))];
    if (!input.reference_image_urls.length) delete input.reference_image_urls;
    const d = await kie(`${KIE}/api/v1/jobs/createTask`, { method: 'POST', body: JSON.stringify({ model: `bytedance/${model}`, input }) });
    console.log(`seedance task ${d.taskId} (${model} ${input.resolution} ${input.duration}s${input.reference_video_urls ? ' +video' : ''})`);
    send(res, 200, { taskId: d.taskId });
  },

  // British voiceover (ElevenLabs)
  'POST /api/tts': async (req, res) => {
    const { text, voice, speed = 1 } = await readBody(req);
    const VOICES = { lily: 'pFZP5JQG7iQjIQuC4Bku', alice: 'Xb7hH8MSUJpSbSDYk0k2' };
    if (!text || !VOICES[voice]) return send(res, 400, { error: 'Missing script or voice' });
    const d = await kie(`${KIE}/api/v1/jobs/createTask`, { method: 'POST', body: JSON.stringify({
      model: 'elevenlabs/text-to-speech-multilingual-v2',
      input: { text: String(text).slice(0, 5000), voice: VOICES[voice], stability: 0.35, similarity_boost: 0.75, style: 0.45, speed: Math.min(1.2, Math.max(0.7, +speed || 1)) },
    }) });
    console.log(`tts task ${d.taskId}`);
    send(res, 200, { taskId: d.taskId });
  },
  // Lip-sync talking video from a photo + voiceover (Kling AI Avatar, up to 5 min)
  'POST /api/avatar': async (req, res) => {
    const { image, audio, prompt = '', quality = '720p' } = await readBody(req);
    if (!image || !/^https:\/\//.test(audio || '')) return send(res, 400, { error: 'Missing photo or voiceover' });
    const d = await kie(`${KIE}/api/v1/jobs/createTask`, { method: 'POST', body: JSON.stringify({
      model: quality === '1080p' ? 'kling/ai-avatar-pro' : 'kling/ai-avatar-standard',
      input: { image_url: await toKieUrl(image), audio_url: audio, prompt: String(prompt || 'She talks naturally to the camera.').slice(0, 5000) },
    }) });
    console.log(`avatar task ${d.taskId}`);
    send(res, 200, { taskId: d.taskId });
  },

  // Join several generated clips into one video (jump cuts). Needs ffmpeg.
  'POST /api/concat': async (req, res) => {
    const { urls = [] } = await readBody(req);
    const files = urls.map(localFile);
    if (!files.length || files.some(f => !f)) return send(res, 400, { error: 'Missing clips' });
    const name = `${newId()}.mp4`, out = path.join(FILES, name);
    const args = ['-v', 'error', '-y'];
    files.forEach(f => args.push('-i', f));
    const n = files.length;
    const filter = files.map((_, i) => `[${i}:v]scale=720:1280:force_original_aspect_ratio=increase,crop=720:1280,setsar=1,fps=30[v${i}];[${i}:a]aresample=48000[a${i}]`).join(';') + ';' +
      files.map((_, i) => `[v${i}][a${i}]`).join('') + `concat=n=${n}:v=1:a=1[v][a]`;
    args.push('-filter_complex', filter, '-map', '[v]', '-map', '[a]', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '20', '-c:a', 'aac', '-movflags', '+faststart', out);
    const code = await new Promise(r => { const p = spawn('ffmpeg', args); p.on('error', () => r(-1)); p.on('close', r); });
    if (code !== 0 || !fs.existsSync(out)) return send(res, 500, { error: 'Could not join the clips (ffmpeg missing?). The separate clips are in your history.' });
    const rec = { id: newId(), file: name, at: Date.now(), photo: '' };
    db.videos.push(rec); saveDb();
    send(res, 200, pub(rec));
  },

  // Vision/text AI (Gemini via kie.ai). Returns parsed JSON.
  'POST /api/ai': async (req, res) => {
    const { prompt, imageUrls = [] } = await readBody(req);
    if (!prompt) return send(res, 400, { error: 'Missing prompt' });
    const images = await Promise.all(imageUrls.slice(0, 10).map(toKieUrl));
    const content = [{ type: 'text', text: prompt }, ...images.map(url => ({ type: 'image_url', image_url: { url } }))];
    // kie.ai's AI models are sometimes briefly down, so try several, twice
    const callers = [
      async () => { // Gemini 4 Argon
        const j = await (await fetch(`${KIE}/gemini-4-argon-openai/v1/chat/completions`, { method: 'POST', headers: { Authorization: `Bearer ${KIE_KEY}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ messages: [{ role: 'user', content }], stream: false }) })).json();
        return j.choices?.[0]?.message?.content || Promise.reject(new Error(j.msg || 'Gemini error'));
      },
      async () => { // GPT 6.1
        const j = await (await fetch(`${KIE}/codex/v1/responses`, { method: 'POST', headers: { Authorization: `Bearer ${KIE_KEY}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ model: 'gpt-6-1-sol', stream: false, reasoning: { effort: 'low' }, input: [{ role: 'user', content: [{ type: 'input_text', text: prompt }, ...images.map(u => ({ type: 'input_image', image_url: u }))] }] }) })).json();
        const msg = (j.output || []).find(o => o.type === 'message');
        return msg?.content?.[0]?.text || Promise.reject(new Error(j.msg || j.error?.message || 'GPT error'));
      },
      async () => { // Gemini 3 Pro
        const j = await (await fetch(`${KIE}/gemini-3-pro/v1/chat/completions`, { method: 'POST', headers: { Authorization: `Bearer ${KIE_KEY}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ messages: [{ role: 'user', content }], stream: false }) })).json();
        return j.choices?.[0]?.message?.content || Promise.reject(new Error(j.msg || 'Gemini error'));
      },
    ];
    let lastErr;
    for (const call of [...callers, ...callers]) {
      try {
        const text = await call();
        const json = JSON.parse(text.replace(/^[^{[]*/, '').replace(/[^}\]]*$/, ''));
        return send(res, 200, { result: json });
      } catch (e) { lastErr = e; }
    }
    send(res, 502, { error: 'The AI could not read this right now (' + (lastErr?.message || 'unknown') + '). Try again.' });
  },

  // Slideshow formats and finished slideshows
  'GET /api/slides': async (req, res) => send(res, 200, { formats: db.formats, slideshows: db.slideshows }),
  'POST /api/formats': async (req, res) => {
    const { format } = await readBody(req);
    if (!format || !Array.isArray(format.slides)) return send(res, 400, { error: 'Bad format' });
    const i = db.formats.findIndex(f => f.id === format.id);
    const rec = { ...format, id: format.id || newId(), at: format.at || Date.now() };
    if (i >= 0) db.formats[i] = rec; else db.formats.push(rec);
    saveDb(); send(res, 200, rec);
  },
  'POST /api/formats/delete': async (req, res) => {
    const { id } = await readBody(req); db.formats = db.formats.filter(f => f.id !== id); saveDb(); send(res, 200, { ok: true });
  },
  'POST /api/slideshows': async (req, res) => {
    const { slideshow } = await readBody(req);
    if (!slideshow || !Array.isArray(slideshow.slides)) return send(res, 400, { error: 'Bad slideshow' });
    const i = db.slideshows.findIndex(f => f.id === slideshow.id);
    const rec = { ...slideshow, id: slideshow.id || newId(), at: slideshow.at || Date.now() };
    if (i >= 0) db.slideshows[i] = rec; else db.slideshows.push(rec);
    saveDb(); send(res, 200, rec);
  },
  'POST /api/slideshows/delete': async (req, res) => {
    const { id } = await readBody(req); db.slideshows = db.slideshows.filter(f => f.id !== id); saveDb(); send(res, 200, { ok: true });
  },

  // Unified status: { state: 'pending'|'done'|'failed', urls, error }
  'GET /api/status': async (req, res, url) => {
    const id = url.searchParams.get('id'); const kind = url.searchParams.get('kind');
    if (!/^[\w-]+$/.test(id || '')) return send(res, 400, { error: 'Bad id' });
    if (kind === 'video') {
      const d = await kie(`${KIE}/api/v1/veo/record-info?taskId=${id}`);
      const f = d.successFlag;
      if (f === 1) return send(res, 200, { state: 'done', urls: d.response?.resultUrls || [] });
      if (f === 2 || f === 3) return send(res, 200, { state: 'failed', error: d.errorMessage || 'Video generation failed' });
      return send(res, 200, { state: 'pending' });
    }
    const d = await kie(`${KIE}/api/v1/jobs/recordInfo?taskId=${id}`);
    if (d.state === 'success') {
      let urls = []; try { urls = JSON.parse(d.resultJson).resultUrls || []; } catch {}
      return send(res, 200, { state: 'done', urls });
    }
    if (d.state === 'fail') return send(res, 200, { state: 'failed', error: d.failMsg || 'Image generation failed' });
    send(res, 200, { state: 'pending' });
  },
};

// Download a generated video with the audio track removed (needs ffmpeg; falls back to the original file)
function silentDownload(req, res, url) {
  const raw = url.searchParams.get('url') || '';
  let src = localFile(raw) ? { href: localFile(raw), back: raw } : null;
  if (!src) {
    try { const u = new URL(raw); if (u.protocol === 'https:' && FILE_HOSTS.includes(u.hostname)) src = { href: u.href, back: u.href }; } catch {}
  }
  if (!src) return send(res, 400, { error: 'Not a generated file' });
  const ff = spawn('ffmpeg', ['-v', 'error', '-i', src.href, '-an', '-c:v', 'copy', '-movflags', 'frag_keyframe+empty_moov', '-f', 'mp4', 'pipe:1']);
  let started = false;
  ff.on('error', () => { if (!started) { res.writeHead(302, { Location: src.back }); res.end(); } });
  ff.stdout.once('data', () => {
    started = true;
    res.writeHead(200, { 'Content-Type': 'video/mp4', 'Content-Disposition': `attachment; filename="ugc-${Date.now()}.mp4"` });
  });
  ff.stdout.on('data', d => res.write(d));
  ff.on('close', code => { if (!started) { res.writeHead(302, { Location: src.back }); res.end(); } else res.end(); });
  req.on('close', () => ff.kill('SIGKILL'));
}

http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  const key = `${req.method} ${url.pathname}`;
  try {
    if (url.pathname.startsWith('/api/')) {
      const h = routes[key];
      if (!h) return send(res, 404, { error: 'Not found' });
      if (!['POST /api/login', 'GET /api/me'].includes(key) && !authed(req)) return send(res, 401, { error: 'Please log in' });
      return await h(req, res, url);
    }
    // Stored files (login required)
    if (url.pathname.startsWith('/files/')) {
      const f = localFile(url.pathname);
      if (!f || !authed(req)) { res.writeHead(404); return res.end('Not found'); }
      const st = fs.statSync(f), type = TYPES[path.extname(f)];
      const range = /bytes=(\d*)-(\d*)/.exec(req.headers.range || '');
      if (range) { // videos on phones need range requests
        const start = range[1] ? +range[1] : 0, end = range[2] ? +range[2] : st.size - 1;
        res.writeHead(206, { 'Content-Type': type, 'Content-Range': `bytes ${start}-${end}/${st.size}`, 'Accept-Ranges': 'bytes', 'Content-Length': end - start + 1 });
        return fs.createReadStream(f, { start, end }).pipe(res);
      }
      res.writeHead(200, { 'Content-Type': type, 'Content-Length': st.size, 'Accept-Ranges': 'bytes', 'Cache-Control': 'private, max-age=31536000' });
      return fs.createReadStream(f).pipe(res);
    }
    // Static files
    const file = path.join(PUB, url.pathname === '/' ? 'index.html' : path.normalize(url.pathname));
    if (!file.startsWith(PUB) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); return res.end('Not found'); }
    const ext = path.extname(file);
    res.writeHead(200, { 'Content-Type': TYPES[ext] || 'application/octet-stream', 'Cache-Control': ['.html', '.js', '.json', ''].includes(ext) ? 'no-cache' : 'public, max-age=86400' }); // always check for a new version of the app
    fs.createReadStream(file).pipe(res);
  } catch (e) {
    send(res, 500, { error: e.message || 'Server error' });
  }
}).listen(PORT, () => console.log(`UGC Studio running on port ${PORT}`));
