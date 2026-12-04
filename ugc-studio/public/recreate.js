// UGC Studio: recreate an uploaded video with AI.
// "copy": a new starting photo (your character + product, same shot) is animated with the video's exact moves (Kling Motion Control).
// "swap": the person in the original video is replaced by your character (Wan Animate Replace).
(() => {
const $ = id => document.getElementById(id);
let U, vid = null; // vid: { url, dur, w, h, size, frame }
let startPhoto = '';
const RATES = {
  'kling-2.6|720p': 12.6, 'kling-2.6|1080p': 20.2, 'kling-3.0|720p': 22.7, 'kling-3.0|1080p': 30.2,
  'wan-replace|480p': 6, 'wan-replace|580p': 9.5, 'wan-replace|720p': 12.5,
  'wan-edit|720p': 16, 'wan-edit|1080p': 24, 'happyhorse|720p': 56, 'happyhorse|1080p': 96, // happyhorse bills input + output seconds
};
// Seedance per-second credits: [no reference video, with reference video (billed on input + output seconds)]
const SEED = {
  'seedance-2-mini|480p': [3.8, 2.4], 'seedance-2-mini|720p': [8.2, 5], 'seedance-2-fast|480p': [11.7, 6.8], 'seedance-2-fast|720p': [24.8, 15],
  'seedance-2|480p': [19, 11.5], 'seedance-2|720p': [41, 25], 'seedance-2|1080p': [102, 62],
};
const LIMITS = { 'wan-edit': [2, 10], happyhorse: [3, 60], 'wan-replace': [3, 30], 'kling-2.6': [3, 30], 'kling-3.0': [3, 30] };
const QUALITIES = {
  talk: [['veo3_fast|720p', 'Veo Fast (60 credits per 8-second clip)'], ['veo3|720p', 'Veo Best quality (250 per clip)']],
  remake: [['seedance-2-mini|720p', 'Seedance 2.0 Mini · 720p (cheap, good)'], ['seedance-2-mini|480p', 'Seedance 2.0 Mini · 480p (cheapest)'], ['seedance-2-fast|720p', 'Seedance 2.0 Fast · 720p'], ['seedance-2|720p', 'Seedance 2.0 · 720p (best)'], ['seedance-2|1080p', 'Seedance 2.0 · 1080p']],
  copy: [['kling-2.6|720p', 'Kling 2.6 · 720p (cheapest)'], ['kling-2.6|1080p', 'Kling 2.6 · 1080p'], ['kling-3.0|720p', 'Kling 3.0 · 720p (best moves)'], ['kling-3.0|1080p', 'Kling 3.0 · 1080p']],
  product: [['wan-edit|720p', 'Wan 2.7 · 720p (videos up to 10 s)'], ['wan-edit|1080p', 'Wan 2.7 · 1080p (up to 10 s)'], ['happyhorse|720p', 'HappyHorse · 720p (up to 60 s, pricier)'], ['happyhorse|1080p', 'HappyHorse · 1080p (up to 60 s)']],
  swap: [['wan-replace|480p', 'Wan · 480p (cheapest)'], ['wan-replace|580p', 'Wan · 580p'], ['wan-replace|720p', 'Wan · 720p']],
};
const mode = () => document.querySelector('input[name=rcMode]:checked').value;

function fillQualities() {
  const q = $('rcQuality'); q.innerHTML = '';
  QUALITIES[mode()].forEach(([v, n]) => { const o = document.createElement('option'); o.value = v; o.textContent = n; q.appendChild(o); });
  $('rcStartBox').hidden = !['copy', 'talk'].includes(mode());
  $('rcTalkBox').hidden = mode() !== 'talk';
  $('rcRemakeBox').hidden = mode() !== 'remake';
  $('rcSwapNote').hidden = mode() !== 'swap';
  $('rcExtraBox').hidden = mode() !== 'product';
  info();
}
function remakeCost() {
  const [r, rv] = SEED[$('rcQuality').value] || [8.2, 5], d = +$('rcDur').value || 10;
  return Math.round($('rcUseVideo').checked && vid ? rv * (Math.min(15, vid.dur) + d) : r * d);
}
const tkClips = () => $('tkScript').value.split(/\n\s*\n/).map(x => x.trim()).filter(Boolean);
function info() {
  if (mode() === 'talk') {
    const clips = tkClips(), per = $('rcQuality').value.startsWith('veo3|') ? 250 : 60;
    const long = clips.filter(c => c.split(/\s+/).length > 26).length;
    $('tkLen').textContent = clips.length ? `${clips.length} clip${clips.length > 1 ? 's' : ''} · about ${clips.length * 8} s${long ? ` · ${long} clip${long > 1 ? 's are' : ' is'} too long (keep each under ~22 words)` : ''}` : 'one paragraph per clip, about 18–22 words each';
    const c = clips.length * per + (startPhoto ? 0 : 18);
    $('rcCost').textContent = clips.length ? `≈ ${c} credits (about £${(c * 0.0039).toFixed(2)}) for about ${clips.length * 8} s` : `≈ ${per} credits per 8-second clip`;
    $('rcWarn').textContent = clips.length > 6 ? 'Max 6 clips (48 s) per video.' : clips.length && !startPhoto ? 'Make a starting photo (2) and pick one.' : '';
    $('rcGo').disabled = !clips.length || !startPhoto || clips.length > 6;
    $('rcGo').textContent = !clips.length ? 'Write the script first' : !startPhoto ? 'Make a starting photo first' : '3 · Make talking video';
    return;
  }
  if (mode() === 'remake') {
    const c = remakeCost();
    $('rcCost').textContent = `≈ ${c} credits (about £${(c * 0.0039).toFixed(2)}) for a ${$('rcDur').value}-second video`;
    let warn = '';
    if (!U.refs().length) warn = 'Add product photos on the left (front, back and more) so Seedance copies your product.';
    if ($('rcUseVideo').checked && vid && vid.dur > 15) warn += (warn ? ' ' : '') + 'Your video is longer than 15 s, so only its first 15 seconds are given to Seedance.';
    $('rcWarn').textContent = warn;
    $('rcGo').disabled = !$('rcPrompt').value.trim() || ($('rcUseVideo').checked && !vid);
    $('rcGo').textContent = $('rcPrompt').value.trim() ? '2 · Make video' : 'Write the remake prompt first';
    return;
  }
  const eng = $('rcQuality').value.split('|')[0], [lo, hi] = LIMITS[eng] || [3, 30];
  const rate = RATES[$('rcQuality').value] || 12.6, secs = vid ? Math.min(hi, vid.dur) : 8;
  const start = mode() === 'copy' ? 18 : 0;
  $('rcCost').textContent = `≈ ${Math.round(secs * rate + start)} credits${vid ? '' : ' for an 8-second video'} (${rate} per second${start ? ' + 18 for the starting photo' : ''})`;
  let warn = '';
  if (vid && vid.dur < lo) warn = `The video must be at least ${lo} seconds long for this option.`;
  else if (vid && vid.dur > hi) warn = `This option takes videos up to ${hi} seconds: trim the video${eng === 'wan-edit' ? ', or choose HappyHorse (up to 60 s)' : ''}.`;
  else if (vid && mode() === 'swap' && vid.size > 10 * 1024 * 1024) warn = 'Swap mode only takes videos up to 10 MB: use “copies the moves”, or a smaller file.';
  if (mode() === 'swap' && !U.charUrl() && !startPhoto) warn += (warn ? ' ' : '') + 'Swap mode needs your character: pick a saved character on the left.';
  if (mode() === 'product' && !U.refs().length) warn += (warn ? ' ' : '') + 'Add a product photo on the left (or tap a trending product) so the AI knows what to swap in.';
  $('rcWarn').textContent = warn;
  const tooLong = vid && (vid.dur < lo || vid.dur > hi + 0.5) && mode() === 'product';
  $('rcGo').disabled = !vid || tooLong || (mode() === 'copy' && !startPhoto) || (mode() === 'swap' && !U.charUrl() && !startPhoto) || (mode() === 'product' && !U.refs().length);
  $('rcGo').textContent = mode() === 'copy' && !startPhoto ? 'Make a starting photo first' : 'Make video';
}

// Grab the first frame in the browser (works without ffmpeg on the server)
function firstFrame(file) {
  return new Promise((resolve, reject) => {
    const v = document.createElement('video'); v.muted = true; v.playsInline = true; v.preload = 'auto';
    v.src = URL.createObjectURL(file);
    v.onloadedmetadata = () => { v.currentTime = Math.min(0.2, v.duration / 2); };
    v.onseeked = () => {
      const c = document.createElement('canvas'); c.width = v.videoWidth; c.height = v.videoHeight;
      c.getContext('2d').drawImage(v, 0, 0);
      resolve({ dataUrl: c.toDataURL('image/jpeg', 0.9), dur: v.duration, w: v.videoWidth, h: v.videoHeight });
    };
    v.onerror = () => reject(new Error('This video format cannot be read: use MP4 or MOV'));
  });
}

async function onFile(file) {
  if (!file) return;
  if (!/^video\/(mp4|quicktime)$/.test(file.type)) return U.toast('Please upload an MP4 or MOV video');
  if (file.size > 100 * 1024 * 1024) return U.toast('Video is too big (max 100 MB)');
  $('rcDropTxt').textContent = 'Reading the video…';
  try {
    const fr = await firstFrame(file);
    $('rcPreview').src = URL.createObjectURL(file); $('rcPreview').hidden = false;
    $('rcDropTxt').textContent = 'Uploading…';
    const up = await fetch('/api/upload-video', { method: 'POST', headers: { 'Content-Type': file.type }, body: file });
    const j = await up.json(); if (!up.ok) throw new Error(j.error || 'Upload failed');
    const frame = (await U.api('/api/files', { dataUrl: fr.dataUrl })).url;
    vid = { url: j.url, dur: fr.dur, w: fr.w, h: fr.h, size: file.size, frame };
    $('rcDur').value = String(Math.min(15, Math.max(4, Math.round(fr.dur))));
    startPhoto = ''; $('rcStarts').innerHTML = '';
    $('rcDropTxt').textContent = `${file.name} · ${fr.dur.toFixed(1)} s · ${(file.size / 1048576).toFixed(1)} MB. Tap to change.`;
  } catch (e) { vid = null; $('rcDropTxt').textContent = 'Upload failed: ' + e.message; }
  info();
}

function startPrompt(nProd, hasChar) {
  const p = U.product();
  const prodRef = nProd ? (nProd > 1 ? `reference photos 2 to ${nProd + 1}` : 'the second reference photo') : '';
  return [
    'Recreate the shot in the first reference photo as a new, real-looking vertical phone photo: the same framing, camera angle, distance, pose and body position, the same kind of setting and lighting, but a slightly different room and props so it is clearly a new photo.',
    hasChar ? 'The person must be exactly the woman in the last reference photo: identical face, hair, skin tone and body shape.' : `The person is ${p.creator}.`,
    p.kind === 'clothing'
      ? `She is wearing ${p.outfit}${nProd ? `, exactly matching the clothing in ${prodRef}: same colours, fabric, cut and details` : ''}. Do not add design details that are not there.`
      : `In place of whatever product the person in the first photo shows, she holds or shows ${p.outfit}${nProd ? `, exactly matching the product in ${prodRef}: same shape, colours, packaging, label and logo text` : ''}, in the same way and at a realistic size.`,
    nProd > 1 && U.hasBack && U.hasBack() ? 'The last of the product reference photos shows the BACK of the product: use it only for how the back looks.' : '',
    'If the first photo is a mirror selfie, her phone is held directly in front of her face and completely covers it (eyes, nose and mouth hidden), even if the reference photos show her face.',
    'Natural light and real textures, not airbrushed. No text, captions, stickers, interface elements, watermarks or other brand logos.',
    'One single photo: not a collage, grid or split screen. If a reference photo shows several colours or versions of the product, use only the one described. Nobody else in the photo wears the product or any of its other colour versions; other people wear ordinary, different clothes.',
  ].join(' ');
}

// Talking video: the AI listens and rewrites the script in UK English for your product
let tkShot = '', tkExpr = '';
async function writeTalk() {
  if (!vid) return U.toast('Upload a video first');
  const p = U.product(); if (!p.outfit) return U.toast('Pick or describe the product on the left first');
  const b = $('tkWrite'); b.disabled = true; b.textContent = 'Listening to the video… ~30–60 s';
  const n = +$('tkLenSel').value;
  const ask = `Watch and listen to this TikTok talking-to-camera video. I will remake it with a different woman speaking with a British accent, to promote my product: ${p.outfit}.
1. Transcribe exactly what she says.
2. Rewrite it as my script for a SHORT version of about ${n * 8} seconds, split into exactly ${n} clip${n > 1 ? 's' : ''} of about 8 seconds each (18 to 22 words per clip, each clip ending at a natural pause). Keep the strongest hook first, the same story and emotion condensed, in natural casual UK English (British words and spelling, e.g. "honestly", "proper", "spots", "moisturiser", "mum"), first person, naturally recommending my product where she talks about hers. Keep the fillers and little pauses that make it sound real (like, honestly..., I'm not even joking). Never mention celebrities or real people by name. Remove lines that only make sense with pictures or cutaways ("this was my skin", "look at this") or reword them so they work in one continuous talking shot. No exact prices, no medical claims, no invented reviews or results. The last clip ends with a soft line pointing to the orange basket.
3. Describe the shot (framing, camera angle, setting, lighting) and her expressions and gestures.
Return JSON only, no markdown: {"clips": ["clip 1 words", "clip 2 words"], "shot": "...", "expressions": "..."}`;
  try {
    const r = (await U.api('/api/ai', { prompt: ask, imageUrls: [vid.url] })).result;
    const clips = Array.isArray(r && r.clips) ? r.clips : r && r.script ? [r.script] : [];
    if (!clips.length) throw new Error('The AI did not return a script');
    $('tkScript').value = clips.map(c => String(c).trim()).join('\n\n'); tkShot = r.shot || ''; tkExpr = r.expressions || '';
  } catch (e) { U.toast('Could not write the script: ' + e.message); }
  b.disabled = false; b.textContent = '1 · Write the UK script again'; info();
}
function talkStartPrompt(hasChar) {
  return [
    'Recreate the shot in the first reference photo as a new, real-looking vertical phone selfie: the same framing, camera angle and distance, the same pose and head position, the same kind of setting and lighting, but a slightly different room so it is clearly a new video.',
    hasChar ? 'The woman must be exactly the woman in the last reference photo: identical face, hair, skin tone and body.' : `The woman is a clearly different person from the one in the first photo: ${U.product().creator}.`,
    'She looks into the camera with a relaxed, natural expression, lips slightly parted as if mid-sentence, face clearly visible and well lit so it can be animated.',
    'Real casual phone photo, natural skin texture, not airbrushed, everything in focus. No text, captions, stickers or watermarks.',
  ].join(' ');
}
async function makeTalk() {
  const model = $('rcQuality').value.split('|')[0], clips = tkClips(), accent = $('tkAccent').value;
  const el = U.card($('rcVideos'), `Making ${clips.length} clip${clips.length > 1 ? 's' : ''}… usually 2–10 min`);
  el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  $('rcGo').disabled = true; setTimeout(info, 4000);
  const label = t => { const s = el.querySelector('.media span'); if (s) s.textContent = t; };
  const prompt = (line, i) => [
    'Real casual TikTok selfie video filmed on her phone\'s front camera, handheld with slight natural shake, ordinary room light, everything in focus.',
    `The young woman in the image, about 25, talks straight to the camera like she's FaceTiming her best mate${i ? ', carrying on the same story' : ''}. ${tkExpr || 'Expressive face, little head tilts and natural hand gestures.'}`,
    `She speaks in ${accent}, a bit fast, with natural breaths, little pauses and maybe a small laugh, not polished, not like a voice actor: "${line.replace(/"/g, "'")}"`,
    'Only her voice and soft room sound, no music, no subtitles, no text on screen. Her face, hair, clothes and the room stay exactly as in the image. She has exactly two arms and two hands.',
  ].join(' ');
  try {
    let done = 0;
    const urls = await Promise.all(clips.map(async (line, i) => {
      for (let attempt = 1; ; attempt++) {
        try {
          const { taskId } = await U.api('/api/video', { prompt: prompt(line, i), imageUrl: startPhoto, model });
          const url = await U.poll('video', taskId, 10000);
          const r = await U.keep('video', url, startPhoto);
          label(`${++done} of ${clips.length} clips ready…`);
          return r.url;
        } catch (e) { if (attempt === 1 && /audio/i.test(e.message)) continue; throw e; }
      }
    }));
    let final = { url: urls[0], id: '' };
    if (urls.length > 1) { label('Joining the clips…'); final = await U.api('/api/concat', { urls }); }
    U.showVideo(el, final.url, startPhoto, final.id); U.credits();
  } catch (e) { U.fail(el, e.message); }
}

async function makeStart() {
  if (!vid) return U.toast('Upload a video first');
  const p = U.product(); if (!p.outfit) return U.toast('Pick or describe the product on the left first');
  const prods = U.refs(), char = U.charUrl();
  const el = U.card($('rcStarts'), 'Making starting photo… ~30s');
  $('rcStartGo').disabled = true; setTimeout(() => $('rcStartGo').disabled = false, 3000);
  try {
    const talk = mode() === 'talk';
    const { taskId } = await U.api('/api/image', talk
      ? { prompt: talkStartPrompt(!!char), imageUrls: [vid.frame, ...(char ? [char] : [])] }
      : { prompt: startPrompt(prods.length, !!char), imageUrls: [vid.frame, ...prods, ...(char ? [char] : [])] });
    const url = (await U.keep('photo', await U.poll('image', taskId, 4000))).url;
    const m = el.querySelector('.media'); m.innerHTML = ''; const img = document.createElement('img'); img.src = url; img.alt = 'Starting photo'; m.appendChild(img);
    const acts = el.querySelector('.acts'); acts.innerHTML = '';
    const use = document.createElement('button'); use.className = 'btn'; use.type = 'button'; use.textContent = 'Use this';
    use.onclick = () => { startPhoto = url; $('rcStarts').querySelectorAll('.item').forEach(x => x.classList.toggle('picked', x === el)); info(); };
    acts.append(use); use.click(); U.credits();
  } catch (e) { U.fail(el, e.message); }
}

// The AI watches the uploaded video and writes a timestamped Seedance prompt for your product
async function writeRemake() {
  if (!vid) return U.toast('Upload a video first');
  const p = U.product(); if (!p.outfit) return U.toast('Pick or describe the product on the left first');
  const useChar = $('rcRefs').value === 'prod+char' && U.charUrl();
  const b = $('rcWrite'); b.disabled = true; b.textContent = 'Watching the video… ~30–60 s';
  const ask = `Watch this TikTok Shop video. I want to recreate it with the AI video model Seedance 2.0 for my own product: ${p.outfit}${p.back ? ' (the back of it: ' + p.back + ')' : ''}. ${p.kind === 'clothing' ? 'It is clothing that is worn.' : 'It is a product that is held, used or shown, not worn.'} Seedance will get reference images of the product${useChar ? ' and a reference image of the woman to use' : ''}.
Write ONE prompt that recreates this exact video: the same shots in the same order, the same camera positions, angles and moves, the same actions and timing, ${$('rcScene').value.trim() ? 'but set in a NEW place: ' + $('rcScene').value.trim() + ' (with lighting to match it), and the same mood and energy,' : 'the same kind of setting, lighting and mood, and the same energy,'} but with my product instead of theirs${p.kind === 'clothing' ? ' (she wears it)' : ''}. ${useChar ? 'The person must be described as "the woman in the LAST reference image" (copy her face, hair and body exactly). Also say clearly that any model or person shown in the other reference images must be ignored, because those images only show the product.' : 'Describe the person generically (never a real person\'s identity), and say that any model or person shown in the reference images must be ignored, because those images only show the product.'} Refer to the product as "the ${p.kind === 'clothing' ? 'outfit' : 'product'} from the first reference image${U.refs().length > 1 ? 's' : ''}" and describe it clearly once so its details are copied. ${$('rcHideFace').checked ? 'Her face must never be clearly visible: she holds her phone in front of it or faces away in every shot. ' : ''}If the original video shows no person (only hands, or just the product), keep it that way: hands only or no person, and do not use the woman reference. Match the real size of my product (e.g. a perfume bottle fits in a hand). ${$('rcScene').value.trim() ? 'The setting MUST be the new place, not the original room: it must look clearly different from the original (a different kind of room, different floor, walls, furniture and layout), with the camera path adapted to fit the new room. Describe the new place\'s furniture, walls, light and clutter in detail in every shot, and never mention anything from the original room or its layout. ' : ''}The product in the original video looks different from mine and must never appear: in EVERY shot, name my product with its colour and key look (for example "the white robot vacuum"), so it stays identical from the first frame to the last. Keep the whole video at most 15 seconds, compressing the timing if needed, and give timestamps for every shot (e.g. 0-2s: ...). Vertical 9:16. REALISM IS THE PRIORITY: it must look like ordinary footage filmed on an iPhone by a normal person, exactly like the original: handheld and slightly shaky, imperfect framing, the camera loosely following the action, auto exposure, the ordinary existing light of the room, real lived-in surroundings that are not staged, everything in focus. Describe the camera as an amateur handheld phone. Never use words like cinematic, bokeh, shallow depth of field, dramatic, glowing, stunning, beautiful, perfect or professional, and never describe colour grading, lens effects, slow motion or smooth gimbal moves. No on-screen text, captions, logos or watermarks.${$('rcAudio').checked ? ' Describe the sound too (voice lines in casual UK English if the original has speech, or natural ambience).' : ' No speech.'} Keep it under 2500 characters.
The first attachment is the video; any other attachments are photos of MY product. Compare them: does the product in the video look clearly different from mine (a different colour, shape or design)?
Return JSON only, no markdown: {"duration": whole seconds between 4 and 15, "different_product": true or false, "difference": "short reason, e.g. theirs is black, mine is white", "prompt": "..."}`;
  try {
    const r = (await U.api('/api/ai', { prompt: ask, imageUrls: [vid.url, ...U.refs().slice(0, 4)] })).result;
    if (!r || !r.prompt) throw new Error('The AI did not return a prompt');
    $('rcPrompt').value = r.prompt;
    const d = Math.min(15, Math.max(4, Math.round(+r.duration || Math.min(15, vid.dur))));
    $('rcDur').value = String(d);
    // The original video would make Seedance copy their product too, so don't send it when the products look different
    if (r.different_product === true && $('rcUseVideo').checked) {
      $('rcUseVideo').checked = false;
      U.toast(`Unticked “Also give Seedance the original video”: the product in it looks different from yours${r.difference ? ' (' + r.difference + ')' : ''}, and Seedance would copy it.`);
    }
    $('rcProdNote').textContent = r.different_product === true
      ? `The product in the original looks different from yours${r.difference ? ' (' + r.difference + ')' : ''}, so the original video isn't sent: the prompt alone describes every shot. Tick it again only if you accept the risk of their product appearing.`
      : r.different_product === false ? 'Your product looks like the one in the video, so sending the original video is safe and makes it look more real.' : '';
  } catch (e) { U.toast('Could not write the prompt: ' + e.message); }
  b.disabled = false; b.textContent = '1 · Write the remake prompt again'; info();
}
// Appended to every remake so Seedance keeps the amateur phone look
const SAME = ' The product looks exactly the same in every single frame, from the very first frame to the last: the same colour, shape, size and details as in the reference images. Never show the product from the reference video, not even for a moment.';
const REAL = ' Style: raw, unedited iPhone footage filmed handheld by an ordinary person; slight natural camera shake and imperfect framing; flat, ordinary indoor or daylight lighting; realistic textures and real-world clutter; everything in sharp focus with no background blur; the product at its true real-life size with realistic materials, no glow or CGI look. Not cinematic, not an advert, no colour grading, no lens flares, no slow motion.';
async function makeRemake() {
  const [model, resolution] = $('rcQuality').value.split('|');
  const useChar = $('rcRefs').value === 'prod+char' && U.charUrl();
  const images = [...U.refs(), ...(useChar ? [U.charUrl()] : [])];
  const el = U.card($('rcVideos'), 'AI remake in progress… usually 3–20 min, you can leave this page open');
  el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  $('rcGo').disabled = true; setTimeout(info, 4000);
  try {
    const { taskId } = await U.api('/api/seedance', { prompt: $('rcPrompt').value.trim() + ($('rcPrompt').value.includes('raw, unedited iPhone') ? '' : REAL) + (images.length ? SAME : '') + ($('rcUseVideo').checked && $('rcScene').value.trim() ? ' The reference video is ONLY for the camera movement, timing and how the product moves; do NOT copy its room, layout, background, furniture, floor, curtains or lighting. The setting is a clearly different place: ' + $('rcScene').value.trim() + '.' : ''), images, video: $('rcUseVideo').checked ? vid.url : '', model, resolution, duration: +$('rcDur').value, audio: $('rcAudio').checked });
    const url = await U.poll('image', taskId, 20000);
    const r = await U.keep('video', url, images[0] || '');
    U.showVideo(el, r.url, images[0] || '', r.id); U.credits();
  } catch (e) { U.fail(el, e.message); }
}

async function makeVideo() {
  if (mode() === 'remake') return makeRemake();
  if (mode() === 'talk') return makeTalk();
  if (!vid) return;
  const [engine, quality] = $('rcQuality').value.split('|');
  const p = U.product();
  const image = mode() === 'copy' ? startPhoto : mode() === 'product' ? U.refs()[0] : (startPhoto || U.charUrl());
  const extra = $('rcExtra').value.trim();
  const prompt = mode() === 'product'
    ? `Replace the main product shown in the video with the exact product in the reference image: ${p.outfit}. It must match the reference exactly: same shape, colours, materials, packaging, label and logo text, at a realistic size, held and moved in exactly the same way as the original product. Keep everything else the same: hands, people, movements, camera motion, timing, background and lighting.${extra ? ' Also: ' + extra + '.' : ''} Do not add any text, captions or watermarks.`
    : mode() === 'copy'
    ? `A woman ${p.kind === 'clothing' ? 'wearing ' + p.outfit : 'showing ' + p.outfit}, copying the movements and timing of the reference video naturally, like a real phone video. Keep her face, clothes and the product exactly as in the photo. She has exactly two arms and two hands at all times; no extra or duplicated limbs.`
    : '';
  const el = U.card($('rcVideos'), 'Making video… usually 5–25 min (kie.ai sometimes queues), you can leave this page open');
  el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  $('rcGo').disabled = true; setTimeout(info, 4000);
  try {
    const { taskId } = await U.api('/api/motion', { video: vid.url, image, prompt, engine, quality });
    const url = await U.poll('image', taskId, 20000); // up to ~50 min: some models queue for 20+ min
    const r = await U.keep('video', url, image);
    U.showVideo(el, r.url, image, r.id); U.credits();
  } catch (e) {
    let msg = e.message;
    if (/no valid character|character.*detect|no (person|human|face)/i.test(msg))
      msg = 'No person was found in your video. “Copies the moves” and “Swap the person” need someone whose head, shoulders and body are visible. For product-only or hands-only videos, choose “Swap the product”. (Failed videos are not charged.)';
    U.fail(el, msg);
  }
}

function init() {
  U = window.UGC;
  $('rcDrop').onclick = () => $('rcFile').click();
  $('rcDrop').onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); $('rcFile').click(); } };
  $('rcFile').onchange = () => { const f = $('rcFile').files[0]; $('rcFile').value = ''; onFile(f); };
  document.querySelectorAll('input[name=rcMode]').forEach(r => r.onchange = fillQualities);
  $('rcQuality').onchange = info;
  $('rcStartGo').onclick = makeStart;
  $('rcGo').onclick = makeVideo;
  $('rcWrite').onclick = writeRemake;
  $('tkWrite').onclick = writeTalk;
  $('tkScript').addEventListener('input', info);
  $('tkLenSel').addEventListener('change', info);
  [['Ordinary living room', 'an ordinary, slightly messy UK living room with a fabric sofa, a TV on a unit, a rug and everyday clutter, normal ceiling light'],
   ['Living room at Christmas', 'an ordinary lived-in UK living room at Christmas: a real, slightly uneven Christmas tree with mismatched lights, cards on the shelf, a sofa with throws, normal ceiling light, everyday clutter'],
   ['Kitchen', 'an ordinary home kitchen with a worktop, kettle, toaster and a few things lying around, plain ceiling light'],
   ['Kids bedroom', 'a real child\'s bedroom with a single bed, toys on the floor, a wardrobe and posters, normal room light'],
   ['Hallway', 'a narrow UK house hallway with coats on hooks, shoes on the floor and a radiator, plain light'],
   ['Garden', 'a small UK back garden on a grey day with a fence, patio slabs and a few plants']].forEach(([n, v]) => {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'chip'; b.textContent = n;
    b.onclick = () => { $('rcScene').value = v; }; $('rcSceneChips').appendChild(b);
  });
  for (let d = 4; d <= 15; d++) { const o = document.createElement('option'); o.value = d; o.textContent = d + ' s'; $('rcDur').appendChild(o); }
  $('rcDur').value = '10';
  ['rcDur', 'rcUseVideo', 'rcAudio', 'rcRefs'].forEach(id => $(id).addEventListener('change', info));
  $('rcPrompt').addEventListener('input', info);
  document.addEventListener('ugc-loaded', info);
  new MutationObserver(info).observe($('thumbs'), { childList: true }); // product photos added or removed
  document.querySelector('.tabs [data-tab=recreate]').addEventListener('click', info);
  fillQualities();
}
if (window.UGC) init(); else document.addEventListener('ugc-ready', init, { once: true });
})();
