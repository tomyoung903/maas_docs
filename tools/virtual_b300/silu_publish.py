"""Build a deterministic archive of the frozen SiLU comparison."""
from pathlib import Path
import hashlib,json,os,subprocess,tempfile,sys,zipfile
sha=lambda b:hashlib.sha256(b).hexdigest()
base=Path(os.environ['VB'])/'frozen'/'silu1'
target=Path('docs/virtual-b300/archive/silu-predictions.zip')
seal=(base/'seal.json').read_bytes()
assert sha(seal)=='185b94e5502c73f31da5e6eeaf12559024c6170ecad599ff93319cf92b05130e'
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
    subprocess.run([sys.executable,'-BSu','silu_verify.py',*sys.argv[1:]],cwd=path,check=True)
print(target,target.stat().st_size,sha(target.read_bytes()))
