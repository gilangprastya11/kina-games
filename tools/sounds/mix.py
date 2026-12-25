"""Mixing help: stereo tracks, a small warm room, loudness."""
import numpy as np, subprocess, scipy.signal as sig
from notes import SR, play
rng=np.random.default_rng(7)
def room(seconds=.9,bright=4500):
    n=int(seconds*SR); t=np.arange(n)/SR; x=rng.normal(size=(2,n))*np.exp(-t*6.9/seconds)
    b,a=sig.butter(2,[250/(SR/2),bright/(SR/2)],'band'); x=sig.lfilter(b,a,x); x[:,:int(.012*SR)]=0
    return x/np.sqrt((x**2).sum(1,keepdims=True))
ROOM=room()
class Mix:
    def __init__(s,seconds): s.dry=np.zeros((2,int(seconds*SR))); s.wet=np.zeros(s.dry.shape[1])
    def add(s,y,at,vol=1,pan=0,room=.2):
        a=max(0,int(at*SR)); y=y[:s.dry.shape[1]-a]
        if len(y)<2: return
        s.dry[0,a:a+len(y)]+=y*vol*np.cos((pan+1)*np.pi/4)*1.2; s.dry[1,a:a+len(y)]+=y*vol*np.sin((pan+1)*np.pi/4)*1.2; s.wet[a:a+len(y)]+=y*vol*room
    def out(s):
        return s.dry+np.stack([sig.fftconvolve(s.wet,r)[:s.dry.shape[1]] for r in ROOM])
def loud(x,db):
    """Bring the loud parts to `db` RMS and round off the peaks."""
    m=np.atleast_2d(x).mean(0); n=2048; k=max(1,len(m)//n); e=np.sqrt((m[:k*n].reshape(k,-1)**2).mean(1)+1e-12) if len(m)>=n else np.array([np.sqrt((m**2).mean())])
    x=x*10**(db/20)/np.sqrt((e[e>e.max()*.3]**2).mean()); a=np.abs(x); return np.where(a>.75,np.sign(x)*(.75+.23*np.tanh((a-.75)/.23)),x)
def mp3(x,path,rate='72k'):
    x=np.atleast_2d(x); subprocess.run(['ffmpeg','-y','-v','error','-f','f32le','-ar',str(SR),'-ac',str(len(x)),'-i','-','-c:a','libmp3lame','-b:a',rate,path],input=x.T.astype('<f4').tobytes(),check=True)
