"""Writes the list of everybody whose recordings are used."""
import json, sys
from db import load
d=load(); p=json.load(open('picks.json')); nature={'birds':'397061','farm':'245666','waves':'164911','crickets':'134772'}
use={}
for n,l in p.items():
    for k,*_ in l: use.setdefault(k,set()).add(n)
for n,k in nature.items(): use.setdefault(k,set()).add(n)
# Found on Freesound itself, not in the FSD50K collection.
d.update({'391895':dict(title='Beijo_no_Rosto.wav',by='EdinaldoApSantos'),'491475':dict(title='07-LittleKiss.wav',by='by.hathor'),'734661':dict(title='Kiss - Polite',by='Vrymaa'),'245922':dict(title='Wooden blocks falling 2.wav',by='sophiehall3535'),'746613':dict(title='Wooden Blocks falling, close aspect, fast',by='rylandbrooks')})
o=['# Where the sounds come from','','Every recording here was given away for free use (Creative Commons Zero, "CC0").','Nobody has to be named, but thank you!','','## Instruments','','The songs, chimes, xylophone, violin, boing, horn, elephant and dinosaur are made','from real instruments of two free collections by Sam Gossner and friends:','','- [VCSL, the Versilian Community Sample Library](https://github.com/sgossner/VCSL)','- [VSCO 2 Community Edition](https://github.com/sgossner/VSCO-2-CE)','','The tunes are old folk songs that belong to everybody.','','## Animals, people and things','','From [Freesound](https://freesound.org), most by way of the FSD50K collection.','','| Used for | Recording | Made by |','| --- | --- | --- |']
for k,n in sorted(use.items(),key=lambda x:sorted(x[1])): t=d[k]['title'].replace('|','/').strip(); o.append(f"| {', '.join(sorted(n))} | [{t}](https://freesound.org/s/{k}/) | {d[k]['by']} |")
o+=['','Whoosh, ticks and the chick were made with tools/sounds.' if False else 'The chick\'s peeping is computed.','']
open(sys.argv[1]+'/CREDITS.md','w',encoding='utf8',newline='\n').write('\n'.join(o)); print(len(use),'recordings')
