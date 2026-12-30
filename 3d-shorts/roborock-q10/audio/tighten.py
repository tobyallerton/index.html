import subprocess,re
src='voice.mp3';D=68.127
e=subprocess.run(['ffmpeg','-hide_banner','-i',src,'-af','silencedetect=n=-38dB:d=0.22','-f','null','-'],capture_output=True,text=True).stderr
st=[float(x) for x in re.findall(r'silence_start: ([\d.-]+)',e)];en=[float(x) for x in re.findall(r'silence_end: ([\d.]+)',e)]
if len(en)<len(st): en.append(D)
segs=[];p=0
for a,b in zip(st,en):
    g=b-a; keep=.30 if g>.95 else .20
    if b>=D-.05: segs.append((p,min(D,a+.35)));p=None;break
    if g<=keep: continue
    if a<=.05: p=max(0,b-.06);continue
    segs.append((p,a+keep*.55));p=b-keep*.45
if p is not None: segs.append((p,D))
f=''.join(f'[0:a]atrim={a:.4f}:{b:.4f},asetpts=PTS-STARTPTS,afade=t=in:d=0.008,afade=t=out:st={b-a-.008:.4f}:d=0.008[s{i}];' for i,(a,b) in enumerate(segs))
f+=''.join(f'[s{i}]' for i in range(len(segs)))+f'concat=n={len(segs)}:v=0:a=1[o]'
for o in(['-c:a','pcm_s16le','voice-tight.wav'],['-b:a','192k','voice-tight.mp3']): subprocess.run(['ffmpeg','-v','error','-y','-i',src,'-filter_complex',f,'-map','[o]']+o,check=True)
print(len(segs),[(round(a,2),round(b,2)) for a,b in segs])
