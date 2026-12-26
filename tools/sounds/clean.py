"""Cleans the chosen recordings (picks.json) into short, soft, equally loud effects."""
import json, sys, glob, os, numpy as np, librosa, scipy.signal as sig
from mix import SR, loud, mp3
# level, lowest and highest pitch that is kept
SOFT={'kiss':(-17,500,9000),'tumble':(-18,120,7000),'balloon':(-21,150,5500),'crunch':(-20,120,10000),'crack':(-20,200,7500),'peel':(-22,200,10000),'paper':(-22,200,7500),'scrub':(-23,250,10000),'squeak':(-23,250,5500),'click':(-21,200,7500),'coin':(-22,250,8500),'splash':(-21,120,11000),'shower':(-23,150,11000),'puff':(-21,100,9000),'whoosh':(-21,120,7000),'jago':(-21,200,6500),'yay':(-21,180,7500),'giggle':(-20,150,10000),'anakAyam':(-22,800,8000),'drop':(-19,60,5000),'engine':(-22,80,8000)}
HISS={'sapi','kucing','ayam','bebek','domba','jago','anakAyam','yay'} # the others are noisy by nature: water, brushes, paper
def clean(y,name,fade_in=.004,fade_out=.06):
    db,lo,hi=SOFT.get(name,(-19,110,8000)); y=y-y.mean()
    y=sig.sosfiltfilt(sig.butter(2,lo/(SR/2),'high',output='sos'),y); y=sig.sosfiltfilt(sig.butter(2,min(hi,SR/2.1)/(SR/2),'low',output='sos'),y)
    # lower the hiss between and after the sounds
    f,t,Z=sig.stft(y,SR,nperseg=1024); m=np.abs(Z); floor=np.percentile(m,12,axis=1,keepdims=True)*1.6
    if name in HISS and len(y)>.3*SR: Z*=np.clip((m-floor)/(m+1e-9),.12,1)
    y=sig.istft(Z,SR,nperseg=1024)[1][:len(y)]
    a=int(fade_in*SR); b=min(int(fade_out*SR),len(y)//3); y[:a]*=np.linspace(0,1,a); y[-b:]*=np.linspace(1,0,b)**2
    return loud(y,db)
def main(only):
    picks=json.load(open('picks.json'))
    for name,list_ in picks.items():
        if only and name not in only: continue
        for old in glob.glob(f'out/fx/{name}.*.mp3'): os.remove(old)
        for i,(k,at,n,*o) in enumerate(list_):
            o=o[0] if o else {}; y=librosa.load(f'clips/{k}.wav',sr=SR,mono=True,offset=max(0,at-.01),duration=n)[0]
            if o.get('semi'): y=librosa.resample(y,orig_sr=SR*2**(o['semi']/12),target_sr=SR)
            y=clean(y,name,o.get('in',.004),o.get('out',.06)); mp3(y,f'out/fx/{name}.{i}.mp3','72k'); print(name,i,k,round(len(y)/SR,2))
if __name__=='__main__': main(sys.argv[1:])
