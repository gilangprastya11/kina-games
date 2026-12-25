"""Packs all effects in one file with a list of places. Usage: pack.py <public/sounds>"""
import glob, os, sys, json, shutil
to=sys.argv[1]; os.makedirs(to+'/music',exist_ok=True); os.makedirs(to+'/nature',exist_ok=True); at=0; places={}; blob=b''
for f in sorted(glob.glob('out/fx/*.mp3')):
    name,n=os.path.basename(f)[:-4].rsplit('.',1); b=open(f,'rb').read()
    key=f'{name}.{n}' if name in('note','bow') else name
    places.setdefault(key,[]).append([len(blob),len(b)]); blob+=b
open(to+'/effects.bin','wb').write(blob); json.dump(places,open(to+'/effects.json','w'),separators=(',',':'))
for d in('music','nature'):
    for f in glob.glob(f'out/{d}/*.mp3'): shutil.copy(f,f'{to}/{d}/')
print(len(places),'sounds',len(blob)//1024,'kB',sorted(k for k in places if '.' not in k))
