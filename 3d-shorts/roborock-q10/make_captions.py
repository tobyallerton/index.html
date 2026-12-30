import json,subprocess
W=json.load(open('prod/voice-tight.wav.json'))
# merge "3" ",000"
M=[]
for a,b,w in W:
    if w.startswith(',') and M: M[-1]=[M[-1][0],b,M[-1][2]+w]
    else: M.append([a,b,w])
ph="""You're looking at|a robot vacuum|from under the floor.|Watch what happens|to this cat hair.|Normally, hair like this|wraps round the brush|until you're sat there|cutting it out|with scissors.|But here,|the side brush|flicks it in.|A comb helps keep it|off the roller.|And suction pulls it up|into the robot.|It doesn't just|bump around, either.|That little turret|on top|uses a laser|to map the room,|so it cleans|in neat lines.|Slipper on the floor?|It's designed|to spot it|and go around.|Behind the brush,|there's a mop pad,|vibrating|3,000 times a minute.|Then it reaches a rug.|So the wet mop|lifts itself 8mm,|and it carries on|vacuuming.|Back at the dock,|all that fur|gets sucked into a bag|that can last|up to 7 weeks.|So you're not|emptying it every day.|And the cat?|Not bothered.|That's the|Roborock|Q10 S5+""".split('|')
n=lambda s:''.join(c for c in s.lower() if c.isalnum())
i=0;C=[]
for p in ph:
    k=len(p.split());ws=M[i:i+k];assert n(p)==n(''.join(w[2] for w in ws)),(p,ws);C.append([ws[0][0],ws[-1][1],p]);i+=k
assert i==len(M)
# word model drifts a little at sentence starts: snap phrase starts to the end of the preceding measured pause
import re
e=subprocess.run(['ffmpeg','-hide_banner','-i','prod/voice-tight.wav','-af','silencedetect=n=-38dB:d=0.17','-f','null','-'],capture_output=True,text=True).stderr
en=[float(x) for x in re.findall(r'silence_end: ([\d.]+)',e)]
for c in C:
    q=[x for x in en if abs(x-c[0])<.45]
    if q and (c[2][0].isupper()): c[0]=min(q,key=lambda x:abs(x-c[0]))
for a,b in zip(C,C[1:]+[[57.3,57.3,'']]): a[1]=b[0]-.001 if b[0]-a[1]<.6 else a[1]+.25
f=lambda t:'%02d:%02d:%02d,%03d'%(t//3600,t//60%60,t%60,round(t%1*1000)%1000)
open('captions.srt','w').write('\n'.join(f'{i}\n{f(a)} --> {f(b)}\n{p}\n' for i,(a,b,p) in enumerate(C,1)))
g=lambda t:'%d:%02d:%05.2f'%(t//3600,t//60%60,t%60)
open('captions.ass','w').write("[Script Info]\nScriptType: v4.00+\nPlayResX: 1080\nPlayResY: 1920\nScaledBorderAndShadow: yes\n[V4+ Styles]\nFormat: Name,Fontname,Fontsize,PrimaryColour,OutlineColour,BackColour,Bold,BorderStyle,Outline,Shadow,Alignment,MarginL,MarginR,MarginV\nStyle: D,Inter ExtraBold,94,&H00FFFFFF,&H00101010,&H90000000,0,1,7,2,2,90,130,440\n[Events]\nFormat: Layer,Start,End,Style,Text\n"+''.join(f'Dialogue: 0,{g(a)},{g(b)},D,{{\\fscx88\\fscy88\\t(0,90,\\fscx100\\fscy100)}}{p}\n' for a,b,p in C))
print(min(b-a for a,b,p in C),max(len(p) for p in ph));print([(round(a,2),p) for a,b,p in C])
