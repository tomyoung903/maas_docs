"""Build the reproducible cold, placement and capacity clocks for the archived FP8 products."""
import os,hashlib,json,zipfile,csv,sys
from pathlib import Path
vb=Path(os.environ['VB'])
pub=Path('docs/virtual-b300/benchmarks')
d=vb/'frozen/panel1';r=vb/'validation/panel1'
def sha(b):return hashlib.sha256(b).hexdigest()
def pack(v):return (json.dumps(v,sort_keys=True,separators=(',',':'))+'\n').encode()
def read(d,key):return json.loads((d/key).read_bytes())
seal=read(d,'seal.json')
files={k:(d/k).read_bytes()for k in [*seal['files'],'seal.json']}
for k,h in seal['files'].items():assert sha(files[k])==h
plans=read(d,'tile-plan.json')
prior=read(vb/'validation/retrospective','samples.json')['rows']
times={p['key']:dict(samples=prior[p['key']]['samples'])for p in plans}
assert len(times)==546 and sum(len(v['samples'])for v in times.values())==13326
files['samples.json']=pack(dict(rows=times))
for name in ['compared.csv','distance.json','rows.json','scores.json']:files[name]=(r/name).read_bytes()
for name in ['panel_observations.py','panel_compare.py','packet_reuse.py']:files[name]=(vb/name).read_bytes()
for name in 'LRUStack PanelDemand PanelObserved BudgetPanels BudgetRun'.split():
    files[name+'.lean']=(vb/'step'/(name+'.lean')).read_bytes()
files['lean-toolchain']=b'leanprover/lean4:v4.37.1\n'
for name,fn in [('README.md','capacity_notes.md'),('verify.py','capacity_verify.py')]:
    files[name]=Path(__file__).with_name(fn).read_bytes()
files['SHA256.json']=pack({k:sha(v)for k,v in files.items()})
dest=pub/'capacity.zip'
with zipfile.ZipFile(dest,'w')as z:
    for k,b in sorted(files.items()):z.writestr(zipfile.ZipInfo(k),b,compress_type=zipfile.ZIP_DEFLATED,compresslevel=9)
with zipfile.ZipFile(dest)as z:
    assert z.testzip()is None
    if len(sys.argv)>1:
        target=Path(sys.argv[1])
        target.mkdir(exist_ok=False)
        z.extractall(target)
print(len(files),dest,dest.stat().st_size,sha(dest.read_bytes()))
items=[]
for i,(p,x,t,c) in enumerate(zip(plans,read(r,'rows.json'),read(r,'distance.json'),csv.DictReader((r/'compared.csv').read_text().splitlines()),strict=True)):
    assert i==x['id']==t['i']==int(c['id'])and x['key']==p['key']
    a=p['args']
    assert t['threshold']==int(c['minimum'])
    items.append(dict(x,tileM=a[3],tileN=a[4]*a[6],group=a[5]*a[6],minimum=t['threshold'],witness=t['witness'],hits=t['hits'],
       requests=t['requests'],ticks=int(c['ticks']),below=int(c['belowTicks']),belowBytes=int(c['belowBytes']),samples=times[p['key']]['samples']))
payload=pack(dict(rows=items,scores=read(r,'scores.json')))
(pub/'capacity.json').write_bytes(payload)
print('chart bytes',len(payload),sha(payload))
