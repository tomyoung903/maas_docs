"""Assemble the pre-observation assignment experiment. Exclude any validation records."""
import sys,hashlib,json,zipfile,os
from pathlib import Path
vb=Path(os.environ['VB'])
web=Path('docs/virtual-b300/scheduling')
web.mkdir(exist_ok=True)
folder=vb/'frozen/allpairs1'
aux=vb/'frozen/exclusions1'
files={k:(folder/k).read_bytes()for k in ['allpairs_score.py','allpairs_plan.py','mask-plan.json','mask-all.json','projection.json']}
for k in ('README.md','exclusions.py','predict.py','exclusions.json','MaskDemand.lean','MaskProbe.lean'):
    files[k]=(aux/k).read_bytes()
files['lean-toolchain']=b'leanprover/lean4:v4.37.1\n'
files['SHA256.json']=(json.dumps({k:hashlib.sha256(v).hexdigest()for k,v in files.items()},sort_keys=True,indent=1)+'\n').encode()
name=web/'warp-predictions.zip'
with zipfile.ZipFile(name,'w',zipfile.ZIP_DEFLATED)as z:
    for k,v in sorted(files.items()):
        z.writestr(zipfile.ZipInfo(k),v,compress_type=zipfile.ZIP_DEFLATED,compresslevel=9)
with zipfile.ZipFile(name)as z:assert z.testzip()is None
print(name,name.stat().st_size,hashlib.sha256(name.read_bytes()).hexdigest())
