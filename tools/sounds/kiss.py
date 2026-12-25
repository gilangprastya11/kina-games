"""Searches a convincing lip kiss: a squeaky pull of air between the lips that ends in a small smack."""
import time, json, numpy as np, torch, librosa, scipy.signal as sig
from craft import SR, save, shape, wet
from mix import loud
from fast import mel
from transformers import ClapModel, ClapProcessor
r=np.random.default_rng(5); M=ClapModel.from_pretrained('clap').cuda().eval(); P=ClapProcessor.from_pretrained('clap'); nv=lambda x: torch.nn.functional.normalize(getattr(x,'pooler_output',x),dim=-1)
T=['a kiss sound, smooch','a cute kiss on the cheek, mwah','a bird chirping','a fart','harsh noise','a squeaky toy','a mouse squeak','a drum hit']
with torch.no_grad(): tx=nv(M.get_text_features(**P(text=T,return_tensors='pt',padding=True).to('cuda')))
S=[librosa.load(f'clips/{k}.wav',sr=SR,offset=a,duration=.5)[0] for k,a in [('414416',2.043),('414416',.822),('320139',1.153),('271456',3.6),('320139',.27)]]; S=[s/np.abs(s).max() for s in S]
R=dict(d=(.07,.3),f0=(500,1600),f1=(900,3200),tone=(0,1),noise=(.1,1),src=(0,1),k=(0,4.99),at=(0,.25),lo=(200,900),hi=(3500,9000),smack=(.1,1.2),sf=(700,2600),rough=(0,.9),hz=(40,160))
def make(g):
    n=int(g['d']*SR); t=np.linspace(0,1,n); q=np.random.default_rng(1); f=g['f0']+(g['f1']-g['f0'])*t**1.6; ph=2*np.pi*np.cumsum(f)/SR
    tone=(np.sin(ph)+.4*np.sin(2*ph))*(1-g['rough']*(.5+.5*np.sin(2*np.pi*g['hz']*t*g['d']+2*q.normal())))
    x=q.normal(size=n); w=S[int(g['k'])]; a=int(g['at']*SR); w=np.pad(w[a:a+n],(0,max(0,n-len(w[a:a+n]))))
    b=sig.butter(2,[g['f0']*.7/(SR/2),min(.95,g['f1']*1.6/(SR/2))],'band',output='sos'); y=.35*g['tone']*tone+g['noise']*.6*sig.sosfilt(b,x)+g['src']*w; y=shape(y,[(0,0),(.25,.5),(.8,1),(1,.5)])
    m=int(.05*SR); tt=np.arange(m)/SR; s=np.exp(-tt*110)*(np.sin(2*np.pi*g['sf']*tt*(1+6*tt))+.6*q.normal(size=m)); y=np.pad(y,(0,m)); y[n-60:n-60+m]+=g['smack']*s
    y=sig.sosfilt(sig.butter(2,[g['lo']/(SR/2),g['hi']/(SR/2)],'band',output='sos'),y); return y/np.abs(y).max()
def score(gs):
    w=[np.pad(librosa.resample(loud(make(g),-20),orig_sr=SR,target_sr=48000,res_type='soxr_mq'),(2400,24000)) for g in gs]
    with torch.no_grad(): a=nv(M.get_audio_features(input_features=mel(w,P),is_longer=torch.zeros(len(w),1,dtype=torch.bool).cuda()))
    s=(a@tx.T).cpu().numpy(); return s[:,:2].mean(1)-.35*s[:,2:].max(1),s
t0=time.time(); pool=[]
while time.time()-t0<50:
    if len(pool)<256: gs=[{k:r.uniform(*v) for k,v in R.items()} for _ in range(32)]
    else:
        top=[p[1] for p in pool[:16]]; gs=[]
        for _ in range(32):
            a,b=top[r.integers(16)],top[r.integers(16)]; gs.append({k:float(np.clip((a if r.random()<.5 else b)[k]+(r.normal()*.12*(R[k][1]-R[k][0]) if r.random()<.5 else 0),*R[k])) for k in R})
    q,s=score(gs); pool+=[(float(a),g,b.round(2).tolist()) for a,g,b in zip(q,gs,s)]; pool.sort(key=lambda x:-x[0])
print(len(pool)); kept=[]
for q,g,s in pool:
    if all(abs(g['d']-h['d'])*4+abs(g['f1']-h['f1'])/2000>.2 for h in kept): kept.append(g); print(round(q,2),[round(x,2) for x in s],{k:round(v,2) for k,v in g.items()}); save(f'kiss.{len(kept)-1}',make(g),-20)
    if len(kept)==3: break
json.dump(kept,open('kiss.json','w'))
