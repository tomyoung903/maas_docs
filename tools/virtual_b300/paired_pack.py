"""Build an offline precommit for the paired vLLM decode test."""
from pathlib import Path
import sys,os,hashlib,json,zipfile
v=Path(os.environ['VB'])
tools=Path(__file__).resolve().parent
page=Path('docs/virtual-b300/decode')
dst=page/'decode-predictions.zip'
source=v/'frozen/repeat90'
test=v/'frozen/decode1'
files={}
def sha(b):return hashlib.sha256(b).hexdigest()
def add(k,f,h=None):
    assert k.isascii() and k not in files and not k.startswith('/') and '..'not in k
    b=f.read_bytes()
    if h:assert sha(b)==h,k
    files[k]=b
def get(f):return json.loads(f.read_bytes())
m=get(source/'manifest.json');s=get(test/'seal.json')
assert s['model']=='310c4feac80927d3674902f49dd0ec6622275b09831c20697b3e69839cefb734'
assert len(s['traces'])==180 and len(m['inputs'])==s['n']==90
add('frozen/repeat90/manifest.json',source/'manifest.json',s['model'])
add('frozen/retrospective/headers.json',v/'frozen/retrospective/headers.json',m['headers'])
for u in get(v/'frozen/retrospective/headers.json').values():
    assert set(u)=={'op','nodes','t','d'} and all(not set(n)-{'op','binary','local','dynamic','maxThreads','regs','grid','static','occupancy','sig','count','cluster','block'}for n in u['nodes'])
for f,h in m['assets'].items():add('frozen/mla1/'+f,v/'frozen/mla1'/f,h)
for f,h in m['code'].items():add('frozen/repeat90/'+f,source/f,h)
for f,h in s['traces'].items():add('frozen/repeat90/rows/'+f,source/'rows'/f,h)
add('frozen/decode1/seal.json',test/'seal.json')
for f,h in s['includes'].items():
    add('frozen/decode1/'+f,test/f,h)
for k,h in s['source'].items():
    if k!='guard.py':assert s['includes'][k]==h
assert 'guard.py' not in s['includes']
files['lean-toolchain']=files['frozen/mla1/step/lean-toolchain']
add('verify.py',tools/'paired_check.py')
add('README.md',tools/'paired_readme.md')
files['SHA256.json']=(json.dumps({f:sha(b) for f,b in files.items()},sort_keys=True,indent=1)+'\n').encode()
with zipfile.ZipFile(dst,'w')as z:
    for k,b in sorted(files.items()):z.writestr(zipfile.ZipInfo(k),b,compress_type=zipfile.ZIP_DEFLATED,compresslevel=9)
with zipfile.ZipFile(dst)as z:
    assert z.testzip()is None
    if len(sys.argv)>1:
        path=Path(sys.argv[1]);path.mkdir(exist_ok=False)
        z.extractall(path)
subset={k:s[k]for k in ('utc','model','n','arms')}
subset.update(seal=sha(files['frozen/decode1/seal.json']),zip=sha(dst.read_bytes()),forecast=s['includes']['predictions.json'],
  draws=get(test/'predictions.json'))
web=page/'paired.json'
web.write_text(json.dumps(subset,separators=(',',':'),sort_keys=True)+'\n')
print(len(files),'files',dst,dst.stat().st_size,sha(dst.read_bytes()),flush=True)
print(web,web.stat().st_size,sha(web.read_bytes()),flush=True)
