"""Public machine inputs, commitments and counterfactual checks. No raw run paths."""
import os,json,sys,csv,zipfile,hashlib
from pathlib import Path
from collections import Counter
src=Path(os.environ['VB'])
f=src/'frozen'
v=src/'validation'
out=Path('docs/virtual-b300/memory')
out.mkdir(exist_ok=True)
def read(p):return json.loads(p.read_bytes())
def pack(x):return (json.dumps(x,sort_keys=True,separators=(',',':'))+'\n').encode()
def put(k,b):
    (out/k).write_bytes(b)
    print(k,len(b),hashlib.sha256(b).hexdigest())
groups=read(f/'panel1/placement.json')
assert groups==read(f/'wider1/placement.json')
items=[]
def emit(p,i):
    return dict(args=p['args'],key=p['key'],id=i,op=p['op'],code=p['code'])
for p in read(f/'panel1/tile-plan.json'):items.append(emit(p,len(items)))
for p in read(f/'wider1/plan.json')['jobs']:items.append(emit(p,len(items)))
assert len(items)==735 and len(set(tuple(x['args'])for x in items))==735
put('programs.json',pack(dict(inputs=items,placement=groups)))
assert [x['key']for x in items]==[x['key']for x in read(v/'panel1/rows.json')+read(f/'wider1/predictions.json')]
put('predicted.json',pack(dict(width=read(f/'wider1/predictions.json'),order=read(v/'wider1analysis/retime.json'))))
tables=[]
for folder,name in [('panel1','finite.csv'),('wider1','wide.csv')]:
    rows=list(csv.DictReader((f/folder/name).read_text().splitlines()))
    for j,x in enumerate(rows):
        assert int(x['index'])==j//3 and x['mode']==['cold','slots','finite'][j%3]
        tables.append({k:int(r)if k!='retired'else r for k,r in x.items()if k not in ('index','mode')})
assert len(tables)==2205
if len(sys.argv)>1:Path(sys.argv[1]).write_bytes(pack(tables))
