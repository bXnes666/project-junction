# usage: python3 bake.py save.json [tracker.html]   -> embeds the profiles from a save file as the built-in lore
import json,re,sys
save=sys.argv[1];path=sys.argv[2] if len(sys.argv)>2 else 'tracker.html'
d=json.load(open(save))
LIM={'text':8000,'nick':80,'franchise':80,'affil':800,'align':80,'abilities':1500}
k=lambda n:re.sub(r'\s+',' ',str(n).strip()).lower()
out={}
for b in d['bios']:
    o={'name':str(b['name'])[:80]}
    for f,n in LIM.items(): o[f]=str(b.get(f) or '').strip()[:n]
    if any(o[f] for f in LIM): out[k(b['name'])]=o
extra=0;al={}
for r in d.get('names') or []:
    to=k(r.get('to',''))
    if to not in out: continue
    for a in [r.get('from'),r.get('folder'),r.get('internal'),*(r.get('aliases') or [])]:
        if a and k(a) not in out and k(a)!=to: al[k(a)]=to;extra+=1
js=json.dumps({'b':out,'a':al},ensure_ascii=False,separators=(',',':')).replace('<','\\u003c').replace('\u2028','\\u2028').replace('\u2029','\\u2029')
s=open(path).read()
a=s.index('/*LORE*/');b=s.index('/*END*/')
s=s[:a]+'/*LORE*/'+js+s[b:]
open(path,'w').write(s)
print('baked',len({k(b['name']) for b in d['bios'] if k(b['name']) in out}),'profiles,',extra,'extra name keys,',len(js)//1024,'KB')
