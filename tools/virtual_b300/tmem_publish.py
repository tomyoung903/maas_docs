"""Make a deterministic copy of the frozen Tensor Memory probe and prediction records."""
from pathlib import Path
import hashlib,json,os,subprocess,tempfile,sys,zipfile
sha=lambda b:hashlib.sha256(b).hexdigest()
base=Path(os.environ['VB'])/'frozen'/'tmem1'
target=Path('docs/virtual-b300/decode/tmem-predictions.zip')
seal=(base/'seal.json').read_bytes()
assert sha(seal)=='a0cf74bb234a0a76aa0390c3003a8510a8812fdec27f6d05884348f9f2628d35'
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
    subprocess.run([sys.executable,'-BSu','tmem_verify.py',*sys.argv[1:]],cwd=path,check=True)
print(target,target.stat().st_size,sha(target.read_bytes()))
