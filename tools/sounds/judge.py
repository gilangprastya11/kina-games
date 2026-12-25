"""Cut clips into single sounds and rank them by description, cleanness and softness."""
import json, os, sys, warnings; warnings.filterwarnings('ignore')
os.environ['OPENBLAS_NUM_THREADS']='1'
import numpy as np, librosa
from concurrent.futures import ProcessPoolExecutor
from want import WANT
LONG={'birds','crickets','waves','farm'}
MAX={'cow':2.6,'elephant':2.6,'sheep':1.8,'rooster':3.0,'giggle':2.2,'yay':2.2,'shower':2.5,'engine':2.5,'snore':2.0,'twinkle':2.5,'slurp':1.4,'peel':1.2,'scrub':.9,'cat':1.3,'roar':1.8,'puff':1.1,'splash':1.4,'hen':2.0,'duck':1.6,'chick':1.4}
def cut(a):
    k,name=a; out=[]
    try: y,_=librosa.load(f'clips/{k}.wav',sr=48000)
    except Exception: return out
    if len(y)<2000 or np.abs(y).max()<1e-3: return out
    if name in LONG:
        if len(y)<48000*8: return out
        return [(k,name,0,len(y)/48000,y[:480000],0,0)]
    e=librosa.feature.rms(y=y,frame_length=1024,hop_length=256)[0]; floor=np.percentile(e,8)+1e-6
    for s,t in librosa.effects.split(y,top_db=26,frame_length=1024,hop_length=256)[:12]:
        m=int(MAX.get(name,1.0)*48000); s=max(0,s-480); t=min(len(y),t+2400)
        if t-s<2400: continue
        z=y[s:min(t,s+m)]
        c=float(librosa.feature.spectral_centroid(y=z,sr=48000).mean())
        out.append((k,name,s/48000,len(z)/48000,z,20*np.log10(e.max()/floor),c))
    return out
if __name__=='__main__':
    names=sys.argv[1].split(',') if len(sys.argv)>1 else list(WANT)
    chosen=json.load(open('chosen.json')); job=[(k,n) for n in names for k in chosen[n][:28] if os.path.exists(f'clips/{k}.wav')]
    with ProcessPoolExecutor(4) as p: seg=[s for r in p.map(cut,job,chunksize=8) for s in r]
    print(len(job),'clips',len(seg),'sounds',flush=True)
    import torch
    from fast import mel
    from transformers import ClapModel, ClapProcessor
    N='clap'; M=ClapModel.from_pretrained(N).cuda().eval(); P=ClapProcessor.from_pretrained(N)
    def vec(x): 
        x=getattr(x,'pooler_output',x); return torch.nn.functional.normalize(x,dim=-1)
    T=[WANT[n][3] for n in WANT]+['harsh loud noise','people talking','a scary horror sound','microphone hiss and rumble']
    with torch.no_grad(): t=vec(M.get_text_features(**P(text=T,return_tensors='pt',padding=True).to('cuda')))
    A=[]
    for i in range(0,len(seg),32):
        w=[np.pad(s[4],(2400,max(0,24000-len(s[4])))) for s in seg[i:i+32]]
        with torch.no_grad(): A.append(vec(M.get_audio_features(input_features=mel(w,P),is_longer=torch.zeros(len(w),1,dtype=torch.bool).cuda())).cpu())
    S=(torch.cat(A)@t.cpu().T).numpy(); names_=list(WANT)
    old=json.load(open('rank.json')) if os.path.exists('rank.json') else {}
    for n in names:
        r=[]
        for i,s in enumerate(seg):
            if s[1]!=n: continue
            own=S[i,names_.index(n)]; bad=S[i,len(names_):].max()
            r.append(dict(id=s[0],at=round(s[2],3),len=round(s[3],2),score=round(float(own-.5*max(0,bad)+min(s[5],45)*.002),3),own=round(float(own),2),bad=round(float(bad),2),snr=round(float(s[5])),bright=round(s[6])))
        r.sort(key=lambda x:-x['score']); old[n]=r[:40]
        print('##',n,WANT[n][3]); [print('  ',x) for x in r[:6]]
    json.dump(old,open('rank.json','w'))
