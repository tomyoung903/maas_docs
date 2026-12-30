"""Export a standalone offline check of the decode cache counterfactuals."""
from pathlib import Path
from hashlib import sha256
import os,sys,json,zipfile
vb=Path(os.environ['VB'])
out=Path('docs/virtual-b300/decode')
src=Path(__file__).resolve().parent
dest=out/'decode-replay.zip'
def sha(b):return sha256(b).hexdigest()
files={}
def take(k,path,expected=None):
    assert k not in files and k.isascii()and '..' not in k and not k.startswith('/')
    b=path.read_bytes()
    if expected is not None:assert sha(b)==expected,k
    files[k]=b
cache=vb/'frozen/cache202'
m=json.loads((cache/'manifest.json').read_bytes())
assert sha((cache/'manifest.json').read_bytes())=='61e5679a77808259eb6d32068a330af3deb7dbebdaedf691d478fdcec19d0010'
for k,h in m['assets'].items():
    take('frozen/mla1/'+k if '/'not in k else k,vb/'frozen/mla1'/k,h)
for k,h in m['code'].items():
    if k=='mla_cache_sweep.py':continue
    take(k,cache/k,h)
for k in ['mla_victim.py','mla_boundaries.py','step/AllCapacity.lean','step/DecodePartition.lean','step/Victim.lean','step/CacheSpan.lean','step/MlaSectors.lean']:
    take(k,vb/k)
for k in ['decode_trace.py','decode_partition.cpp','decode_check.mjs','decode_verify.py','decode_readme.md']:
    take({'decode_verify.py':'verify.py','decode_readme.md':'README.md'}.get(k,k),src/k)
for k in ['packets.mjs','margins.json','packets.bin']:take(k,out/k)
files['sites.json']=(json.dumps(m['sites'])+'\n').encode()
files['lean-toolchain']=files['step/lean-toolchain']
files['SHA256.json']=(json.dumps({k:sha(v)for k,v in files.items()},sort_keys=True,indent=1)+'\n').encode()
with zipfile.ZipFile(dest,'w')as z:
    for k,b in sorted(files.items()):z.writestr(zipfile.ZipInfo(k),b,compress_type=zipfile.ZIP_DEFLATED,compresslevel=9)
with zipfile.ZipFile(dest)as z:
    assert z.testzip()is None
    if len(sys.argv)>1:
        target=Path(sys.argv[1])
        target.mkdir(exist_ok=False);z.extractall(target)
print(dest,len(files),dest.stat().st_size,sha(dest.read_bytes()),flush=True)
