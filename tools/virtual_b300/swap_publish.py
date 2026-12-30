"""Make a deterministic copy of the frozen address-sharing probe and prediction records."""
from pathlib import Path
import hashlib,json,os,subprocess,tempfile,sys,zipfile
sha=lambda b:hashlib.sha256(b).hexdigest()
base=Path(os.environ['VB'])/'frozen'/'swap1'
target=Path('docs/virtual-b300/decode/swap-predictions.zip')
seal=(base/'seal.json').read_bytes()
assert sha(seal)=='7d1786bf7d82e229d08483731b749c4020f95207f8b5f560f9d37f8f027ce386'
m=json.loads(seal)
with zipfile.ZipFile(target,'w')as z:
    for k,v in sorted(dict(m['content'],**{'seal.json':sha(seal)}).items()):
        assert not Path(k).is_absolute() and '..' not in Path(k).parts
        b=(base/k).read_bytes()
        assert sha(b)==v,k
        z.writestr(zipfile.ZipInfo(k),b,zipfile.ZIP_DEFLATED,compresslevel=9)
with zipfile.ZipFile(target)as z, tempfile.TemporaryDirectory()as path:
    assert z.testzip()is None
    z.extractall(path)
    subprocess.run([sys.executable,'-BSu','swap_verify.py',*sys.argv[1:]],cwd=path,check=True)
print(target,target.stat().st_size,sha(target.read_bytes()))
