"""Chimes, fanfares and single notes, all from real instruments."""
import glob, numpy as np, librosa
from notes import SR, play, bank
from mix import Mix, loud, mp3, rng
def fx(name,seconds,parts,db=-18,rate='80k'):
    m=Mix(seconds)
    for p in parts: m.add(*p)
    x=m.out(); k=int(.25*SR); x[:,-k:]*=np.linspace(1,0,k); mp3(loud(x,db),f'out/fx/{name}.mp3',rate); print(name,seconds)
f=lambda p: librosa.load(p,sr=SR)[0]
tree=sorted(glob.glob('inst/marktree/*.wav')); up=f([t for t in tree if 'fastAsc' in t][0]); claps=[f(c) for c in sorted(glob.glob('inst/claps/Clap*'))]; tri=play('handchime',96,1.5); bells=[f(b) for b in sorted(glob.glob('inst/belltree/*'))]
tidy=lambda y,s: (lambda z: z*np.concatenate([np.ones(max(0,len(z)-SR//4)),np.linspace(1,0,min(len(z),SR//4))]))(librosa.effects.trim(y,top_db=35)[0][:int(s*SR)])/np.abs(y).max()
G=lambda n,l=1.4: play('glock',n,l); M=lambda n,l=.8: play('marimba',n,l,'med'); H=lambda n,l=2: play('harp',n,l); P=lambda n: play('pizz',n,.6)
for i,(a,b,c) in enumerate([(88,91,96),(84,91,96),(91,88,96)]):
    fx(f'chime.{i}',1.7,[(G(a),0,.3,-.2,.4),(G(b),.08,.3,0,.4),(G(c,1.6),.16,.32,.2,.45),(H(a-12),0,.18,0,.3)],-20)
for i,(a,b) in enumerate([(79,84),(76,84),(84,88)]):
    fx(f'good.{i}',1.3,[(M(a),0,.6,-.1,.25),(M(b),.11,.7,.1,.25),(G(a+12,1),0,.12,0,.35),(G(b+12,1.1),.11,.14,.1,.4)],-19)
for i,notes in enumerate([(67,72,76,79,84),(72,76,79,84,88),(72,79,76,84,91)]):
    parts=[]; t=0
    for k,n in enumerate(notes):
        last=k==4; t=k*.11+(.06 if last else 0)
        parts+=[(M(n,.8 if not last else 1.2),t,.55,-.1,.25),(G(n+12,1.4),t,.13,.2,.4),(P(n),t,.25,.3,.3)]
    for n in (60,64,67,72): parts.append((H(n,2.2),t+.01*(n%5),.3,-.3+.05*(n%7),.35))
    parts+=[(play('bass',36,1.2),t,.5,0,.1),(tidy(up,1.8),t-.1,.16,.3,.4),(tidy(tri,1.5),t,.10,.4,.4)]
    for k in range(5): parts.append((tidy(claps[k],.3),t+.32+.17*k,.30,(-1)**k*.5,.35))
    fx(f'tada.{i}',2.9,parts,-20)
for i in range(2): fx(f'twinkle.{i}',1.9,[(tidy(up if i==0 else bells[i],1.8),0,.5,0,.4),(G(96,1),.25,.12,.2,.5),(G(100,1),.4,.12,-.2,.5)],-23)
# single notes: a soft toy xylophone for the games, and a real violin
for n in range(60,103,3):
    m=Mix(1.5); m.add(play('marimba',n,1.1,'med') if n<=90 else play('xylo',n,.8,'pp'),0,.6 if n<=90 else .5,0,.22); m.add(play('glock',n+(12 if n<79 else 0),1.4),0,.13 if n<79 else .3,0,.3)
    x=m.out().mean(0); x[-SR//4:]*=np.linspace(1,0,SR//4); mp3(loud(x,-19),f'out/fx/note.{n}.mp3','64k')
for n in range(64,95,3):
    y=play('violin',n,1.15,'_p',.35); a=int(.05*SR); y=y[int(.03*SR):]; y[:a]*=np.linspace(0,1,a); m=Mix(1.5); m.add(y,0,.6,0,.3); x=m.out().mean(0); x[-SR//4:]*=np.linspace(1,0,SR//4); mp3(loud(x,-21),f'out/fx/bow.{n}.mp3','64k')
