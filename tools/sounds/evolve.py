"""Try many versions of a crafted sound; keep those that are recognised best. Usage: evolve.py elephant|dino"""
import sys, time, json, numpy as np, torch, librosa
from craft import *
from transformers import ClapModel, ClapProcessor
what=sys.argv[1]; r=np.random.default_rng(3)
M=ClapModel.from_pretrained('clap').cuda().eval(); P=ClapProcessor.from_pretrained('clap'); nv=lambda x: torch.nn.functional.normalize(getattr(x,'pooler_output',x),dim=-1)
GOOD={'elephant':['an elephant trumpeting','the sound of an elephant'],'dino':['a cute friendly baby dinosaur roar','a small cartoon dinosaur']}[what]
BAD=['a trumpet playing','a cat meowing','a scary monster','a person screaming','harsh noise','a fart','a car horn']
with torch.no_grad(): tx=nv(M.get_text_features(**P(text=GOOD+BAD,return_tensors='pt',padding=True).to('cuda')))
src=[load(p) for p in sorted(glob.glob('inst/brass/*.wav'))]; tr=[s for s,p in zip(src,sorted(glob.glob('inst/brass/*.wav'))) if ('Trumpet' in p)==(what=='elephant')]
R0={'elephant':dict(s=(0,len(tr)-1e-3),base=(-8,8),d=(.7,1.5),up=(3,14),a=(.08,.35),p2=(-3,6),p3=(-4,6),end=(4,14),fl=(25,90),fd=(0,.8),dr=(1,6),no=(0,.6),sub=(0,.7),lo=(150,700),hi=(2500,7000)),
 'dino':dict(s=(0,len(tr)-1e-3),base=(-4,10),d=(.6,1.2),up=(2,9),a=(.1,.4),p2=(-3,6),p3=(-4,6),end=(4,12),fl=(18,60),fd=(.2,.9),dr=(1,5),no=(0,.5),sub=(0,.8),lo=(90,300),hi=(1500,4500))}[what]
def make(g):
    y0=tr[int(g['s'])]; c=[(0,g['base']-g['up']),(g['a'],g['base']),(.55,g['base']+g['p2']),(.8,g['base']+g['p3']),(1,g['base']-g['end'])]
    y=bend(y0,c,g['d'],.04); lo=bend(y0,[(p,s-12.2) for p,s in c],g['d'],.04); n=min(len(y),len(lo)); y=y[:n]+g['sub']*lo[:n]
    y=flutter(np.tanh(g['dr']*y),g['fl'],g['fd']); y=y/np.abs(y).max(); env=np.abs(y); env=sig.sosfilt(sig.butter(1,30/(SR/2),output='sos'),env)
    y=y+g['no']*filt(rng.normal(size=n),800,5000)*env; y=filt(y,g['lo'],g['hi']); return wet(shape(y,[(0,0),(.06,1),(.8,.95),(1,0)]),.15)
def score(gs):
    w=[librosa.resample(loud(make(g),-20),orig_sr=SR,target_sr=48000,res_type='soxr_mq') for g in gs]; w=[np.pad(x,(2400,24000)) for x in w]
    with torch.no_grad(): a=nv(M.get_audio_features(**P(audio=w,sampling_rate=48000,return_tensors='pt').to('cuda')))
    s=(a@tx.T).cpu().numpy(); return s[:,:2].mean(1)-.35*s[:,2:].max(1),s
rnd=lambda: {k:r.uniform(*v) for k,v in R0.items()}
t0=time.time(); pool=[]
while time.time()-t0<int(sys.argv[2]):
    if len(pool)<96: gs=[rnd() for _ in range(24)]
    else:
        top=[g for _,g,_ in pool[:12]]; gs=[]
        for _ in range(24):
            a,b=top[r.integers(12)],top[r.integers(12)]; g={k:(a if r.random()<.5 else b)[k] for k in R0}
            gs.append({k:float(np.clip(v+(r.normal()*.1*(R0[k][1]-R0[k][0]) if r.random()<.5 else 0),*R0[k])) for k,v in g.items()})
    q,s=score(gs); pool+=[(float(a),g,b.round(2).tolist()) for a,g,b in zip(q,gs,s)]; pool.sort(key=lambda x:-x[0])
print(what,len(pool)); name={'elephant':'gajah','dino':'dino'}[what]; kept=[]
for q,g,s in pool:
    if all(abs(g['d']-h['d'])+abs(g['base']-h['base'])*.1+abs(g['p2']-h['p2'])*.1>.25 for h in kept): kept.append(g); print(round(q,2),s,{k:round(v,2) for k,v in g.items()}); save(f'{name}.{len(kept)-1}',make(g),-19)
    if len(kept)==3: break
json.dump(kept,open(f'{name}.json','w'))
