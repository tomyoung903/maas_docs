"""Build a deterministic archive of the frozen untimed profiler comparison."""
from pathlib import Path
import hashlib,json,os,subprocess,tempfile,sys,zipfile
sha=lambda b:hashlib.sha256(b).hexdigest()
base=Path(os.environ['VB'])/'frozen'/'meters1'
target=Path('docs/virtual-b300/archive/traffic-predictions.zip')
seal=(base/'seal.json').read_bytes()
assert sha(seal)=='6b53f6f139ae6ded04a89d0d1f7522243af456033d83560c0e58698cedba16bb'
m=json.loads(seal)
with zipfile.ZipFile(target,'w')as z:
    for k,v in sorted(dict(m['content'],**{'seal.json':sha(seal)}).items()):
        assert Path(k).name==k
        b=(base/k).read_bytes()
        assert sha(b)==v,k
        z.writestr(zipfile.ZipInfo(k),b,zipfile.ZIP_DEFLATED,compresslevel=9)
with zipfile.ZipFile(target)as z, tempfile.TemporaryDirectory()as path:
    assert z.testzip()is None
    z.extractall(path)
    subprocess.run([sys.executable,'-BSu','range_verify.py',*sys.argv[1:]],cwd=path,check=True)
print(target,target.stat().st_size,sha(target.read_bytes()))

book=json.loads((base/'programs.json').read_bytes())
counts=json.loads((base/'counts.json').read_bytes())
p=json.loads((base/'range-plan.json').read_bytes())
bundle=[]
for b,c,t in zip(book,counts,p['tasks'],strict=True):
    assert b['id']==c['id']==t['id']
    bundle.append(dict(**b,counts=c,op=t['op']))
assert len(bundle)==38
q=target.with_name('traffic.json')
q.write_bytes((json.dumps(bundle,sort_keys=True,separators=(',',':'))+'\n').encode())
print(q,sha(q.read_bytes()))
