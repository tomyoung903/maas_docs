"""Release the frozen prediction package only. Never read measurement directories."""
import os,sys,json,hashlib,zipfile,shutil
from pathlib import Path
src=Path(os.environ['VB'])/'frozen/wider1'
dest=Path('docs/virtual-b300/benchmarks/width-predictions.zip')
hashdata=lambda b:hashlib.sha256(b).hexdigest()
seal=json.loads((src/'seal.json').read_bytes())
files={'seal.json':(src/'seal.json').read_bytes()}
for group in ['content','code','model','source']:
    for k,h in seal[group].items():
        if k in ['guard.py','wider-plan.json']:continue
        assert Path(k).name==k
        files[k]=(src/k).read_bytes()
        assert hashdata(files[k])==h
files['lean-toolchain']=b'leanprover/lean4:v4.37.1\n'
for k,v in [('verify.py','wider_verify.py'),('README.md','wider_notes.md')]:
    files[k]=Path(__file__).with_name(v).read_bytes()
files['SHA256.json']=(json.dumps({k:hashdata(v)for k,v in files.items()},sort_keys=True,indent=1)+'\n').encode()
with zipfile.ZipFile(dest,'w')as z:
    for k,b in sorted(files.items()):
        z.writestr(zipfile.ZipInfo(k),b,compress_type=zipfile.ZIP_DEFLATED,compresslevel=9)
with zipfile.ZipFile(dest)as z:
    assert z.testzip()is None
    if len(sys.argv)>1:
        target=Path(sys.argv[1])
        target.mkdir(exist_ok=False)
        z.extractall(target)
print(len(files),dest,dest.stat().st_size,hashdata(dest.read_bytes()))
