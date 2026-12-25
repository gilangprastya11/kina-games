"""Soft nature loops: even out sudden loud moments, keep them quiet and warm."""
import json, os, numpy as np, librosa, scipy.signal as sig
from mix import SR, mp3
os.makedirs('out/nature',exist_ok=True)
PICK={'birds':('397061',1500,250,7500),'farm':('245666',1500,150,7000),'waves':('164911',0,60,6500),'crickets':('134772',0,300,6500)}
for name,(k,_,lo,hi) in PICK.items():
    y=librosa.load(f'clips/{k}.wav',sr=SR,mono=False)[0]; y=np.atleast_2d(y)
    if len(y)==1: d=int(.011*SR); y=np.stack([y[0],np.pad(y[0],(d,0))[:y.shape[1]]*.9])
    y=y[:,:int(24*SR)]; b=sig.butter(2,[lo/(SR/2),hi/(SR/2)],'band',output='sos'); y=sig.sosfiltfilt(b,y)
    e=np.sqrt(sig.sosfiltfilt(sig.butter(1,1.2/(SR/2),output='sos'),(y**2).mean(0))+1e-9); m=np.median(e); y=y*np.minimum(1.6,(m/e)**.6)
    y=y*10**(-26/20)/np.sqrt((y**2).mean()); y=np.where(abs(y)>.6,np.sign(y)*.6,y); mp3(y,f'out/nature/{name}.mp3','72k'); print(name,round(y.shape[1]/SR,1),'peak',round(float(abs(y).max()),2),os.path.getsize(f'out/nature/{name}.mp3')//1024,'kB')
