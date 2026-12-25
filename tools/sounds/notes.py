"""Real instruments: find each recording's pitch and play notes with them."""
import glob, os, re, functools, numpy as np, librosa
SR=44100; N={'C':0,'C#':1,'D':2,'D#':3,'E':4,'F':5,'F#':6,'G':7,'G#':8,'A':9,'A#':10,'B':11}
hz=lambda m:440*2**((m-69)/12)
def pitch(y,cls):
    """The midi number of a recording whose note name is known, without its octave."""
    a=int(.03*SR); w=y[a:a+int(.6*SR)]; w=np.pad(w,(0,max(0,int(.6*SR)-len(w))))*np.hanning(int(.6*SR))
    S=np.abs(np.fft.rfft(w,2**17)); f=np.fft.rfftfreq(2**17,1/SR); top=S.max(); best=None
    for m in range(24+cls,109,12):
        band=(f>hz(m-.6))&(f<hz(m+.6)); 
        if not band.any(): continue
        e=S[band].max()/top
        if e>.12: best=(m,f[band][S[band].argmax()]); break
    if not best: return None
    m,fr=best; return 69+12*np.log2(fr/440)
@functools.lru_cache(None)
def bank(name,pick=''):
    out=[]
    for p in sorted(glob.glob(f'inst/{name}/*.wav')):
        b=os.path.basename(p)
        if pick and not re.search(pick,b): continue
        g=re.search(r'_([A-G]#?)(-?\d)(?=[_.])',b)
        if not g: continue
        y,_=librosa.load(p,sr=SR,mono=True); y=y[max(0,np.argmax(np.abs(y)>np.abs(y).max()*.02)-60):]
        m=pitch(y,N[g[1]])
        out.append((m,N[g[1]]+12*int(g[2]),y/np.abs(y).max(),b))
    # The octave in the names differs per library; the majority shows by how much.
    off=12*round(float(np.median([m-e for m,e,_,_ in out if m]))/12); fixed=[]
    for m,e,y,b in out:
        e+=off; fine=0 if m is None else (m-e+6)%12-6
        fixed.append((e+(fine if abs(fine)<.7 else 0),y,b))
    return sorted(fixed,key=lambda x:x[0])
def play(name,midi,length=1.5,pick='',release=.12):
    m,y,_=min(bank(name,pick),key=lambda x:abs(x[0]-midi)); r=2**((midi-m)/12)
    n=int(min(length*SR,len(y)/r-2)); t=np.arange(n)*r; i=t.astype(int); f=t-i
    z=y[i]*(1-f)+y[i+1]*f; k=min(int(release*SR),n//2); z=z.copy(); z[-k:]*=np.linspace(1,0,k)**1.5
    return z
if __name__=='__main__':
    for n,p in [('marimba','soft'),('marimba','med'),('kalimba',''),('harp',''),('strum',''),('handchime',''),('ocarina',''),('xylo','pp'),('vibes',''),('glock',''),('bass',''),('flute',''),('violin','_p'),('pizz','')]:
        b=bank(n,p); print(n,p,len(b),[(round(m,2),re.search(r'[A-G]#?-?\d(?=[_.])',f)[0]) for m,_,f in b])
