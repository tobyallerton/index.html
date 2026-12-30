#!/usr/bin/env python3
"""Make vertical 3D product shorts on your own computer. No Claude, no credits.

  video new my-product         start a new video (makes a folder to fill in)
  video voice my-product       print the text to paste into ElevenLabs
  video check my-product       check the script file for mistakes
  video preview my-product     quick small version to see if you like it
  video make my-product        full HD: captioned.mp4 and clean.mp4
  video scenes                 list the scenes you can use
"""
import argparse, base64, difflib, functools, hashlib, http.server, json, os, re, shutil, subprocess, sys, threading, time
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

HERE = Path(__file__).resolve().parent
SCENE, PROJECTS = HERE / 'scene', HERE / 'projects'
SCENES = {
    'sofa': ('she lies face down on the sofa', ''),
    'phone': ('a phone with a big number on it, sofa behind', 'big text | small text | bottom line'),
    'question': ('the phone flatlines and asks a question', 'question | left button | right button'),
    'alert': ('the phone goes red with a warning', 'big text | small text'),
    'fridge': ('she walks to the fridge', ''),
    'forgot': ('she walks off, stops, remembers, goes back', ''),
    'rain': ('a dark wet street, her umbrella blows away', ''),
    'card': ('a membership card with a cobweb on it', 'title | line | big line | small line'),
    'tin': ('the card drops into a charity tin', 'title | small text'),
    'washing': ('an old treadmill buried in washing', ''),
    'plug': ('the same washing pile, with its plug in front', ''),
    'van': ('a delivery van drives off while she runs', 'words on the van'),
    'pants': ('she holds up spotty boxers', ''),
    'oops': ('a clothes horse collapses', ''),
    'product': ('YOUR PRODUCT: big reveal', ''),
    'spin': ('YOUR PRODUCT: turns round', ''),
    'close': ('YOUR PRODUCT: close-up', 'top, middle or bottom'),
    'fact': ('YOUR PRODUCT: with a big orange label', 'big text | small text'),
    'show': ('YOUR PRODUCT: she stands proudly next to it', ''),
    'walk': ('built-in UMAY treadmill only: she walks on it', 'speed, such as 3.0'),
    'fold': ('built-in UMAY treadmill only: it folds away', ''),
}
TEMPLATE = '''# 1. Your product: a photo (.png or .jpg, plain white background works best) or a 3D model (.glb) in this folder
product: product.png
# 2. How tall it really is, in metres (a mug is 0.1, an air fryer 0.35, a bike 1.1)
height: 0.35
# 3. Words the captions should spell differently from the voice. Remove the # to use it.
# caption: You-may = UMAY

# 4. The video. One line per scene:  [scene | words on screen]  what the voice says
#    See all the scenes with:  video scenes

[phone | 312 | steps | Goal: 10,000]  [deadpan] Write your funny problem here.
[sofa]  Say something everyone recognises.
[product]  So, try this one.
[close]  Say what it does.
[fact | 20 min | start to finish]  Say one true fact from the listing.
[show]  Finish with a joke.
'''
SR = 44100


def stop(msg):
    raise SystemExit('\nSTOPPED: ' + msg + '\n')


def need(mod, pip):
    try:
        return __import__(mod)
    except ImportError:
        stop(f'"{pip}" is not installed. Run:  {Path(sys.executable).name} -m pip install -r requirements.txt')


def ffmpeg():
    if os.environ.get('FFMPEG'):
        return os.environ['FFMPEG']
    return need('imageio_ffmpeg', 'imageio-ffmpeg').get_ffmpeg_exe()


def run_ff(args, cwd=None):
    r = subprocess.run([ffmpeg(), '-v', 'error', '-y'] + args, cwd=cwd, capture_output=True, stdin=subprocess.DEVNULL)
    if r.returncode:
        stop('ffmpeg failed: ' + r.stderr.decode(errors='replace')[-600:])
    return r.stdout


def folder(name):
    p = Path(name)
    p = p if p.is_dir() else PROJECTS / name
    if not (p / 'script.txt').exists():
        stop(f'I can\'t find {p / "script.txt"}. Start with:  video new {Path(name).name}')
    return p.resolve()


# ------------------------------------------------------------------ script file
def read_script(p):
    cfg, captions, lines = {'product': '', 'height': '0.35', 'turn': '0'}, [], []
    for n, raw in enumerate((p / 'script.txt').read_text(encoding='utf-8-sig').splitlines(), 1):
        s = raw.strip()
        if not s or s.startswith('#'):
            continue
        m = re.match(r'\[([^\]]+)\]\s*(.*)$', s)
        if m:
            parts = [x.strip() for x in m[1].split('|')]
            scene = parts[0].lower()
            if scene not in SCENES:
                near = difflib.get_close_matches(scene, SCENES, 1)
                stop(f'script.txt line {n}: there is no scene called "{parts[0]}".' + (f' Did you mean "{near[0]}"?' if near else '') + '\nEvery line must start with a scene, such as [product].')
            said = re.sub(r'\s+', ' ', re.sub(r'\[[^\]]*\]', ' ', m[2])).strip()
            if not re.search(r'\w', said):
                stop(f'script.txt line {n}: [{parts[0]}] has no words after it, so I can\'t tell how long it lasts.')
            lines.append({'shot': scene, 'args': parts[1:], 'said': said, 'voice': m[2].strip(), 'line': n})
            continue
        m = re.match(r'(\w+)\s*:\s*(.+)$', s)
        if m and m[1].lower() == 'caption' and '=' in m[2]:
            captions.append([x.strip() for x in m[2].split('=', 1)])
        elif m and m[1].lower() in cfg:
            cfg[m[1].lower()] = m[2].strip()
        else:
            stop(f'script.txt line {n}: I don\'t understand "{s[:50]}". Every line must start with a scene, such as [product].')
    if not lines:
        stop('script.txt has no scenes in it yet.')
    try:
        cfg['height'], cfg['turn'] = float(cfg['height']), float(cfg['turn'])
    except ValueError:
        stop('height must be a number in metres, such as 0.35')
    if not .02 <= cfg['height'] <= 2.4:
        stop('height must be in metres, between 0.02 and 2.4 (35 cm is 0.35)')
    src = cfg['product']
    if src != 'umay-treadmill':
        if not re.search(r'\.(glb|png|jpe?g|webp)$', src, re.I):
            stop('product must be a .png, .jpg, .webp or .glb file')
        if not (p / src).exists():
            stop(f'I can\'t find your product file: {p / src}')
    return cfg, captions, lines


# ------------------------------------------------------------------ voice
def tighten(src, out):
    """Shorten pauses and breaths to about 0.2 s without touching the words."""
    np = need('numpy', 'numpy')
    x = np.frombuffer(run_ff(['-i', str(src), '-ac', '1', '-ar', str(SR), '-f', 's16le', '-']), np.int16).astype('float32') / 32768
    if len(x) < SR:
        stop('the voiceover is shorter than one second')
    h, w = SR // 100, SR // 50
    db = np.array([20 * np.log10(np.sqrt((x[i:i + w] ** 2).mean()) + 1e-7) for i in range(0, len(x) - w, h)])
    quiet = db < np.percentile(db, 90) - 31
    cuts, i, n = [], 0, len(quiet)
    while i < n:
        j = i
        while j < n and quiet[j] == quiet[i]:
            j += 1
        if quiet[i]:
            a, b = i * .01 + .01, j * .01
            if i == 0:
                cuts += [(0, b - .06)] if b > .1 else []
            elif j == n:
                cuts += [(a + .35, len(x) / SR)] if len(x) / SR - a > .36 else []
            elif b - a > .2:
                cuts.append((a + .09, b - .09))
        i = j
    parts, p, f = [], 0, int(.01 * SR)
    for a, b in cuts + [(len(x) / SR, 0)]:
        s = x[int(p * SR):int(a * SR)].copy()
        if len(s) > 2 * f:
            s[:f] *= np.linspace(0, 1, f)
            s[-f:] *= np.linspace(1, 0, f)
            parts.append(s)
        p = b
    y = np.concatenate(parts)
    import wave
    with wave.open(str(out), 'wb') as f:
        f.setnchannels(1), f.setsampwidth(2), f.setframerate(SR)
        f.writeframes((np.clip(y, -1, 1) * 32767).astype('<i2').tobytes())
    print(f'  voice: {len(x) / SR:.1f}s -> {len(y) / SR:.1f}s after shortening the pauses')
    return len(y) / SR


def listen(wav):
    """Word timings from Whisper, on this computer. The first run downloads the free model."""
    os.environ.setdefault('HF_HUB_DISABLE_XET', '1')
    np, fw = need('numpy', 'numpy'), need('faster_whisper', 'faster-whisper')
    pcm = np.frombuffer(run_ff(['-i', str(wav), '-ac', '1', '-ar', '16000', '-f', 's16le', '-']), np.int16).astype('float32') / 32768
    print('  listening for the timing of each word (the first time downloads about 500 MB)...', flush=True)
    seg, _ = fw.WhisperModel('small.en', device='cpu', compute_type='int8').transcribe(pcm, word_timestamps=True, beam_size=5)
    return [[float(w.start), float(w.end), w.word.strip()] for s in seg for w in s.words]


def norm(w):
    return re.sub(r'[^a-z0-9]', '', w.lower())


def align(lines, heard, dur):
    """Give every word of the script a time, using the words that were heard."""
    words = [(i, w) for i, l in enumerate(lines) for w in l['said'].split() if norm(w)]
    a, b = [norm(w) for _, w in words], [norm(w[2]) for w in heard]
    t, hit = [None] * len(words), 0
    for k in difflib.SequenceMatcher(None, a, b, autojunk=False).get_matching_blocks():
        for j in range(k.size):
            t[k.a + j] = heard[k.b + j][:2]
            hit += 1
    score = hit / len(words)
    if score < .6:
        stop(f'only {score:.0%} of the script matches the voiceover. Is voice.mp3 the right recording for this script.txt?')
    i = 0
    while i < len(t):                                    # share out the time of unmatched words
        if t[i]:
            i += 1
            continue
        j = i
        while j < len(t) and not t[j]:
            j += 1
        p, q = (t[i - 1][1] if i else 0), (t[j][0] if j < len(t) else dur)
        q = max(q, p + .05 * (j - i))
        for k in range(i, j):
            t[k] = [p + (q - p) * (k - i) / (j - i), p + (q - p) * (k - i + 1) / (j - i)]
        i = j
    print(f'  {score:.0%} of the script words matched the voiceover')
    return [[t[k][0], t[k][1], words[k][1], words[k][0]] for k in range(len(words))]


def shots(lines, W, dur, fps):
    start = [next(w[0] for w in W if w[3] == i) for i in range(len(lines))]
    start[0] = 0
    start = [round(max(0, s - (.07 if i else 0)) * fps) / fps for i, s in enumerate(start)]
    for i in range(1, len(start)):
        start[i] = max(start[i], start[i - 1] + 2 / fps)
    out = []
    for i, l in enumerate(lines):
        b = start[i + 1] if i + 1 < len(start) else max(dur, start[i] + .1)
        if b - start[i] < .7:
            print(f'  note: line {l["line"]} [{l["shot"]}] is only {b - start[i]:.1f}s long, so it may flash by')
        out.append({'shot': l['shot'], 'args': l['args'], 'a': start[i], 'b': b})
    return out


# keep captions clear of the words on screen: scene -> height on a 1920-tall frame
CAP_Y = {'question': 860, 'tin': 290, 'plug': 880, 'alert': 1660, 'phone': 1640}


WEAK = set("a an the to of for in on at by with and or but so if my your our his her their its this that is are was it's i you we they he she".split())


def split_phrase(ws):
    """Cut one phrase into captions of up to 4 words, not ending on words like "the"."""
    n, best = len(ws), [(0, 0)]
    for j in range(1, n + 1):
        opt = []
        for i in range(max(0, j - 4), j):
            size, cost = len(' '.join(w[2] for w in ws[i:j])), best[i][0] + 3
            if size > 21 and j - i > 1:
                continue
            cost += 5 if j - i == 1 and n > 1 else 0
            cost += 4 if j < n and re.sub(r"[^a-z']", '', ws[j - 1][2].lower()) in WEAK else 0
            cost += abs(size - 14) * .1
            opt.append((cost, i))
        best.append(min(opt))
    out, j = [], n
    while j:
        i = best[j][1]
        out.append(ws[i:j])
        j = i
    return out[::-1]


def captions(lines, W, swaps, dur, out):
    C, cur = [], []
    for k, w in enumerate(W):
        cur.append(w)
        if k + 1 == len(W) or W[k + 1][3] != w[3] or re.search(r'[.,?!:;…]["\')]*$', w[2]):
            C += [[c[0][0], c[-1][1], ' '.join(x[2] for x in c), c[0][3]] for c in split_phrase(cur)]
            cur = []
    for k, c in enumerate(C):
        n = C[k + 1][0] if k + 1 < len(C) else dur
        c[1] = n if n - c[1] < .6 else c[1] + .25
        for a, b in swaps:
            c[2] = re.sub(re.escape(a), lambda _: b, c[2], flags=re.I)
        c[2] = c[2].rstrip(',')
    g = lambda t: '%d:%02d:%05.2f' % (t // 3600, t // 60 % 60, int(t % 60 * 100) / 100)
    pos = lambda c: (lambda y: f'\\an5\\pos(540,{y})' if y else '')(CAP_Y.get(lines[c[3]]['shot']))
    out.write_text('[Script Info]\nScriptType: v4.00+\nPlayResX: 1080\nPlayResY: 1920\nScaledBorderAndShadow: yes\n[V4+ Styles]\nFormat: Name,Fontname,Fontsize,PrimaryColour,OutlineColour,BackColour,Bold,BorderStyle,Outline,Shadow,Alignment,MarginL,MarginR,MarginV\nStyle: D,Inter ExtraBold,94,&H00FFFFFF,&H00101010,&H90000000,0,1,7,2,2,90,130,440\n[Events]\nFormat: Layer,Start,End,Style,Text\n'
                   + ''.join(f'Dialogue: 0,{g(a)},{g(b)},D,{{{pos(c)}\\fscx88\\fscy88\\t(0,90,\\fscx100\\fscy100)}}{t}\n' for c in C for a, b, t in [(c[0], c[1], c[2].replace("{", "(").replace("}", ")"))]), encoding='utf-8')
    return C


# ------------------------------------------------------------------ product photo
def cut_out(src, dst):
    """Remove a plain light background and trim. Photos that are already cut out are only trimmed."""
    need('PIL', 'pillow')
    from PIL import Image, ImageDraw, ImageFilter
    im = Image.open(src).convert('RGBA')
    im.thumbnail((1600, 1600))
    if im.getchannel('A').getextrema()[0] > 200:
        rgb = Image.new('RGB', (im.width + 2, im.height + 2), im.convert('RGB').getpixel((0, 0)))
        rgb.paste(im.convert('RGB'), (1, 1))
        edge = [im.getpixel(q)[:3] for q in ((0, 0), (im.width - 1, 0), (0, im.height - 1), (im.width - 1, im.height - 1))]
        if max(max(e[c] for e in edge) - min(e[c] for e in edge) for c in range(3)) > 40:
            print('  note: this photo has no plain background, so it will look like a rectangle. A cut-out PNG looks much better.')
        else:
            key = (255, 0, 254)
            ImageDraw.floodfill(rgb, (0, 0), key, thresh=34)
            mask = Image.new('L', rgb.size, 255)
            mask.putdata([0 if q == key else 255 for q in (rgb.get_flattened_data() if hasattr(rgb, 'get_flattened_data') else rgb.getdata())])
            mask = mask.crop((1, 1, im.width + 1, im.height + 1)).filter(ImageFilter.MinFilter(3))
            im.putalpha(mask)
    box = im.getchannel('A').point(lambda v: 255 if v > 127 else 0).getbbox()
    if not box or (box[2] - box[0]) * (box[3] - box[1]) < 400:
        stop('I couldn\'t find the product in that photo. Try a cut-out PNG with a see-through background.')
    im.crop(box).save(dst)


# ------------------------------------------------------------------ pictures
def serve(work, project):
    class H(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a):
            pass

        def translate_path(self, path):
            from urllib.parse import unquote, urlsplit
            q = unquote(urlsplit(path).path).lstrip('/')
            base = SCENE
            if q == 'config.json':
                base = work
            elif q.startswith('project/'):
                q = q[8:]
                base = work if (work / q).exists() else project
            f = (base / q).resolve()
            return str(f if f == base.resolve() or base.resolve() in f.parents else SCENE / 'missing')
    H.extensions_map = {**H.extensions_map, '.js': 'text/javascript', '.glb': 'model/gltf-binary', '.otf': 'font/otf'}
    s = http.server.ThreadingHTTPServer(('127.0.0.1', 0), H)
    threading.Thread(target=s.serve_forever, daemon=True).start()
    return s


def draw(port, frames, todo, fps, height, tick):
    """One browser drawing frames until there are none left."""
    need('playwright', 'playwright')
    from playwright.sync_api import sync_playwright
    soft = os.environ.get('SOFTWARE_3D') == '1'
    args = ['--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] + (['--use-gl=angle', '--use-angle=swiftshader'] if soft else ['--enable-gpu'])
    with sync_playwright() as pw:
        try:
            b = pw.chromium.launch(args=args, executable_path=os.environ.get('CHROME') or None)
        except Exception as e:
            raise RuntimeError(f'the browser would not start. Run:  {Path(sys.executable).name} -m playwright install chromium\n{str(e)[:300]}')
        pg, errs = b.new_page(), []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
        pg.goto(f'http://127.0.0.1:{port}/index.html?h={height}')
        t0 = time.time()
        while not pg.evaluate('window.ready===true'):
            if errs or time.time() - t0 > 180:
                raise RuntimeError('the 3D scene did not load: ' + ('; '.join(errs[:3]) or 'timed out'))
            time.sleep(.2)
        while True:
            try:
                i = todo.pop(0)
            except IndexError:
                break
            d = base64.b64decode(pg.evaluate('t=>window.frame(t)', i / fps))
            if errs:
                raise RuntimeError('the 3D scene had an error: ' + errs[0])
            tmp = frames / f'{i:06d}.part'
            tmp.write_bytes(d)
            tmp.replace(frames / f'{i:06d}.jpg')
            tick()
        b.close()


def render(work, project, cfg, dur, fps, height, workers):
    text = json.dumps(cfg, sort_keys=True)
    (work / 'config.json').write_text(text, encoding='utf-8')
    h = hashlib.sha1((text + f'{fps}{height}').encode())
    for f in sorted(SCENE.glob('*.js')) + ([work / cfg['product']] if (work / cfg['product']).exists() else [project / cfg['product']] if (project / cfg['product']).exists() else []):
        h.update(f.read_bytes())
    frames = work / ('frames-' + h.hexdigest()[:10])
    for old in work.glob('frames-*'):                    # frames from an earlier script or size
        if old != frames:
            shutil.rmtree(old)
    frames.mkdir(exist_ok=True)
    n = max(1, round(dur * fps))
    todo = [i for i in range(n) if not (frames / f'{i:06d}.jpg').exists()]
    total, t0, lock, done = len(todo), time.time(), threading.Lock(), [0]
    if total < n:
        print(f'  carrying on: {n - total} of {n} frames were already drawn')

    def tick():
        with lock:
            done[0] += 1
            el = time.time() - t0
            left = el / done[0] * (total - done[0])
            print(f'\r  drawing {n - total + done[0]}/{n} frames, about {left / 60:.0f} min left   ', end='', flush=True)
    s = serve(work, project)
    if todo:
        with ThreadPoolExecutor(workers) as ex:
            fs = [ex.submit(draw, s.server_port, frames, todo, fps, height, tick) for _ in range(min(workers, total))]
            bad = []
            for f in fs:
                try:
                    f.result()
                except Exception as e:
                    todo.clear()
                    bad.append(str(e))
        print()
        if bad:
            stop(bad[0])
    s.shutdown()
    return frames, n


def encode(work, frames, n, fps, height, out, name, burn):
    shutil.copy(SCENE / 'fonts' / 'Inter-ExtraBold.otf', work / 'Inter-ExtraBold.otf')
    v = ('subtitles=captions.ass:fontsdir=.,' if burn else '') + 'scale=out_range=tv:out_color_matrix=bt709,format=yuv420p'
    tmp = work / (name + '.mp4')
    run_ff(['-framerate', str(fps), '-i', f'{frames.name}/%06d.jpg', '-i', 'voice-tight.wav', '-map', '0:v', '-map', '1:a', '-vf', v, '-c:v', 'libx264', '-crf', '19', '-preset', 'fast', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', '-frames:v', str(n), tmp.name], cwd=work)
    out.mkdir(exist_ok=True)
    shutil.move(str(tmp), str(out / (name + '.mp4')))
    return out / (name + '.mp4')


# ------------------------------------------------------------------ commands
def make(a, preview):
    p = folder(a.project)
    cfg, swaps, lines = read_script(p)
    voice = next((p / f'voice.{e}' for e in ('mp3', 'wav', 'm4a') if (p / f'voice.{e}').exists()), None)
    if not voice:
        stop(f'there is no voiceover yet. Save it as {p / "voice.mp3"}\nGet the text for ElevenLabs with:  video voice {p.name}')
    work = p / 'work'
    work.mkdir(exist_ok=True)
    print(f'Making {p.name}')
    stamp, note = hashlib.sha1(voice.read_bytes()).hexdigest(), work / 'words.json'
    old = json.loads(note.read_text()) if note.exists() else {}
    if old.get('stamp') == stamp and (work / 'voice-tight.wav').exists():
        dur, heard = old['dur'], old['words']
    else:
        dur = tighten(voice, work / 'voice-tight.wav')
        heard = listen(work / 'voice-tight.wav')
        note.write_text(json.dumps({'stamp': stamp, 'dur': dur, 'words': heard}))
    fps, height = (12, 640) if preview else (30, 1920)
    W = align(lines, heard, dur)
    S = shots(lines, W, dur, fps)
    captions(lines, W, swaps, dur, work / 'captions.ass')
    prod = cfg['product']
    if re.search(r'\.(png|jpe?g|webp)$', prod, re.I):
        cut_out(p / prod, work / 'product-cut.png')
        prod = 'product-cut.png'
    card = next((l['args'] for l in lines if l['shot'] == 'card' and l['args']), None)
    conf = {'product': prod, 'height': cfg['height'], 'turn': cfg['turn'], 'shots': S, 'lastCard': card}
    workers = a.workers or max(1, min(4, (os.cpu_count() or 2) - (0 if (os.cpu_count() or 2) <= 4 else 2)))
    frames, n = render(work, p, conf, dur, fps, height, workers)
    print('  putting the video together...')
    out = p / 'finished'
    names = [('preview', True)] if preview else [('captioned', True), ('clean', False)]
    for name, burn in names:
        print('  DONE:', encode(work, frames, n, fps, height, out, name, burn))
    if not preview:
        shutil.rmtree(frames)
        print('\nWatch it once with sound before you post it.')


def main():
    for s in (sys.stdout, sys.stderr):
        if hasattr(s, 'reconfigure'):
            s.reconfigure(errors='replace')
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('command', choices=['new', 'voice', 'check', 'preview', 'make', 'scenes'])
    ap.add_argument('project', nargs='?')
    ap.add_argument('--workers', type=int, help='how many browsers draw at once (fewer if your computer struggles)')
    a = ap.parse_args()
    if a.command == 'scenes':
        for k, (d, w) in SCENES.items():
            print(f'  [{k}{" | " + w if w else ""}]\n       {d}')
        return
    if not a.project:
        stop('add the name of your video, such as:  video ' + a.command + ' my-product')
    if a.command == 'new':
        if not re.fullmatch(r'[\w-]+', a.project):
            stop('use only letters, numbers and dashes in the name, such as my-product')
        p = PROJECTS / a.project
        if p.exists():
            stop(f'{p} already exists')
        p.mkdir(parents=True)
        (p / 'script.txt').write_text(TEMPLATE, encoding='utf-8')
        print(f'Made {p}\n  1. Put your product photo in it as product.png\n  2. Edit script.txt\n  3. video voice {a.project}   (paste into ElevenLabs, save as voice.mp3 in the folder)\n  4. video preview {a.project}\n  5. video make {a.project}')
    elif a.command in ('voice', 'check'):
        cfg, swaps, lines = read_script(folder(a.project))
        if a.command == 'voice':
            print('\n\n'.join(l['voice'] for l in lines))
        else:
            n = sum(len(l['said'].split()) for l in lines)
            print(f'No mistakes found: {len(lines)} scenes, {n} words, roughly {n / 3.3:.0f} seconds. Product: {cfg["product"]}')
    else:
        make(a, a.command == 'preview')


if __name__ == '__main__':
    try:
        main()
    except KeyboardInterrupt:
        print('\nStopped. Run the same command again to carry on where you left off.', flush=True)
        os._exit(1)
