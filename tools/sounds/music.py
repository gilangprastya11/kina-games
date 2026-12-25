"""Arranges the old folk tunes for a small toy orchestra of real instruments."""
import sys, json, glob, numpy as np, librosa
from notes import SR, play
from mix import Mix, loud, mp3, rng
T=json.load(open('tunes.json'))
CH={'C':(48,[60,64,67]),'F':(41,[60,65,69]),'G':(43,[59,62,67]),'Am':(45,[60,64,69])}
# chord for every 2 beats (every bar of 3 in the lullaby)
SONGS={
 'twinkle':(104,4,'C C F C F C G C C F C G C F C G C C F C F C G C'),
 'jacques':(108,4,'C C C C C C C C C C C C C C C C'),
 'lamb':(112,4,'C C C C G G C C C C C C G G C C'),
 'joy':(108,4,'C C C G C C C G C C C G C C G C'),
 'lullaby':(84,3,'C C F G G G G C'),
 'macdonald':(116,4,'C C F C C G C C C C F C C G C C C C C C C C C C C C F C C G C C'),
}
def shaker():
    return [librosa.load(f,sr=SR)[0] for f in sorted(glob.glob('inst/shaker/*HighFaster*'))]
def song(name):
    bpm,meter,ch=SONGS[name]; ch=ch.split(); b=60/bpm; notes=T[name]; total=sum(n['beats'] for n in notes); calm=name=='lullaby'
    pickup=1 if calm else 0; step=3 if calm else 2; intro=6 if calm else 8
    m=Mix((intro+2*total+4)*b+3); sh=shaker(); jit=lambda s=.006: rng.normal()*s
    def backing(at,chord,i,full):
        root,tri=CH[chord]
        m.add(play('bass',root-(12 if root>45 else 0)+0,1.0 if not calm else 1.6),at+jit(),.62,0,.08)
        if calm:
            for k,n in enumerate([tri[0],tri[1],tri[2],tri[1]+12,tri[2],tri[1]]): m.add(play('harp',n,2.2),at+k*b/2+jit(),.26+.05*(k==0),-.25,.35)
            if full: m.add(play('vibes',tri[2],2.5),at,.13,.3,.4)
        else:
            for k,n in enumerate([tri[0],tri[2],tri[1],tri[2]]): m.add(play('strum',n,.7),at+k*b/2+jit(),.27+.06*(k==0),-.35,.18)
            if full:
                for n in tri: m.add(play('pizz',n+12 if n<64 else n,.5),at+b+jit(),.15,.4,.25)
            for k in range(4): m.add(sh[(i*4+k)%len(sh)],at+k*b/2+jit(.004),.10+.05*(k%2),.5,.1)
    # a short hello before the tune
    order=['C','F','G','G'] if not calm else ['C','G']
    for i,c in enumerate(order): backing(i*step*b,c,i,False)
    for k,n in enumerate([84,88,91,96] if not calm else [84,88]): m.add(play('glock',n,1.5),(intro-2+k*.5)*b,.10,.2,.4)
    for verse in (0,1):
        t0=(intro+verse*total)*b
        if calm: t0-=verse*b  # the upbeat belongs to the last bar
        for i,c in enumerate(ch): backing(t0+(pickup+i*step)*b,c,i,verse==1 or i%2==1)
        at=t0
        for n in notes:
            d=n['beats']*b; p=n['midi']; v=.9+.1*np.sin(at*1.3)+(.08 if n['beats']>1 else 0)
            if calm:
                m.add(play('handchime' if verse==0 else 'vibes',p+12,d+1.2),at+jit(),.42*v,.05,.4)
                m.add(play('glock',p+24,d+1),at+jit(),.05*v,.3,.5)
            elif verse==0:
                m.add(play('marimba',p+12,d+.7,'med'),at+jit(),.62*v,.05,.22); m.add(play('glock',p+24,1.4),at+jit(),.10*v,.25,.35)
            else:
                m.add(play('flute',p+12,min(d*.95,.5)+.05),at+jit(),.36*v,-.1,.35); m.add(play('kalimba',p+12 if p<62 else p,d+.6),at+jit(),.40*v,.15,.25); m.add(play('glock',p+24,1.2),at+jit(),.07*v,.3,.35)
            at+=d
    end=(intro+2*total)*b
    if calm: end-=b
    for k,n in enumerate([72,76,79,84]): m.add(play('harp',n,3),end+k*.07,.3,-.2+.15*k,.4)
    m.add(play('bass',36,1.8),end,.55); m.add(play('glock',96,2),end+.3,.10,.2,.5)
    x=m.out(); x[:,-int(1.5*SR):]*=np.linspace(1,0,int(1.5*SR)); return loud(x,-20)
if __name__=='__main__':
    for n in (sys.argv[1:] or SONGS):
        want=len(SONGS[n][2].split())*(3 if n=='lullaby' else 2); have=sum(x['beats'] for x in T[n]); x=song(n); mp3(x,f'out/music/{n}.mp3'); print(n,'beats',have,'chords cover',want,round(x.shape[1]/SR,1),'s',flush=True)
