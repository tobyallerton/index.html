"""Preview stills or a frame range. render.py OUT --times 1,2 | --range A B [--h 1280] [--fps 30]"""
import argparse,base64,functools,http.server,threading,time,os
from pathlib import Path
from playwright.sync_api import sync_playwright
p=argparse.ArgumentParser();p.add_argument('out');p.add_argument('--times');p.add_argument('--range',nargs=2,type=int);p.add_argument('--h',type=int,default=1280);p.add_argument('--fps',type=int,default=30);a=p.parse_args()
scene=Path(__file__).resolve().parent/'scene';out=Path(a.out);out.mkdir(parents=True,exist_ok=True)
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*x):pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(H,directory=str(scene)));threading.Thread(target=srv.serve_forever,daemon=True).start()
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.environ.get('CHROME','/opt/pw-browsers/chromium'),args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    pg=b.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.on('console',lambda m:errs.append(m.text) if m.type=='error' else None)
    pg.goto(f'http://127.0.0.1:{srv.server_port}/?h={a.h}');t0=time.time()
    while not pg.evaluate('window.ready===true'):
        if errs or time.time()-t0>90: raise SystemExit(('NOT READY',errs[:4]))
        time.sleep(.2)
    print('loaded',round(time.time()-t0,1),pg.evaluate('JSON.stringify(window.info)'),flush=True)
    jobs=[(f'{i:03d}-{float(t):.2f}',float(t)) for i,t in enumerate(a.times.split(','))] if a.times else [(f'{i:06d}',i/a.fps) for i in range(*a.range)]
    t0=time.time()
    for n,t in jobs:
        f=out/(n+'.jpg')
        if a.range and f.exists(): continue
        d=base64.b64decode(pg.evaluate('t=>window.frame(t)',t))
        if errs: raise SystemExit(errs[:4])
        tmp=out/(n+'.part');tmp.write_bytes(d);tmp.rename(f)
    print('avg s/frame',round((time.time()-t0)/len(jobs),2),flush=True);b.close()
