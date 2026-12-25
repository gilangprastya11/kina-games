"""Sounds nobody recorded freely, made from real instruments: the boing from a
flexatone and a log drum, the honk from a train whistle. The tools for bending
are also used by evolve.py (elephant from a trumpet, dinosaur from a trombone)."""
import numpy as np, librosa, scipy.signal as sig, glob
from mix import SR, loud, mp3, rng, room
def load(p): y=librosa.load(p,sr=SR,mono=True)[0]; y=y[np.argmax(np.abs(y)>np.abs(y).max()*.03):]; return y/np.abs(y).max()
def bend(y,curve,seconds,start=0.0):
    """Read a recording at a changing speed: curve gives semitones over time."""
    n=int(seconds*SR); semi=np.interp(np.linspace(0,1,n),*zip(*curve)); pos=start*SR+np.cumsum(2**(semi/12)); pos=pos[pos<len(y)-2]; i=pos.astype(int); f=pos-i
    return y[i]*(1-f)+y[i+1]*f
def shape(y,pts):
    return y*np.interp(np.linspace(0,1,len(y)),*zip(*pts))
def flutter(y,hz,depth):
    t=np.arange(len(y))/SR; w=.5+.5*np.sin(2*np.pi*np.cumsum(hz*(1+.12*np.interp(t,np.arange(0,t[-1]+.05,.03),rng.normal(size=len(np.arange(0,t[-1]+.05,.03))))))/SR); return y*(1-depth*w)
def filt(y,lo,hi): b=sig.butter(2,[lo/(SR/2),hi/(SR/2)],'band',output='sos'); return sig.sosfilt(b,y)
R=room(.5)[0]
def wet(y,k=.15): y=np.pad(y,(0,int(.35*SR))); return y+k*sig.fftconvolve(y,R)[:len(y)]
def save(name,y,db=-18): y=np.pad(y,(0,400)); k=int(.03*SR); y[-k:]*=np.linspace(1,0,k); mp3(loud(y,db),f'out/fx/{name}.mp3','72k'); print(name,round(len(y)/SR,2))
if __name__=='__main__':
    L=sorted(glob.glob('inst/slit/*')); F=load('inst/flexatone/flexatone_slap1.wav')
    for i,(base,wob) in enumerate([(0,7.5),(3,9),(-3,6.5)]):
        d=load(L[2 if i!=2 else 5]); t=np.linspace(0,1,40); curve=[(x,base-5+13*x**.6+3.2*np.exp(-2.2*x)*np.sin(2*np.pi*wob*x)) for x in t]
        y=bend(np.pad(d,(0,SR)),curve,.62); f=bend(np.pad(F,(0,SR)),[(x,s-10) for x,s in curve],.62); n=min(len(y),len(f)); y=y[:n]+.10*filt(f[:n],300,3500)
        save(f'boing.{i}',wet(shape(y,[(0,1),(.6,.9),(1,0)]),.12),-18)
    W=load('inst/train/Main_TrainMed_Short-001.wav'); W2=load('inst/train/Main_TrainLow_Short-001.wav')
    for i,w in enumerate((W,W2)):
        a=bend(w,[(0,5),(1,5)],.16); b=bend(w,[(0,5),(1,4.5)],.34); a=shape(a,[(0,0),(.08,1),(.8,1),(1,0)]); b=shape(b,[(0,0),(.05,1),(.7,.9),(1,0)])
        save(f'honk.{i}',wet(np.concatenate([a,np.zeros(int(.07*SR)),b]),.15),-20)
