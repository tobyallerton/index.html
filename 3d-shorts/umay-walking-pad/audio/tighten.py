"""Shorten pauses, breaths included, without touching speech. Gap = averaged level below -43.5 dB for 0.2 s or more."""
import subprocess,numpy as np
src='voice.mp3';sr=44100
x=np.frombuffer(subprocess.check_output(['ffmpeg','-v','error','-i',src,'-ac','1','-ar',str(sr),'-f','s16le','-']),np.int16).astype(float)/32768
h=441;w=882;db=np.array([20*np.log10(np.sqrt((x[i:i+w]**2).mean())+1e-7) for i in range(0,len(x)-w,h)])
q=db<-43.5;i=0;cuts=[]
while i<len(q):
    j=i
    while j<len(q) and q[j]==q[i]: j+=1
    if q[i]:
        a,b=i*.01+.01,j*.01
        if a<.05: pass
        elif b>=len(q)*.01-.02: cuts.append((min(a+.35,b),len(x)/sr))
        elif b-a>.2: cuts.append((a+.09,b-.09))
    i=j
seg=[];p=0
for a,b in cuts: seg.append((p,a));p=b
if p<len(x)/sr-.02: seg.append((p,len(x)/sr))
f=''.join(f'[0:a]atrim={a:.4f}:{b:.4f},asetpts=PTS-STARTPTS,afade=t=in:d=0.01,afade=t=out:st={b-a-.015:.4f}:d=0.015[s{i}];' for i,(a,b) in enumerate(seg))+''.join(f'[s{i}]' for i in range(len(seg)))+f'concat=n={len(seg)}:v=0:a=1[o]'
for o in(['-c:a','pcm_s16le','voice-tight.wav'],['-b:a','192k','voice-tight.mp3']): subprocess.run(['ffmpeg','-v','error','-y','-i',src,'-filter_complex',f,'-map','[o]']+o,check=True)
print(len(cuts),'gaps shortened',round(sum(b-a for a,b in cuts),2),'s; quietest removed-peak',round(max(db[int(a*100):int(b*100)].max() for a,b in cuts[:-1])))
