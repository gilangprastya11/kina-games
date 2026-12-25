import json,csv,glob,re
B='fsd/'
def load():
    lab={}
    for part in('dev','eval'):
        for r in csv.DictReader(open(glob.glob(B+f'**/{part}.csv',recursive=True)[0])): lab[r['fname']]=(part,r['labels'])
    out={}
    for part in('dev','eval'):
        d=json.load(open(glob.glob(B+f'**/{part}_clips_info_FSD50K.json',recursive=True)[0],encoding='utf8'))
        for k,v in d.items():
            if 'zero' in v['license'] or 'publicdomain' in v['license']:
                out[k]=dict(part=part,labels=lab[k][1],title=v['title'],tags=v['tags'],desc=v['description'],by=v['uploader'],license=v['license'])
    return out
