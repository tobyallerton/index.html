// UGC Studio: slideshow generator.
// Reads a trending slideshow's format from screenshots, then remakes it for your product.
// Each slide has a photo plus any number of text layers, laid out like TikTok text.
(() => {
const $ = id => document.getElementById(id);
let U; // shared helpers from the main script (window.UGC)
let formats = [], shows = [], selFmt = null, shots = [], trending = [], trendInfo = {};
fetch('trending.json').then(r => r.json()).then(d => {
  trending = (d.formats || []).map(normFormat); trendInfo = d;
  if (U) { if (!selFmt || selFmt.starter) selFmt = trending[0]; renderFormats(); renderEditor(); info2(); }
}).catch(() => {});

// ---------- Text layers ----------
// A layer: { text, x, y (0-1 anchor), align: left|center|right, size (px on a 1080-wide slide),
//            style: classic|outline|box|bar, color, font: tiktok|tiktok-medium|condensed|serif, width (0-1 max line width) }
const COLORS = { white: '#ffffff', yellow: '#ffde00', pink: '#ffc6df', hotpink: '#ff3d7f', black: '#111111', blue: '#2d55a0', cream: '#fff4dc', red: '#ff3b3b' };
const FONTS = {
  tiktok: { family: 'TikTok Sans', weight: 700, label: 'Bold' },
  'tiktok-medium': { family: 'TikTok Sans M', weight: 500, label: 'Regular' },
  condensed: { family: 'Anton', weight: 400, label: 'Tall' },
  serif: { family: 'Playfair', weight: 400, label: 'Serif' },
};
const SIZE_NAMES = [['S', 44], ['M', 58], ['L', 70], ['XL', 88]];
const POS = { top: 0.16, upper: 0.3, middle: 0.47, lower: 0.64, bottom: 0.78 };
const layer = (o) => ({ text: '', x: 0.5, y: 0.2, align: 'center', size: 58, style: 'classic', color: 'white', font: 'tiktok', width: 0.66, ...o });

// Older formats stored one text per slide: turn it into a layer.
function normSlide(s) {
  if (Array.isArray(s.texts)) return { ...s, texts: s.texts.map(layer) };
  const t = (s.text || '').trim();
  const style = s.style === 'none' ? null : (s.style === 'box' || s.style === 'bar' ? s.style : 'classic');
  return { ...s, texts: t && style ? [layer({ text: t, y: POS[s.position] || 0.2, style, color: s.color || (style === 'box' ? 'white' : 'white'), size: s.role === 'hook' ? 70 : 58 })] : [] };
}
function normFormat(f) { return { ...f, slides: (f.slides || []).map(normSlide) }; }

const STARTER = normFormat({
  id: 'starter-outfit-check', name: 'Outfit check (starter)', aspect: '9:16', starter: true,
  hook_angle: 'A real-looking outfit selfie with a line that makes people want to see the details.',
  slides: [
    { role: 'hook', scene: 'full-body mirror selfie in a lived-in bedroom, she holds her phone in front of her face, relaxed pose, wearing the outfit, daylight from a window', has_person: true, shows_product: true, texts: [{ text: 'the set everyone keeps asking me about 😭', y: 0.2, size: 70 }] },
    { role: 'detail', scene: 'close-up of the fabric and fit of the outfit on her body, waist and hip area, natural light, slightly off-centre phone photo', has_person: true, shows_product: true, texts: [{ text: 'the fabric is sooo soft', y: 0.18 }] },
    { role: 'proof', scene: 'side-angle mirror selfie showing how the outfit fits from the side, phone covering her face, hallway mirror, warm light', has_person: true, shows_product: true, texts: [{ text: 'and it looks good from every angle', y: 0.16, style: 'box', size: 52 }] },
    { role: 'lifestyle', scene: 'the outfit laid out flat on an unmade bed with trainers, a tote bag and sunglasses next to it, top-down phone photo', has_person: false, shows_product: true, texts: [{ text: 'styled it with trainers for errands', y: 0.16 }] },
    { role: 'cta', scene: 'mirror selfie in a different room, sitting slightly sideways, phone covering her face, wearing the outfit, cosy evening lamp light', has_person: true, shows_product: true, texts: [{ text: 'it\'s in the basket, such a good price rn ⬇️', y: 0.16, style: 'box', size: 52 }] },
  ],
});

// ---------- Drawing ----------
const fontReady = Promise.all([
  ['TikTok Sans', 'fonts/TikTokSans-Bold.ttf', '700'], ['TikTok Sans M', 'fonts/TikTokSans-Medium.ttf', '500'],
  ['Anton', 'fonts/Anton-Regular.ttf', '400'], ['Playfair', 'fonts/PlayfairDisplay-Variable.ttf', '400'],
].map(([fam, url, w]) => new FontFace(fam, `url(${url})`, { weight: w }).load().then(f => document.fonts.add(f)).catch(() => {})));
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
function drawLayer(ctx, W, H, L) {
  const text = (L.text || '').trim(); if (!text) return;
  const f = FONTS[L.font] || FONTS.tiktok, size = L.size || 58;
  ctx.font = `${f.weight} ${size}px "${f.family}", "TikTok Sans", Arial, sans-serif`;
  ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
  const bar = L.style === 'bar', box = L.style === 'box';
  const maxW = W * (bar ? 0.9 : box ? Math.max(L.width || 0.66, 0.8) : (L.width || 0.66));
  const lines = wrap(ctx, text, maxW);
  const lh = size * (box ? 1.32 : bar ? 1.5 : f.family === 'Anton' ? 1.12 : 1.16);
  const y0 = L.y * H - (lines.length - 1) * lh / 2;
  const col = COLORS[L.color] || L.color || '#fff';
  const xFor = w => L.align === 'left' ? L.x * W : L.align === 'right' ? L.x * W - w : L.x * W - w / 2;
  ctx.textAlign = 'left';
  lines.forEach((ln, i) => {
    const y = y0 + i * lh, w = ctx.measureText(ln).width, x = xFor(w);
    if (bar) { // Snapchat-style caption band across the whole slide
      ctx.fillStyle = 'rgba(0,0,0,.5)'; ctx.fillRect(0, y - lh / 2, W, lh);
      ctx.fillStyle = '#fff'; ctx.fillText(ln, (W - w) / 2, y + 1);
    } else if (box) { // TikTok background style: rounded box per line
      const pad = size * 0.32;
      const dark = ['black', 'hotpink', 'blue', 'red'].includes(L.color);
      ctx.fillStyle = col; ctx.beginPath(); ctx.roundRect(x - pad, y - lh / 2 + 2, w + pad * 2, lh - 2, size * 0.24); ctx.fill();
      ctx.fillStyle = dark ? '#fff' : '#000'; ctx.fillText(ln, x, y + 1);
    } else { // classic: soft shadow, no outline. outline: thin dark edge.
      ctx.save();
      ctx.shadowColor = 'rgba(0,0,0,.55)'; ctx.shadowBlur = size * 0.16; ctx.shadowOffsetY = size * 0.03;
      if (L.style === 'outline') { ctx.strokeStyle = 'rgba(20,20,20,.95)'; ctx.lineWidth = Math.max(3, size / 11); ctx.strokeText(ln, x, y); }
      ctx.fillStyle = col; ctx.fillText(ln, x, y);
      ctx.restore();
    }
  });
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
  (slide.texts || []).forEach(L => drawLayer(ctx, W, H, L));
  return new Promise(r => c.toBlob(r, 'image/png'));
}

// ---------- AI prompts ----------
function analysePrompt() {
  return `You are analysing a TikTok photo slideshow (carousel) that is performing well, so its format can be recreated for a different product. The images are screenshots of its slides, in order. Ignore TikTok's own interface (buttons, usernames, the caption at the bottom, progress dots, search bar).
Return JSON only, no markdown:
{"name": "short label for the format, 2-4 words",
 "hook_angle": "one sentence on why slide 1 stops the scroll",
 "aspect": "9:16" or "3:4" (the shape of the photo itself),
 "slides": [{
   "role": "hook" | "problem" | "reveal" | "detail" | "proof" | "lifestyle" | "cta" | "other",
   "scene": "detailed description of the photo so a new similar photo can be made: setting, framing and camera angle, who is in it and how (e.g. mirror selfie with phone covering face, hands only, flat lay, no person), pose, props, lighting, mood, and where empty space is left for the text. Describe the product generically by type. Never describe a real person's identity, and never copy usernames or logos.",
   "has_person": true or false,
   "shows_product": true or false,
   "texts": [ one entry for EACH separate block of on-image text (not TikTok's interface), in reading order: {
     "text": "the exact words, with \\n where the creator broke the lines",
     "x": horizontal anchor as a fraction 0-1 of the width, "y": vertical centre of the block as a fraction 0-1 of the height,
     "align": "left" | "center" | "right" (how the lines line up; x is the left edge, centre or right edge accordingly),
     "size": letter size: "S" (small aside), "M" (normal), "L" (big), "XL" (huge hook),
     "style": "classic" (plain letters, maybe a soft shadow) | "outline" (letters with a dark edge) | "box" (letters on a rounded solid box per line) | "bar" (white letters on a dark see-through band across the full width, like Snapchat),
     "color": letter colour for classic/outline, box colour for box: "white" | "yellow" | "pink" | "hotpink" | "black" | "blue" | "cream" | "red",
     "font": "tiktok" (bold sans) | "tiktok-medium" (regular-weight sans) | "condensed" (tall narrow capitals) | "serif"
   }]
 }]}`;
}
function rewritePrompt(fmt, v, n, product) {
  return `Recreate this proven TikTok photo slideshow format for a new product. Keep it almost the same: the same number of slides, the same job for each slide, the same kind of photo, the same text blocks on each slide, and nearly the same words, lightly reworded so it reads as a different post and fits the new product. Don't invent a new angle or add slides or text blocks.
New product: ${product.name ? product.name + ': ' : ''}${product.outfit}.${product.back ? ' The back of it is ' + product.back + '.' : ''}
Product type: ${product.kind === 'clothing' ? 'clothing that is worn' : 'not clothing: it is held, used, unboxed or displayed, never worn'}. Adapt every scene so it makes sense for this kind of product (for example a skincare set is held up or shown on a dressing table, a gadget is used in the home), but keep each slide's job, mood and empty space for the text.
Rules: UK English, casual TikTok voice, lower-case unless the original used capitals, keep each block about as long as the original and keep its line breaks (\\n). No exact prices (say things like "so cheap rn" instead). No fake urgency, invented reviews, or claims about results. No brand names other than the product's own. The last slide must end with a soft call to action to the TikTok Shop basket (e.g. "it's in the basket ⬇️"), worded naturally, in one of its text blocks.
This is version ${v + 1} of ${n}: make the wording and the scenes (room, props, pose, camera angle) a little different from the other versions while keeping the same format.
Original format: ${JSON.stringify({ hook_angle: fmt.hook_angle, slides: fmt.slides.map(s => ({ role: s.role, scene: s.scene, has_person: s.has_person, shows_product: s.shows_product, texts: s.texts.map(t => t.text) })) })}
Return JSON only, no markdown: {"slides": [{"scene": "...", "texts": ["one string per original text block, same order and count"]}], "caption": "TikTok caption, 1-2 short casual lines", "hashtags": "5 or 6 relevant hashtags"}`;
}
function slidePrompt(aspect, s, nClothes, hasChar) {
  const p = U.product();
  const ref = nClothes > 1 ? 'first ' + nClothes + ' reference photos' : hasChar && s.has_person ? 'first reference photo' : 'reference photo';
  const where = (s.texts || []).filter(t => t.text).map(t => t.y < 0.35 ? 'top' : t.y > 0.62 ? 'bottom' : 'middle');
  return [
    `Vertical ${aspect} photo for a TikTok photo slideshow. It must look like a real, casual iPhone photo taken by an ordinary person, not an advert or studio shot.`,
    `Scene: ${s.scene}`,
    s.has_person && hasChar ? `The woman must be exactly the same woman as in the ${nClothes ? 'last reference photo' : 'reference photo'}: identical face, hair, skin tone and body shape. Copy only her, not her clothes, pose, phone position or background.` : '',
    s.has_person && !hasChar ? `The woman is ${p.creator}.` : '',
    s.has_person ? 'If she is taking a mirror selfie, her phone is held directly in front of her face and completely covers it from eyebrows to chin; never beside her face.' : '',
    s.shows_product && p.kind !== 'clothing' ? `The product in the photo is ${p.outfit}. It must look exactly like the product in the ${ref}: same shape, size, colours, materials, packaging, label and logo text. Show it held, used or displayed naturally for this kind of product; do not change or invent its design.` : '',
    s.shows_product && p.kind === 'clothing' ? `The clothing is ${p.outfit}.${nClothes ? ` It must exactly match the clothing in the ${ref}: same colours, fabric, cut, fit and details.` : ''} Do not add any design details that are not there: no extra cut-outs, slits, straps, bows, logos or prints.${p.back ? ' Where the back shows, it is ' + p.back + '.' : ''}` : '',
    s.shows_product && nClothes > 1 && U.hasBack && U.hasBack() ? 'The last of the product reference photos shows the BACK of the product: use it only for how the back looks, and show the front unless the scene shows her back.' : '',
    where.length ? `Leave calm, uncluttered space at the ${[...new Set(where)].join(' and ')} of the frame for text, and keep faces and the product out of that space.` : '',
    'Natural light, real textures, mild phone-camera noise, nothing airbrushed.',
    'One single photo: not a collage, grid or split screen. If a reference photo shows several colours or versions of the product, use only the one described. Nobody else in the photo wears the product or any of its other colour versions; other people wear ordinary, different clothes.',
    'Absolutely no text, captions, stickers, emojis, interface elements or watermarks anywhere in the image, and no real brand logos or shop names (plain unbranded cups, bags and signs).',
  ].filter(Boolean).join(' ');
}

// ---------- Formats list ----------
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
        if (selFmt && selFmt.id === f.id) selFmt = trending[0] || STARTER; renderFormats(); renderEditor(); info2();
      };
      el.appendChild(x);
    }
    box.appendChild(el);
  });
}

// Read-only-ish view of the selected format: photo description and text per slide
function renderEditor() {
  const box = $('fmtEdit'); box.innerHTML = '';
  if (!selFmt) return;
  const sum = document.createElement('summary'); sum.textContent = `See / edit the slides of “${selFmt.name}”`;
  box.appendChild(sum);
  const editable = !selFmt.starter && !selFmt.trending;
  const save = () => { if (editable) U.api('/api/formats', { format: selFmt }).catch(() => {}); };
  selFmt.slides.forEach((s, i) => {
    const d = document.createElement('div'); d.className = 'srow';
    const h = document.createElement('b'); h.textContent = `Slide ${i + 1} · ${s.role || ''}`;
    const l1 = document.createElement('small'); l1.textContent = 'Photo';
    const sc = document.createElement('textarea'); sc.value = s.scene; sc.rows = 3; sc.setAttribute('aria-label', 'Photo');
    sc.onchange = () => { s.scene = sc.value; save(); };
    d.append(h, l1, sc);
    s.texts.forEach((L, j) => {
      const l2 = document.createElement('small'); l2.textContent = `Text ${j + 1} (${L.style}, ${L.color}, ${SIZE_NAMES.find(z => z[1] >= L.size)?.[0] || 'XL'}, ${L.y < 0.35 ? 'top' : L.y > 0.62 ? 'bottom' : 'middle'})`;
      const tx = document.createElement('textarea'); tx.rows = 2; tx.value = L.text; tx.setAttribute('aria-label', `Slide ${i + 1} text ${j + 1}`);
      tx.onchange = () => { L.text = tx.value; save(); };
      d.append(l2, tx);
    });
    box.appendChild(d);
  });
  if (!editable) { const n = document.createElement('p'); n.className = 'hint'; n.textContent = 'Changes here apply to this session only. Text sizes and positions can be adjusted on each slideshow.'; box.appendChild(n); }
}

function info2() {
  const n = +$('ssCount').value, per = selFmt ? selFmt.slides.length : 5;
  $('ssCost').textContent = `≈ ${n * per * 18} credits for ${n} slideshow${n > 1 ? 's' : ''} of ${per} slides (≈ ${per * 18} each)`;
  $('ssFmt').textContent = selFmt ? `Format: ${selFmt.name}` : 'Pick a format above';
}

// ---------- New format from screenshots ----------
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
const clamp01 = v => Math.min(0.97, Math.max(0.03, +v || 0.5));
async function readFormat() {
  if (!shots.length) return U.toast('Add the slide screenshots first');
  const b = $('fmtRead'); b.disabled = true; b.textContent = 'Reading… ~30s';
  try {
    const r = (await U.api('/api/ai', { prompt: analysePrompt(), imageUrls: shots })).result;
    if (!r || !Array.isArray(r.slides) || !r.slides.length) throw new Error('Could not read the slides');
    const sizeOf = s => (SIZE_NAMES.find(z => z[0] === String(s).toUpperCase()) || ['M', 58])[1];
    const fmt = normFormat({
      name: $('fmtName').value.trim() || r.name || 'Trending format', hook_angle: r.hook_angle || '',
      aspect: r.aspect === '3:4' ? '3:4' : '9:16', shots: [...shots],
      slides: r.slides.map(s => ({
        role: s.role || 'other', scene: s.scene || '', has_person: !!s.has_person, shows_product: s.shows_product !== false,
        texts: (Array.isArray(s.texts) ? s.texts : s.text ? [{ text: s.text }] : []).filter(t => t && t.text).map(t => ({
          text: String(t.text), x: clamp01(t.x ?? 0.5), y: clamp01(t.y ?? 0.2),
          align: ['left', 'center', 'right'].includes(t.align) ? t.align : 'center', size: sizeOf(t.size),
          style: ['classic', 'outline', 'box', 'bar'].includes(t.style) ? t.style : 'classic',
          color: COLORS[t.color] ? t.color : 'white', font: FONTS[t.font] ? t.font : 'tiktok',
        })),
      })),
    });
    const saved = normFormat(await U.api('/api/formats', { format: fmt }));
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
const sel = (opts, value, label) => {
  const s = document.createElement('select'); s.setAttribute('aria-label', label);
  opts.forEach(([v, n]) => { const o = document.createElement('option'); o.value = v; o.textContent = n; s.appendChild(o); });
  s.value = value; return s;
};

function showCard(s, prepend) {
  s.slides = s.slides.map(normSlide);
  const card = document.createElement('div'); card.className = 'show';
  const head = document.createElement('div'); head.className = 'shead';
  const t = document.createElement('b'); t.textContent = `${s.product || 'Slideshow'} · ${s.formatName}`;
  const st = document.createElement('span'); st.className = 'hint';
  head.append(t, st);
  const tip = document.createElement('p'); tip.className = 'hint'; tip.style.margin = '0 0 8px';
  tip.textContent = 'Tap a slide to move the selected text there. Change size, style, colour and font under each text.';
  const strip = document.createElement('div'); strip.className = 'strip';
  const cap = document.createElement('textarea'); cap.rows = 3; cap.className = 'cap'; cap.setAttribute('aria-label', 'Caption');
  const acts = document.createElement('div'); acts.className = 'sacts';
  const dl = document.createElement('button'); dl.className = 'btn'; dl.type = 'button'; dl.textContent = 'Download slides';
  const cp = document.createElement('button'); cp.className = 'btn ghost'; cp.type = 'button'; cp.textContent = 'Copy caption';
  const del = document.createElement('button'); del.className = 'btn ghost'; del.type = 'button'; del.textContent = 'Delete';
  acts.append(dl, cp, del);
  card.append(head, tip, strip, cap, acts);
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

  let saveT;
  const saveSoon = () => { clearTimeout(saveT); saveT = setTimeout(() => saveShow(s), 800); };

  const cells = s.slides.map((sl, i) => {
    const cell = document.createElement('div'); cell.className = 'cell';
    const prev = document.createElement('div'); prev.className = 'prev'; prev.textContent = 'Waiting…';
    if (s.aspect === '3:4') prev.style.aspectRatio = '3/4';
    const layersBox = document.createElement('div'); layersBox.className = 'layers';
    const row2 = document.createElement('div'); row2.className = 'crow';
    const add = document.createElement('button'); add.type = 'button'; add.className = 'btn ghost'; add.textContent = '+ Text';
    const redo = document.createElement('button'); redo.type = 'button'; redo.className = 'btn ghost'; redo.textContent = 'Redo photo';
    row2.append(add, redo);
    cell.append(prev, layersBox, row2); strip.appendChild(cell);
    let active = 0;
    const draw = async () => {
      if (!sl.image) return;
      try { const url = URL.createObjectURL(await render(sl, s.aspect)); prev.innerHTML = ''; const im = document.createElement('img'); im.src = url; im.alt = `Slide ${i + 1}`; prev.appendChild(im); }
      catch { prev.textContent = 'Could not draw this slide'; }
    };
    // Tap the preview to move the selected text block there
    prev.onclick = e => {
      const L = sl.texts[active]; if (!L || !sl.image) return;
      const r = prev.getBoundingClientRect();
      L.y = clamp01((e.clientY - r.top) / r.height);
      if (L.align !== 'center' || L.style === 'bar') L.x = clamp01((e.clientX - r.left) / r.width); else L.x = clamp01((e.clientX - r.left) / r.width);
      if (L.style === 'bar') L.x = 0.5;
      draw(); saveSoon();
    };
    const renderLayers = () => {
      layersBox.innerHTML = '';
      sl.texts.forEach((L, j) => {
        const box = document.createElement('div'); box.className = 'layer' + (j === active ? ' on' : '');
        const tx = document.createElement('textarea'); tx.rows = 2; tx.value = L.text; tx.setAttribute('aria-label', `Slide ${i + 1} text ${j + 1}`);
        tx.onfocus = () => { active = j; layersBox.querySelectorAll('.layer').forEach((x, k) => x.classList.toggle('on', k === j)); };
        tx.oninput = () => { L.text = tx.value; draw(); saveSoon(); };
        const r1 = document.createElement('div'); r1.className = 'crow';
        const size = sel(SIZE_NAMES.map(([n, v]) => [v, n]), (SIZE_NAMES.find(z => z[1] >= L.size) || SIZE_NAMES[3])[1], 'Text size');
        const style = sel([['classic', 'soft'], ['outline', 'outline'], ['box', 'box'], ['bar', 'bar']], L.style, 'Text style');
        const color = sel(Object.keys(COLORS).map(c => [c, c]), COLORS[L.color] ? L.color : 'white', 'Text colour');
        r1.append(size, style, color);
        const r2 = document.createElement('div'); r2.className = 'crow';
        const font = sel(Object.entries(FONTS).map(([k, f]) => [k, f.label]), L.font, 'Font');
        const align = sel([['left', 'left'], ['center', 'mid'], ['right', 'right']], L.align, 'Alignment');
        const rm = document.createElement('button'); rm.type = 'button'; rm.className = 'btn ghost'; rm.textContent = '×'; rm.title = 'Remove this text';
        r2.append(font, align, rm);
        const ch = () => {
          L.size = +size.value; L.style = style.value; L.color = color.value; L.font = font.value;
          if (align.value !== L.align) { L.align = align.value; L.x = L.align === 'left' ? 0.08 : L.align === 'right' ? 0.92 : 0.5; }
          draw(); saveSoon();
        };
        [size, style, color, font, align].forEach(x => { x.onchange = ch; x.onfocus = tx.onfocus; });
        rm.onclick = () => { sl.texts.splice(j, 1); active = 0; renderLayers(); draw(); saveSoon(); };
        box.append(tx, r1, r2); layersBox.appendChild(box);
      });
    };
    add.onclick = () => { sl.texts.push(layer({ text: 'new text', y: 0.5 })); active = sl.texts.length - 1; renderLayers(); draw(); saveSoon(); };
    redo.onclick = () => makePhoto(s, sl, cell, draw, true);
    renderLayers();
    return { cell, prev, draw, sl, renderLayers };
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
      caption: '', hashtags: '', slides: JSON.parse(JSON.stringify(fmt.slides)).map(f => ({ ...f, image: '' })),
    };
    const ui = showCard(s, true);
    ui.status('Writing the slides…');
    (async () => {
      try {
        const r = (await U.api('/api/ai', { prompt: rewritePrompt(fmt, v, n, { name: $('ssProduct').value.trim(), outfit: p.outfit, back: p.back, kind: p.kind }) })).result;
        (r.slides || []).slice(0, s.slides.length).forEach((x, i) => {
          if (x.scene) s.slides[i].scene = x.scene;
          const tx = Array.isArray(x.texts) ? x.texts : typeof x.text === 'string' ? [x.text] : [];
          tx.slice(0, s.slides[i].texts.length).forEach((t, j) => { if (typeof t === 'string') s.slides[i].texts[j].text = t; });
        });
        s.caption = r.caption || ''; s.hashtags = r.hashtags || '';
      } catch { s.rewriteFailed = true; }
      ui.card.querySelector('.cap').value = [s.caption, s.hashtags].filter(Boolean).join('\n\n');
      ui.cells.forEach(c => c.renderLayers());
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
    formats = (d.formats || []).map(normFormat); shows = d.slideshows || [];
    if (!selFmt || selFmt.starter) selFmt = trending[0] || formats[formats.length - 1] || STARTER;
    renderFormats(); renderEditor(); info2();
    $('shows').innerHTML = shows.length ? '' : '<div class="empty">Your slideshows appear here.</div>';
    shows.forEach(s => { const ui = showCard(s, true); ui.status(new Date(s.at).toLocaleDateString('en-GB')); });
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
  selFmt = trending[0] || STARTER; renderFormats(); renderEditor(); info2();
}
if (window.UGC) init(); else document.addEventListener('ugc-ready', init, { once: true });

// For testing the layouts without generating anything
window.UGC_SLIDES = { render, normFormat };
})();
