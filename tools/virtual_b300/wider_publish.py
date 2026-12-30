"""Package board-specific observations alongside the byte-identical width prediction files."""
import json,hashlib,os,sys,zipfile,tempfile,subprocess
from pathlib import Path
home=Path(os.environ['VB'])
sys.path.insert(0,str(home))
from width_checks import test,make_lean,witness
from pressure_score import pack,get
root=Path('docs/virtual-b300')
dest=root/'widths';dest.mkdir(exist_ok=True)
tools=Path(__file__).resolve().parent
archive=root/'benchmarks/width-predictions.zip'
def digest(b):return hashlib.sha256(b).hexdigest()
assert digest(archive.read_bytes())=='717bcf5149430d8392c3a37b0fa41a793f2860d76f19710068850dc9cdfc9cd9'
with zipfile.ZipFile(archive)as z:
    files={k:z.read(k)for k in z.namelist()}
d=home/'frozen/wider1'
for k in files:
    if (d/k).exists():assert (d/k).read_bytes()==files[k],k
witness(d)
data=dict(seal=digest(files['seal.json']),plan=digest(files['plan.json']),predictions=get(d),
   published='4d9c5fab4bf2281210ea8c688a5298a5c21b36e0',boards=[])
for k in ('WidthClock','WidthWitness','WidthChoice','WidthGrid'):
    files[k+'.lean']=(home/'step'/(k+'.lean')).read_bytes()
files['pressure_retime.py']=(home/'pressure_retime.py').read_bytes()
files['retime.json']=(home/'validation/wider1analysis/retime.json').read_bytes()
files['width_checks.py']=(home/'width_checks.py').read_bytes()
files['RESULTS.md']=(tools/'wider_result_notes.md').read_bytes()
assert sys.argv[1:]in (['A'],['A','B'])
if len(sys.argv)==3:files['WidthShared.lean']=(home/'step/WidthShared.lean').read_bytes()
for b in sys.argv[1:]:
    path=home/'validation'/('wider1'if b=='A'else'wider1b')
    raw=(path/'observed.json').read_bytes()
    obs=json.loads(raw)
    xs,gs,res=test(d,b,obs)
    assert pack(res['report'])==(path/'scores.json').read_bytes()and obs['board']==b
    files['trials-'+b+'.json']=raw
    files['outcome-'+b+'.json']=pack(res)
    files['WidthResults'+b+'.lean']=make_lean(b,xs,gs,res)
    data['boards'].append(dict(id=b,started=obs['started'],checked=obs['checked'],samples=
      [r['samples']if r['status']=='matched'else None for r in obs['rows']],supplied=res))
files['width-hashes.json']=pack({k:digest(v)for k,v in files.items()})
out=dest/'width-results.zip'
with zipfile.ZipFile(out,'w')as z:
    for k,b in sorted(files.items()):z.writestr(zipfile.ZipInfo(k),b,compress_type=zipfile.ZIP_DEFLATED,compresslevel=9)
(dest/'trials.json').write_bytes(pack(data))
print('records',len(files),'size',out.stat().st_size,digest(out.read_bytes()),'json',len(pack(data)),flush=True)
with tempfile.TemporaryDirectory()as td:
    with zipfile.ZipFile(out)as z:
        assert z.testzip()is None
        z.extractall(td)
    subprocess.run([sys.executable,'-BSu','width_checks.py','--lean','--retime'],cwd=td,check=True)
