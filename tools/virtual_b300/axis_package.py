"""Make a deterministic copy of the frozen shape, probe and prediction records."""
from pathlib import Path
import hashlib,json,os,subprocess,tempfile,sys,zipfile
sha=lambda b:hashlib.sha256(b).hexdigest()
base=Path(os.environ['VB'])/'frozen'/'axis1'
target=Path('docs/virtual-b300/scheduling/axis-predictions.zip')
seal=(base/'seal.json').read_bytes()
assert sha(seal)=='a80c7ea9a428fb10e89877430181bb8456179e5d42b45248a0a95eaf616efe0d'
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
    subprocess.run([sys.executable,'-BSu','axis_verify.py',*sys.argv[1:]],cwd=path,check=True)
print(target,target.stat().st_size,sha(target.read_bytes()))
