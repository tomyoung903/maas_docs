"""Only inputs and projections. No measurement directories are read."""
from pathlib import Path
import os,json,hashlib,zipfile,sys
d=Path(os.environ['VB'])/'frozen/residence1'
dest=Path('docs/virtual-b300/scheduling/residence-predictions.zip')
seal=json.loads((d/'seal.json').read_bytes())
include=['marker.cu','graph.py','residence.py','residence_data.py','residence_plan.py','residence_score.py','residence_trial.py',
    'RESIDENCE.md','placement.json','projection.json','residence-plan.json','Residence.lean','ResidenceChecks.lean']
assert set(include)==set(seal['content'])
def sha(b):return hashlib.sha256(b).hexdigest()
files={k:(d/k).read_bytes()for k in include}
assert all(sha(files[k])==seal['content'][k]for k in include)
files['seal.json']=(d/'seal.json').read_bytes()
files['verify.py']=Path(__file__).with_name('residence_verify.py').read_bytes()
files['lean-toolchain']=b'leanprover/lean4:v4.37.1\n'
files['SHA256.json']=(json.dumps({k:sha(v)for k,v in files.items()},sort_keys=True,indent=1)+'\n').encode()
with zipfile.ZipFile(dest,'w')as z:
    for k,data in sorted(files.items()):z.writestr(zipfile.ZipInfo(k),data,compress_type=zipfile.ZIP_DEFLATED,compresslevel=9)
with zipfile.ZipFile(dest)as z:
    assert z.testzip()is None
    if len(sys.argv)>1:
        target=Path(sys.argv[1])
        target.mkdir(exist_ok=False);z.extractall(target)
print(dest,len(files),dest.stat().st_size,sha(dest.read_bytes()))
