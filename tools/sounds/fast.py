"""The model's own sound preparation, on the graphics card."""
import torch, numpy as np
def mel(w,P):
    F=P.feature_extractor; n=F.nb_max_samples; fused=F.truncation=='fusion'; x=[]
    for y in w:
        y=np.asarray(y,dtype=np.float32)[:n]; y=np.tile(y,max(1,n//len(y))); x.append(np.pad(y,(0,n-len(y))))
    x=torch.from_numpy(np.stack(x)).cuda(); win=torch.hann_window(F.fft_window_size,periodic=True).cuda()
    s=torch.stft(x,F.fft_window_size,F.hop_length,window=win,center=True,pad_mode='reflect',return_complex=True).abs()**2
    f=torch.from_numpy(np.asarray(F.mel_filters if fused else F.mel_filters_slaney,dtype=np.float32)).cuda()
    m=10*torch.log10(torch.clamp(torch.einsum('bft,fm->btm',s,f),min=1e-10)); m=m[:,None]
    return m.repeat(1,4,1,1) if fused else m
if __name__=='__main__':
    from transformers import ClapProcessor
    P=ClapProcessor.from_pretrained('clap'); r=np.random.default_rng(1); w=[r.normal(size=40000)*np.hanning(40000)*.3,np.sin(np.arange(90000)*.05)*.4]
    a=P(audio=w,sampling_rate=48000,return_tensors='pt')['input_features']; b=mel(w,P).cpu(); print(a.shape,b.shape,'largest difference',float((a-b).abs().max()),'mean',float((a-b).abs().mean()))
