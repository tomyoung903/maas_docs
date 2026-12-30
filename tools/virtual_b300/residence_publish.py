"""Package the original residence probes, both runs, the history comparison and its proofs."""
from pathlib import Path
from zipfile import ZipFile,ZIP_DEFLATED,ZipInfo
import tempfile,sys,shutil,os,json,hashlib,subprocess
vb=Path(os.environ['VB'])
wd=Path(__file__).resolve().parent
dst=Path('docs/virtual-b300/scheduling/residence-results.zip')
base=vb/'frozen/residence1'
variant=vb/'frozen/primer1'
sha=lambda v:hashlib.sha256(v).hexdigest()
with tempfile.TemporaryDirectory()as p:
    d=Path(p)
    seal=json.loads((base/'seal.json').read_bytes())
    for k in ['seal.json',*seal['content']]:shutil.copy(base/k,d)
    for k in ['axis_plan.py','ordering.py','primer_plan.py','primer_score.py','PRIMER.md']:shutil.copy(variant/k,d)
    shutil.copy(variant/'seal.json',d/'primer-seal.json')
    for name,letter in [('residence1','A'),('residence1b','B')]:
        for k,w in [('observed',''),('scores','-scores')]:
            shutil.copy(vb/'validation'/name/(k+'.json'),d/(letter+w+'.json'))
    for k in ['residence_results.py','history_emit.py']:shutil.copy(wd/k,d)
    shutil.copy(wd/'residence_results.md',d/'README.md')
    shutil.copy(vb/'step/PlacementHistory.lean',d)
    (d/'lean-toolchain').write_text('leanprover/lean4:v4.37.1\n')
    subprocess.run([sys.executable,'-BSu','-c','import residence_results as r; r.verify(r.Path("."))'],cwd=d,check=True)
    files={k.name:k.read_bytes()for k in d.iterdir()}
    files['SHA256.json']=(json.dumps({k:sha(v)for k,v in files.items()},sort_keys=True,indent=2)+'\n').encode()
    with ZipFile(dst,'w')as z:
        for k,b in sorted(files.items()):
            z.writestr(ZipInfo(k),b,ZIP_DEFLATED,compresslevel=9)
with ZipFile(dst)as z,tempfile.TemporaryDirectory()as path:
    assert z.testzip()is None
    z.extractall(path)
    subprocess.run([sys.executable,'-BSu','residence_results.py',*sys.argv[1:]],cwd=path,check=True)
print(dst,len(files),dst.stat().st_size,sha(dst.read_bytes()))
