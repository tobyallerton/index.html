// UGC Studio: slideshow generator.
// Reads a trending slideshow's format from screenshots, then remakes it for your product.
(() => {
const $ = id => document.getElementById(id);
let U; // shared helpers from the main script (window.UGC)
let formats = [], shows = [], selFmt = null, shots = [], trending = [];
fetch('trending.json').then(r => r.json()).then(d => { trending = d.formats || []; trendInfo = d; if (U) { if (!selFmt || selFmt.starter) selFmt = trending[0]; renderFormats(); renderEditor(); info2(); } }).catch(() => {});
let trendInfo = {};

const STARTER = {
  id: 'starter-outfit-check', name: 'Outfit check (starter)', aspect: '9:16', starter: true,
  hook_angle: 'A real-looking outfit selfie with a line that makes people want to see the details.',
  slides: [
    { role: 'hook', scene: 'full-body mirror selfie in a lived-in bedroom, she holds her phone in front of her face, relaxed pose, wearing the outfit, daylight from a window', has_person: true, shows_product: true, text: 'the set everyone keeps asking me about', position: 'top', style: 'classic', color: 'white' },
    { role: 'detail', scene: 'close-up of the fabric and fit of the outfit on her body, waist and hip area, natural light, slightly off-centre phone photo', has_person: true, shows_product: true, text: 'the fabric is sooo soft', position: 'middle', style: 'classic', color: 'white' },
    { role: 'proof', scene: 'side-angle mirror selfie showing how the outfit fits from the side, phone covering her face, hallway mirror, warm light', has_person: true, shows_product: true, text: 'and it looks good from every angle', position: 'bottom', style: 'box', color: 'white' },
    { role: 'lifestyle', scene: 'the outfit laid out flat on an unmade bed with trainers, a tote bag and sunglasses next to it, top-down phone photo', has_person: false, shows_product: true, text: 'styled it with trainers for errands', position: 'top', style: 'classic', color: 'white' },
    { role: 'cta', scene: 'mirror selfie in a different room, sitting slightly sideways, phone covering her face, wearing the outfit, cosy evening lamp light', has_person: true, shows_product: true, text: 'it\'s in the basket, such a good price rn ⬇️', position: 'bottom', style: 'box', color: 'white' },
  ],
};

// ---------- Text overlay rendering (TikTok-style) ----------
const font = new FontFace('TikTok Sans', 'url(fonts/TikTokSans-Bold.ttf)', { weight: '700' });
const fontReady = font.load().then(f => document.fonts.add(f)).catch(() => {});
const SIZES = { '9:16': [1080, 1920], '3:4': [1080, 1440] };
const imgCache = new Map();
function loadImg(src) {
  if (!imgCache.has(src)) imgCache.set(src, new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; }));
  return imgCache.get(src);
}
function wrap(ctx, text, max) {
  const out = [];
  for (const para of String(text).split('\n')) {
    let line = '';
    for (const w of para.split(/\s+/).filter(Boolean)) {
      const t = line ? line + ' ' + w : w;
      if (ctx.measureText(t).width > max && line) { out.push(line); line = w; } else line = t;
    }
    out.push(line);
  }
  return out;
}
async function render(slide, aspect) {
  await fontReady;
  const [W, H] = SIZES[aspect] || SIZES['9:16'];
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#ddd'; ctx.fillRect(0, 0, W, H);
  if (slide.image) {
    const img = await loadImg(slide.image);
    const s = Math.max(W / img.width, H / img.height);
    ctx.drawImage(img, (W - img.width * s) / 2, (H - img.height * s) / 2, img.width * s, img.height * s);
  }
  const text = (slide.text || '').trim();
  if (text && slide.style !== 'none') {
    const size = Math.round(W * 0.055);
    ctx.font = `700 ${size}px "TikTok Sans", Arial, sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
    const lines = wrap(ctx, text, W * 0.8), lh = size * 1.28;
    const cy = { top: H * 0.2, middle: H * 0.5, bottom: H * 0.72 }[slide.position] || H * 0.2;
    const y0 = cy - (lines.length - 1) * lh / 2;
    const col = slide.color || 'white';
    lines.forEach((ln, i) => {
      const y = y0 + i * lh;
      const fill = { white: '#fff', black: '#000', yellow: '#ffde00', pink: '#ffc4dd' }[col] || '#fff';
      if (slide.style === 'bar') {
        ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.fillRect(0, y - lh / 2, W, lh);
        ctx.fillStyle = '#fff'; ctx.fillText(ln, W / 2, y + 1);
      } else if (slide.style === 'box') {
        const w = ctx.measureText(ln).width + size * 0.7, h = lh + 2;
        ctx.fillStyle = fill;
        ctx.beginPath(); ctx.roundRect(W / 2 - w / 2, y - h / 2, w, h, size * 0.22); ctx.fill();
        ctx.fillStyle = col === 'black' ? '#fff' : '#000'; ctx.fillText(ln, W / 2, y + 1);
      } else {
        ctx.strokeStyle = 'rgba(0,0,0,.9)'; ctx.lineWidth = size * 0.16; ctx.strokeText(ln, W / 2, y);
        ctx.fillStyle = fill; ctx.fillText(ln, W / 2, y);
      }
    });
  }
  return new Promise(r => c.toBlob(r, 'image/png'));
}

// ---------- Formats ----------
function analysePrompt() {
  return `You are analysing a TikTok photo slideshow (carousel) that is performing well, so its format can be recreated for a different product. The images are screenshots of its slides, in order. Ignore TikTok's own interface (buttons, usernames, the caption at the bottom, progress dots, search bar).
Return JSON only, no markdown:
{"name": "short label for the format, 2-4 words, e.g. Outfit check POV",
 "hook_angle": "one sentence on why slide 1 stops the scroll",
 "aspect": "9:16" or "3:4" (the shape of the photo itself),
 "slides": [{
   "role": "hook" | "problem" | "reveal" | "detail" | "proof" | "lifestyle" | "cta" | "other",
   "scene": "detailed description of the photo so a new similar photo can be made: setting, framing and camera angle, who is in it and how (e.g. mirror selfie with phone covering face, hands only, flat lay, no person), pose, props, lighting, mood. Describe the product generically by type (e.g. a fitted grey two-piece set). Never describe a real person's identity, and never copy usernames or logos.",
   "has_person": true or false,
   "shows_product": true or false,
   "text": "the exact on-image text overlay, empty string if none, use \\n for line breaks",
   "position": "top" | "middle" | "bottom",
   "style": "classic" (plain text with an outline or shadow) | "box" (text on a rounded solid background) | "bar" (white text on a dark see-through band across the whole width, like Snapchat) | "none",
   "color": for "box" style, the colour of the box behind the text; for "classic" style, the colour of the letters: "white" | "black" | "yellow" | "pink"
 }]}`;
}
function rewritePrompt(fmt, v, n, product) {
  return `Recreate this proven TikTok photo slideshow format for a new product. Keep it almost the same: the same number of slides, the same job for each slide, the same kind of photo, and nearly the same words, lightly reworded so it reads as a different post and fits the new product. Don't invent a new angle or add slides.
New product: ${product.name ? product.name + ': ' : ''}${product.outfit}.${product.back ? ' The back of it is ' + product.back + '.' : ''}
Product type: ${product.kind === 'clothing' ? 'clothing that is worn' : 'not clothing: it is held, used, unboxed or displayed, never worn'}. Adapt every scene so it makes sense for this kind of product (for example a skincare set is held up or shown on a dressing table, a gadget is used in the home), but keep each slide's job and mood.
Rules: UK English, casual TikTok voice, short punchy lines like the original. No exact prices (say things like "so cheap rn" instead). No fake urgency, invented reviews, or claims about results. No brand names. The last slide's text must end with a soft call to action to the TikTok Shop basket (e.g. "it's in the basket ⬇️"), worded naturally. Use at most one emoji per slide.
This is version ${v + 1} of ${n}: make the wording and the scenes (room, props, pose, camera angle) a little different from the other versions while keeping the same format. In each scene, describe the product as the new product.
Original format: ${JSON.stringify({ hook_angle: fmt.hook_angle, slides: fmt.slides.map(s => ({ role: s.role, scene: s.scene, has_person: s.has_person, shows_product: s.shows_product, text: s.text })) })}
Return JSON only, no markdown: {"slides": [{"scene": "...", "text": "..."}], "caption": "TikTok caption, 1-2 short casual lines", "hashtags": "5 or 6 relevant hashtags"}`;
}
function slidePrompt(aspect, s, nClothes, hasChar) {
  const p = U.product();
  return [
    `Vertical ${aspect} photo for a TikTok photo slideshow. It must look like a real, casual iPhone photo taken by an ordinary person, not an advert or studio shot.`,
    `Scene: ${s.scene}`,
    s.has_person && hasChar ? `The woman must be exactly the same woman as in the ${nClothes ? 'last reference photo' : 'reference photo'}: identical face, hair, skin tone and body shape. Copy only her, not her clothes, pose or background.` : '',
    s.has_person && !hasChar ? `The woman is ${p.creator}.` : '',
    s.has_person ? 'If she is taking a mirror selfie, her phone covers her face from eyebrows to chin.' : '',
    s.shows_product && p.kind !== 'clothing' ? `The product in the photo is ${p.outfit}. It must look exactly like the product in the ${nClothes > 1 ? 'first ' + nClothes + ' reference photos' : hasChar && s.has_person ? 'first reference photo' : 'reference photo'}: same shape, size, colours, materials, packaging, label and logo text. Show it held, used or displayed naturally for this kind of product; do not change or invent its design.` : '',
    s.shows_product && p.kind === 'clothing' ? `The clothing is ${p.outfit}.${nClothes ? ` It must exactly match the clothing in the ${nClothes > 1 ? 'first ' + nClothes + ' reference photos' : hasChar && s.has_person ? 'first reference photo' : 'reference photo'}: same colours, fabric, cut, fit and details.` : ''} Do not add any design details that are not there: no extra cut-outs, slits, straps, bows, logos or prints.${p.back ? ' Where the back shows, it is ' + p.back + '.' : ''}` : '',
    'Natural light, real textures, mild phone-camera noise, nothing airbrushed.',
    'Absolutely no text, captions, stickers, emojis, interface elements or watermarks anywhere in the image, and no real brand logos or shop names (plain unbranded cups, bags and signs).',
  ].filter(Boolean).join(' ');
}

function renderFormats() {
  const box = $('fmtList'); box.innerHTML = '';
  const head = (t, sub) => { const h = document.createElement('div'); h.className = 'fhead'; h.textContent = t; if (sub) { const s = document.createElement('span'); s.textContent = ' · ' + sub; h.appendChild(s); } box.appendChild(h); };
  let lastGroup = '';
  [...trending, ...formats, STARTER].forEach(f => {
    const g = f.trending ? 'Trending on Social1' : f.starter ? 'Starter' : 'Your formats';
    if (g !== lastGroup) { head(g, f.trending ? `checked ${trendInfo.checked || ''}` : ''); lastGroup = g; }
    const el = document.createElement('div'); el.className = 'fmt' + (selFmt && selFmt.id === f.id ? ' on' : '');
    const thumb = document.createElement('div'); thumb.className = 'fthumb';
    if (f.shots && f.shots[0]) { const i = document.createElement('img'); i.src = f.shots[0]; i.alt = ''; thumb.appendChild(i); } else thumb.textContent = f.trending ? '🔥' : '✦';
    const info = document.createElement('div'); info.className = 'finfo';
    const t = document.createElement('b'); t.textContent = f.name || 'Untitled format';
    const m = document.createElement('span'); m.textContent = f.stats ? `${f.slides.length} slides · ${f.stats}` : `${f.slides.length} slides · ${f.aspect}`;
    const hk = document.createElement('small'); hk.textContent = f.hook_angle || '';
    info.append(t, m, hk);
    if (f.link) { const a = document.createElement('a'); a.href = f.link; a.target = '_blank'; a.rel = 'noopener'; a.textContent = 'See the original'; a.onclick = e => e.stopPropagation(); info.appendChild(a); }
    el.append(thumb, info);
    el.onclick = () => { selFmt = f; renderFormats(); renderEditor(); info2(); };
    if (!f.starter && !f.trending) {
      const x = document.createElement('button'); x.type = 'button'; x.className = 'fdel'; x.textContent = '×'; x.title = 'Delete format';
      x.onclick = async e => {
        e.stopPropagation(); if (!confirm('Delete this format?')) return;
        await U.api('/api/formats/delete', { id: f.id }); formats = formats.filter(z => z.id !== f.id);
        if (selFmt && selFmt.id === f.id) selFmt = STARTER; renderFormats(); renderEditor(); info2();
      };
      el.appendChild(x);
    }
    box.appendChild(el);
  });
}

// Editable copy sheet for the selected format
function renderEditor() {
  const box = $('fmtEdit'); box.innerHTML = '';
  if (!selFmt) return;
  const sum = document.createElement('summary'); sum.textContent = `See / edit the slides of “${selFmt.name}”`;
  box.appendChild(sum);
  selFmt.slides.forEach((s, i) => {
    const d = document.createElement('div'); d.className = 'srow';
    const h = document.createElement('b'); h.textContent = `Slide ${i + 1} · ${s.role || ''}`;
    const sc = document.createElement('textarea'); sc.value = s.scene; sc.rows = 3; sc.setAttribute('aria-label', 'Photo');
    const tx = document.createElement('input'); tx.type = 'text'; tx.value = s.text; tx.setAttribute('aria-label', 'Text');
    const l1 = document.createElement('small'); l1.textContent = 'Photo';
    const l2 = document.createElement('small'); l2.textContent = 'Text on slide';
    const save = () => { s.scene = sc.value; s.text = tx.value; if (!selFmt.starter && !selFmt.trending) U.api('/api/formats', { format: selFmt }).catch(() => {}); };
    sc.onchange = save; tx.onchange = save;
    d.append(h, l1, sc, l2, tx); box.appendChild(d);
  });
}

function info2() {
  const n = +$('ssCount').value, per = selFmt ? selFmt.slides.length : 5;
  $('ssCost').textContent = `≈ ${n * per * 18} credits for ${n} slideshow${n > 1 ? 's' : ''} of ${per} slides (≈ ${per * 18} each)`;
  $('ssFmt').textContent = selFmt ? `Format: ${selFmt.name}` : 'Pick a format above';
}

// Screenshot upload for a new format
function renderShots() {
  const box = $('fmtThumbs'); box.innerHTML = '';
  shots.forEach((s, i) => {
    const f = document.createElement('figure'); const img = document.createElement('img'); img.src = s; img.alt = 'Slide ' + (i + 1);
    const x = document.createElement('button'); x.type = 'button'; x.textContent = '×'; x.setAttribute('aria-label', 'Remove');
    x.onclick = () => { shots.splice(i, 1); renderShots(); };
    f.append(img, x); box.appendChild(f);
  });
  $('fmtDropTxt').textContent = shots.length ? `${shots.length} slide${shots.length > 1 ? 's' : ''} added (in this order). Tap to add more.` : 'Tap to add screenshots of every slide, in order (max 10)';
}
async function addShots(files) {
  $('fmtDropTxt').textContent = 'Uploading…';
  for (const f of files.slice(0, 10 - shots.length)) {
    const dataUrl = await new Promise(r => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(f); });
    try { shots.push((await U.api('/api/files', { dataUrl })).url); } catch (e) { U.toast(e.message); }
  }
  renderShots();
}

async function readFormat() {
  if (!shots.length) return U.toast('Add the slide screenshots first');
  const b = $('fmtRead'); b.disabled = true; b.textContent = 'Reading… ~30s';
  try {
    const r = (await U.api('/api/ai', { prompt: analysePrompt(), imageUrls: shots })).result;
    if (!r || !Array.isArray(r.slides) || !r.slides.length) throw new Error('Could not read the slides');
    const fmt = {
      name: $('fmtName').value.trim() || r.name || 'Trending format', hook_angle: r.hook_angle || '',
      aspect: r.aspect === '3:4' ? '3:4' : '9:16', shots: [...shots],
      slides: r.slides.map(s => ({
        role: s.role || 'other', scene: s.scene || '', has_person: !!s.has_person, shows_product: s.shows_product !== false,
        text: s.text || '', position: ['top', 'middle', 'bottom'].includes(s.position) ? s.position : 'top',
        style: ['classic', 'box', 'bar', 'none'].includes(s.style) ? s.style : 'classic', color: ['white', 'black', 'yellow', 'pink'].includes(s.color) ? s.color : 'white',
      })),
    };
    const saved = await U.api('/api/formats', { format: fmt });
    formats.push(saved); selFmt = saved; shots = []; $('fmtName').value = '';
    renderShots(); renderFormats(); renderEditor(); info2(); $('fmtEdit').open = true;
    U.toast('Format saved. Check the slides below, then make slideshows.');
  } catch (e) { U.toast(e.message); }
  b.disabled = false; b.textContent = 'Read format';
}

// ---------- Slideshows ----------
async function saveShow(s) {
  try { const r = await U.api('/api/slideshows', { slideshow: s }); s.id = r.id; s.at = r.at; } catch {}
}
function download(blob, name) {
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name;
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
function showCard(s, prepend) {
  const card = document.createElement('div'); card.className = 'show';
  const head = document.createElement('div'); head.className = 'shead';
  const t = document.createElement('b'); t.textContent = `${s.product || 'Slideshow'} · ${s.formatName}`;
  const st = document.createElement('span'); st.className = 'hint';
  head.append(t, st);
  const strip = document.createElement('div'); strip.className = 'strip';
  const cap = document.createElement('textarea'); cap.rows = 3; cap.className = 'cap'; cap.setAttribute('aria-label', 'Caption');
  const acts = document.createElement('div'); acts.className = 'sacts';
  const dl = document.createElement('button'); dl.className = 'btn'; dl.type = 'button'; dl.textContent = 'Download slides';
  const cp = document.createElement('button'); cp.className = 'btn ghost'; cp.type = 'button'; cp.textContent = 'Copy caption';
  const del = document.createElement('button'); del.className = 'btn ghost'; del.type = 'button'; del.textContent = 'Delete';
  acts.append(dl, cp, del);
  card.append(head, strip, cap, acts);
  prepend ? $('shows').prepend(card) : $('shows').appendChild(card);

  const capText = () => [s.caption, s.hashtags].filter(Boolean).join('\n\n');
  cap.value = capText();
  cap.onchange = () => { s.caption = cap.value; s.hashtags = ''; saveShow(s); };
  cp.onclick = async () => { try { await navigator.clipboard.writeText(cap.value); U.toast('Caption copied'); } catch { cap.select(); } };
  del.onclick = async () => { if (!confirm('Delete this slideshow?')) return; if (s.id) await U.api('/api/slideshows/delete', { id: s.id }).catch(() => {}); card.remove(); };
  dl.onclick = async () => {
    for (let i = 0; i < s.slides.length; i++) {
      if (!s.slides[i].image) continue;
      download(await render(s.slides[i], s.aspect), `${(s.product || 'slideshow').replace(/[^\w-]+/g, '-').slice(0, 30)}-slide-${i + 1}.png`);
      await new Promise(r => setTimeout(r, 700));
    }
  };

  const cells = s.slides.map((sl, i) => {
    const cell = document.createElement('div'); cell.className = 'cell';
    const prev = document.createElement('div'); prev.className = 'prev'; prev.textContent = 'Waiting…';
    const tx = document.createElement('textarea'); tx.rows = 2; tx.value = sl.text || ''; tx.setAttribute('aria-label', `Slide ${i + 1} text`);
    const row = document.createElement('div'); row.className = 'crow';
    const pos = document.createElement('select'); pos.setAttribute('aria-label', 'Text position');
    ['top', 'middle', 'bottom'].forEach(p => { const o = document.createElement('option'); o.value = p; o.textContent = p; pos.appendChild(o); }); pos.value = sl.position || 'top';
    const sty = document.createElement('select'); sty.setAttribute('aria-label', 'Text style');
    [['classic', 'outline'], ['box', 'box'], ['bar', 'bar'], ['none', 'no text']].forEach(([v, n]) => { const o = document.createElement('option'); o.value = v; o.textContent = n; sty.appendChild(o); }); sty.value = sl.style || 'classic';
    const col = document.createElement('select'); col.setAttribute('aria-label', 'Text colour');
    [['white', 'white'], ['black', 'black'], ['yellow', 'yellow'], ['pink', 'pink']].forEach(([v, n]) => { const o = document.createElement('option'); o.value = v; o.textContent = n; col.appendChild(o); }); col.value = sl.color || 'white';
    const redo = document.createElement('button'); redo.type = 'button'; redo.className = 'btn ghost'; redo.textContent = 'Redo photo';
    row.append(pos, sty, col);
    const row2 = document.createElement('div'); row2.className = 'crow'; row2.append(redo);
    cell.append(prev, tx, row, row2); strip.appendChild(cell);
    const draw = async () => {
      if (!sl.image) return;
      try { const url = URL.createObjectURL(await render(sl, s.aspect)); prev.innerHTML = ''; const im = document.createElement('img'); im.src = url; im.alt = `Slide ${i + 1}`; prev.appendChild(im); }
      catch { prev.textContent = 'Could not draw this slide'; }
    };
    const edit = () => { sl.text = tx.value; sl.position = pos.value; sl.style = sty.value; sl.color = col.value; draw(); saveShow(s); };
    tx.oninput = () => { sl.text = tx.value; draw(); }; tx.onchange = edit; pos.onchange = edit; sty.onchange = edit; col.onchange = edit;
    redo.onclick = () => makePhoto(s, sl, cell, draw, true);
    return { cell, prev, draw, sl };
  });
  cells.forEach(c => c.draw());
  return { card, cells, status: t2 => st.textContent = t2 };
}

async function makePhoto(s, sl, cell, draw, isRedo) {
  const prev = cell.querySelector('.prev');
  prev.innerHTML = '<div><div class="spin"></div>Making photo… ~30s</div>';
  try {
    const clothes = sl.shows_product ? U.refs() : [];
    const char = sl.has_person ? U.charUrl() : '';
    const { taskId } = await U.api('/api/image', { prompt: slidePrompt(s.aspect, sl, clothes.length, !!char), imageUrls: [...clothes, ...(char ? [char] : [])], aspect: s.aspect });
    const url = await U.poll('image', taskId, 4000);
    sl.image = (await U.api('/api/keep', { src: url })).url;
    await draw(); if (isRedo) saveShow(s); U.credits();
  } catch (e) { prev.textContent = 'Failed: ' + e.message; throw e; }
}

async function makeShows() {
  if (!selFmt) return U.toast('Pick a format first');
  const p = U.product();
  if (!p.outfit) return U.toast('Describe the product in step 1 first');
  const n = +$('ssCount').value, fmt = selFmt;
  const btn = $('ssGo'); btn.disabled = true; setTimeout(() => btn.disabled = false, 5000);
  if ($('shows').querySelector('.empty')) $('shows').innerHTML = '';
  for (let v = 0; v < n; v++) {
    const s = {
      formatId: fmt.id, formatName: fmt.name, aspect: fmt.aspect, product: $('ssProduct').value.trim() || p.outfit.split(/\s+/).slice(0, 5).join(' '),
      caption: '', hashtags: '', slides: fmt.slides.map(f => ({ ...f, image: '' })),
    };
    const ui = showCard(s, true);
    ui.status('Writing the slides…');
    (async () => {
      try {
        const r = (await U.api('/api/ai', { prompt: rewritePrompt(fmt, v, n, { name: $('ssProduct').value.trim(), outfit: p.outfit, back: p.back, kind: p.kind }) })).result;
        (r.slides || []).slice(0, s.slides.length).forEach((x, i) => { if (x.scene) s.slides[i].scene = x.scene; if (typeof x.text === 'string') s.slides[i].text = x.text; });
        s.caption = r.caption || ''; s.hashtags = r.hashtags || '';
      } catch { s.rewriteFailed = true; }
      ui.card.querySelector('.cap').value = [s.caption, s.hashtags].filter(Boolean).join('\n\n');
      ui.cells.forEach((c, i) => { c.cell.querySelector('textarea').value = s.slides[i].text; c.sl = s.slides[i]; });
      ui.status('Making photos…');
      const results = await Promise.allSettled(ui.cells.map(c => makePhoto(s, c.sl, c.cell, c.draw)));
      const bad = results.filter(r => r.status === 'rejected').length;
      ui.status((bad ? `${bad} photo${bad > 1 ? 's' : ''} failed: press Redo photo` : 'Ready') + (s.rewriteFailed ? ' · the AI could not reword the text, so it uses the original wording: edit it below' : ''));
      await saveShow(s);
    })();
  }
}

async function loadSlides() {
  try {
    const d = await U.api('/api/slides');
    formats = d.formats || []; shows = d.slideshows || [];
    if (!selFmt || selFmt.starter) selFmt = trending[0] || formats[formats.length - 1] || STARTER;
    renderFormats(); renderEditor(); info2();
    $('shows').innerHTML = shows.length ? '' : '<div class="empty">Your slideshows appear here.</div>';
    shows.forEach(s => { const ui = showCard(s, true); ui.status(new Date(s.at).toLocaleDateString()); });
  } catch {}
}

function init() {
  U = window.UGC;
  $('fmtDrop').onclick = () => $('fmtFile').click();
  $('fmtDrop').onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); $('fmtFile').click(); } };
  $('fmtFile').onchange = () => { const f = [...$('fmtFile').files]; $('fmtFile').value = ''; addShots(f); };
  $('fmtRead').onclick = readFormat;
  $('ssGo').onclick = makeShows;
  $('ssCount').onchange = info2;
  document.addEventListener('ugc-loaded', loadSlides);
  selFmt = STARTER; renderFormats(); renderEditor(); info2();
}
if (window.UGC) init(); else document.addEventListener('ugc-ready', init, { once: true });
})();
