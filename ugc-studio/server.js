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

const sessions = new Set();
const PUB = path.join(__dirname, 'public');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png' };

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
    sessions.add(id);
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
    const { prompt, imageUrls = [] } = await readBody(req);
    if (!prompt) return send(res, 400, { error: 'Missing prompt' });
    const input = { prompt, aspect_ratio: '9:16', resolution: '1K', output_format: 'jpg' };
    if (imageUrls.length) input.image_input = imageUrls.slice(0, 8);
    const d = await kie(`${KIE}/api/v1/jobs/createTask`, { method: 'POST', body: JSON.stringify({ model: 'nano-banana-pro', input }) });
    send(res, 200, { taskId: d.taskId });
  },

  // Talking video: Veo 3.1 image-to-video with native audio
  'POST /api/video': async (req, res) => {
    const { prompt, imageUrl, model = 'veo3_fast' } = await readBody(req);
    if (!prompt || !imageUrl) return send(res, 400, { error: 'Missing prompt or image' });
    if (!['veo3', 'veo3_fast', 'veo3_lite'].includes(model)) return send(res, 400, { error: 'Unknown model' });
    const d = await kie(`${KIE}/api/v1/veo/generate`, {
      method: 'POST', body: JSON.stringify({ prompt, imageUrls: [imageUrl], model, aspectRatio: '9:16' }),
    });
    send(res, 200, { taskId: d.taskId });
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
const FILE_HOSTS = ['tempfile.aiquickdraw.com', 'tempfile.redpandaai.co'];
function silentDownload(req, res, url) {
  let src;
  try { src = new URL(url.searchParams.get('url') || ''); } catch { return send(res, 400, { error: 'Bad url' }); }
  if (src.protocol !== 'https:' || !FILE_HOSTS.includes(src.hostname)) return send(res, 400, { error: 'Not a generated file' });
  const ff = spawn('ffmpeg', ['-v', 'error', '-i', src.href, '-an', '-c:v', 'copy', '-movflags', 'frag_keyframe+empty_moov', '-f', 'mp4', 'pipe:1']);
  let started = false;
  ff.on('error', () => { if (!started) { res.writeHead(302, { Location: src.href }); res.end(); } });
  ff.stdout.once('data', () => {
    started = true;
    res.writeHead(200, { 'Content-Type': 'video/mp4', 'Content-Disposition': `attachment; filename="ugc-${Date.now()}.mp4"` });
  });
  ff.stdout.on('data', d => res.write(d));
  ff.on('close', code => { if (!started) { res.writeHead(302, { Location: src.href }); res.end(); } else res.end(); });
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
    // Static files
    const file = path.join(PUB, url.pathname === '/' ? 'index.html' : path.normalize(url.pathname));
    if (!file.startsWith(PUB) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); return res.end('Not found'); }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream' });
    fs.createReadStream(file).pipe(res);
  } catch (e) {
    send(res, 500, { error: e.message || 'Server error' });
  }
}).listen(PORT, () => console.log(`UGC Studio running on port ${PORT}`));
