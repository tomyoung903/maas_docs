"""Release independent browser checks and the fixed-order replay."""
import os,sys,subprocess,tempfile,json,hashlib,zipfile
from pathlib import Path
src=Path(os.environ['VB'])
root=Path('docs/virtual-b300/memory')
lib=Path(__file__).resolve().parent
files={name:(root/name).read_bytes()for name in ('panels.mjs','programs.json','predicted.json')}
files['capacity.json']=(root.parent/'benchmarks/capacity.json').read_bytes()
with tempfile.TemporaryDirectory()as td:
    tmp=Path(td)/'targets.json'
    subprocess.run([sys.executable,'-BS',lib/'memory_pack.py',tmp],check=True)
    files['targets.json']=tmp.read_bytes()
for name in ('programs.json','predicted.json'):assert files[name]==(root/name).read_bytes()
for k in ['wide.csv','plan.json']:
    files[k]=(src/'frozen/wider1'/k).read_bytes()
    with zipfile.ZipFile(root.parent/'benchmarks/width-predictions.zip')as z:assert z.read(k)==files[k]
files['Retiming.lean']=(src/'step/Retiming.lean').read_bytes()
files['pressure_retime.py']=(src/'pressure_retime.py').read_bytes()
files['pressure_plan.py']=(src/'frozen/wider1/pressure_plan.py').read_bytes()
for k,fn in [('memory_check.mjs','memory_check.mjs'),('retime.py','memory_retime.py'),('README.md','memory_read.md')]:
    files[k]=(lib/fn).read_bytes()
files['lean-toolchain']=b'leanprover/lean4:v4.37.1\n'
def sha(b):return hashlib.sha256(b).hexdigest()
files['SHA256.json']=(json.dumps({k:sha(v)for k,v in files.items()},sort_keys=True,indent=1)+'\n').encode()
dest=root/'memory-replay.zip'
with zipfile.ZipFile(dest,'w')as z:
    for k,b in sorted(files.items()):z.writestr(zipfile.ZipInfo(k),b,compress_type=zipfile.ZIP_DEFLATED,compresslevel=9)
with zipfile.ZipFile(dest)as z:
    assert z.testzip()is None
    if len(sys.argv)>1:
        target=Path(sys.argv[1])
        target.mkdir(exist_ok=False)
        z.extractall(target)
print(len(files),dest,dest.stat().st_size,sha(dest.read_bytes()))
