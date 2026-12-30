import json,subprocess
W=json.load(open('audio/word-timings.json'))
# merge "3" ",000"
M=[]
for a,b,w in W:
    if w.startswith(',') and M: M[-1]=[M[-1][0],b,M[-1][2]+w]
    else: M.append([a,b,w])
ph="""312 steps.|That's your whole day.|Your phone thinks|you've died.|Half of those|were to the fridge.|The other half|were back again|for the thing|you forgot.|You could|go for a walk.|But it's pitch black|at four,|and the rain's|coming in sideways.|You could|go to the gym.|You've been paying|for one|since January.|At this point,|it's a charity donation.|And a treadmill?|We all know|what that is.|That's a clothes horse|with a plug.|So try this one.|It goes in front|of the telly.|Press start.|The motor pulls|the belt round,|and you just|keep up.|There's a rail|to hold,|and a spot|for your tablet.|So you can watch|people make|terrible decisions|while you make|one good one.|It goes up to|five miles an hour.|That's a stroll.|Or what you do|when the delivery|driver's walking away.|Then it folds up|and stands|against the wall.|So there's nowhere left|to dry your pants.|You'll have to buy|an actual|clothes horse.|Like an adult.|That's the|UMAY walking pad.|Your phone's|going to think|you've been stolen.""".split('|')
n=lambda s:''.join(c for c in s.lower() if c.isalnum()).replace('youmay','umay')
# the voice says 'You may' for UMAY: join the two words
k=next(k for k in range(len(M)-2) if M[k][2].strip().lower()=='you' and M[k+1][2].strip().lower()=='may');M[k:k+2]=[[M[k][0],M[k+1][1],'UMAY']]
i=0;C=[]
for p in ph:
    k=len(p.split());ws=M[i:i+k];assert n(p)==n(''.join(w[2] for w in ws)),(p,ws);C.append([ws[0][0],ws[-1][1],p]);i+=k
assert i==len(M)
# word model drifts a little at sentence starts: snap phrase starts to the end of the preceding measured pause
import re
e=subprocess.run(['ffmpeg','-hide_banner','-i','audio/voice-tight.wav','-af','silencedetect=n=-38dB:d=0.17','-f','null','-'],capture_output=True,text=True).stderr
en=[float(x) for x in re.findall(r'silence_end: ([\d.]+)',e)]
for c in C:
    q=[x for x in en if abs(x-c[0])<.45]
    if q and (c[2][0].isupper()): c[0]=min(q,key=lambda x:abs(x-c[0]))
for a,b in zip(C,C[1:]+[[57.75,57.75,'']]): a[1]=b[0]-.001 if b[0]-a[1]<.6 else a[1]+.25
f=lambda t:'%02d:%02d:%02d,%03d'%(t//3600,t//60%60,t%60,round(t%1*1000)%1000)
open('export-v1/captions.srt','w').write('\n'.join(f'{i}\n{f(a)} --> {f(b)}\n{p}\n' for i,(a,b,p) in enumerate(C,1)))
# keep captions off the on-screen jokes: (from, to, height)
LINES={"you've been stolen.":"you've been\\Nstolen."}
MOVE=[(2.9,4.5,860),(18.3,20.6,290),(23.2,25.0,880),(55.6,58,280)]
pos=lambda a:next((f'\\an5\\pos({330 if p>55 else 520},{y})' for p,q,y in MOVE if p<=a<q),'')
g=lambda t:'%d:%02d:%05.2f'%(t//3600,t//60%60,t%60)
open('export-v1/captions.ass','w').write("[Script Info]\nScriptType: v4.00+\nPlayResX: 1080\nPlayResY: 1920\nScaledBorderAndShadow: yes\n[V4+ Styles]\nFormat: Name,Fontname,Fontsize,PrimaryColour,OutlineColour,BackColour,Bold,BorderStyle,Outline,Shadow,Alignment,MarginL,MarginR,MarginV\nStyle: D,Inter ExtraBold,94,&H00FFFFFF,&H00101010,&H90000000,0,1,7,2,2,90,130,440\n[Events]\nFormat: Layer,Start,End,Style,Text\n"+''.join(f'Dialogue: 0,{g(a)},{g(b)},D,{{{pos(a)}\\fscx88\\fscy88\\t(0,90,\\fscx100\\fscy100)}}{LINES.get(p,p)}\n' for a,b,p in C))
print(min(b-a for a,b,p in C),max(len(p) for p in ph));print([(round(a,2),p) for a,b,p in C])
