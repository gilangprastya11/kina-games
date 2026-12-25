"""Air and lips: the whoosh and a second kind of kiss, from filtered noise; soft ticks from a wood block."""
import glob, numpy as np, librosa, scipy.signal as sig
from craft import SR, save, wet, shape, rng
def sweep(d,f0,f1,q,peak):
    n=int(d*SR); x=rng.normal(size=n); t=np.linspace(0,1,n); out=np.zeros(n); lo=bd=0.
    f=f0+(f1-f0)*np.sin(np.pi*t**peak); g=2*np.sin(np.pi*np.minimum(f,9000)/SR)
    for i in range(n): lo+=g[i]*bd; hi=x[i]-lo-q*bd; bd+=g[i]*hi; out[i]=bd
    return shape(out,[(0,0),(.35,.5),(.55,1),(.8,.35),(1,0)])
def peep(f,d):
    t=np.linspace(0,1,int(d*SR)); g=f*(1+.32*np.sin(np.pi*t**.7)-.12*t); ph=2*np.pi*np.cumsum(g)/SR
    y=np.sin(ph)+.18*np.sin(2*ph)+.05*np.sin(3*ph); return shape(y*(1+.25*np.sin(2*np.pi*38*t*d)),[(0,0),(.12,1),(.55,.7),(1,0)])
for i,(f,n) in enumerate([(2900,3),(3200,2),(2700,4)]):
    y=np.concatenate([np.concatenate([peep(f*(1+.05*rng.normal()),.10+.03*rng.random()),np.zeros(int((.07+.05*rng.random())*SR))]) for _ in range(n)]); save(f'anakAyam.{i}',wet(y,.12),-25)
for i,p in enumerate(sorted(glob.glob('inst/wood/*pp*'))): y=librosa.load(p,sr=SR)[0]; y=librosa.effects.trim(y,top_db=30)[0][:int(.12*SR)]; save(f'tick.{i}',y/np.abs(y).max(),-21)
