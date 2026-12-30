"""Prepare a self-contained data and proof archive from the two prediction records."""
from pathlib import Path
import hashlib,json,sys,os,gzip,zipfile,subprocess,tempfile,shutil
from datetime import datetime
s=Path(__file__).resolve().parent
sys.path.insert(0,str(s))
v=Path(os.environ['VB'])
sys.path.insert(0,str(v))
from order_results import *
base=Path('docs/virtual-b300/scheduling')
dst=Path(sys.argv[1])
dst.mkdir(exist_ok=False,parents=True)
boards=sys.argv[2:]
assert boards in (['A'],['A','B'])
source=base/'order-predictions.zip'
assert digest(source.read_bytes())=='b798263499f83f3df69a28b6d4aa238440ff429c4598926c0f43216cadd0c3b6'
with zipfile.ZipFile(source)as z:
    files={k:z.read(k)for k in z.namelist()}
with zipfile.ZipFile(base/'residence-predictions.zip')as z:
    for k in ['residence-plan.json','residence_score.py','residence.py','placement.json']:
        assert z.read(k)==files[k]
    files['residence-seal.json']=z.read('seal.json')
    files['Residence.lean']=z.read('Residence.lean')
    files['residence_trial.py']=z.read('residence_trial.py')
for m in ['GridOrder','GridExport','GridBudget','GridEvidence','GridMinimal']:
    files[m+'.lean']=(v/'step'/(m+'.lean')).read_bytes()
for m in ['order_results.py','order_check.py','order_results.md']:files[m]=(s/m).read_bytes()
files['order_cross.py']=(v/'order_cross.py').read_bytes()
files['lean-toolchain']=b'leanprover/lean4:v4.37.1\n'
os.chdir(dst.resolve())
Path('placement.json').write_bytes(files['placement.json'])
old=json.loads(files['residence-plan.json'])
g=recover(json.loads(files['placement.json']))
view=dict(groups=g,old=sorted(set(n for _,n,_ in old['order'])),boards={})
for board in boards:
  panels={}
  for kind in ['residence','order']:
    plan=json.loads(files[kind+'-plan.json'])
    d=v/'validation'/(kind+('1'if board=='A'else'1b'))
    obs=json.loads((d/'observed.json').read_bytes())
    assert obs['board']==board and obs['plan']==digest(pack(plan))
    assert datetime.fromisoformat(obs['started'])>datetime.fromisoformat(obs['committed'])
    name=kind+'-'+board
    files[name+'.xz'],h=encode(plan,obs)
    meta={k:obs[k]for k in ('capacity','values','plan','committed','started','sm','cc','output','board')}
    meta['blocks']=h
    files[name+'.json']=pack(meta)
    data=inspect(plan,files[name+'.xz'],meta)
    result,study=audit(plan,old,g,data,kind=='order')
    assert pack(result)==(d/'scores.json').read_bytes()
    del data
    files[name+'-scores.json']=pack(result)
    record=dict(study,hash=h)
    if kind=='order':
        raw=compact(plan,obs)
        record.update(stats=result['stats'],wire=digest(raw))
        files[name+'.bin']=gzip.compress(raw,compresslevel=9,mtime=0)
    panels[kind]=record
    print(name,len(files[name+'.xz']),study['total'],study['normal'],study['marker'],flush=True)
    del obs
  panels['sameFirst']=panels['residence']['first']==panels['order']['first']
  view['boards'][board]=panels
files['study.json']=pack(view)
files['study-files.json']=pack({k:digest(b)for k,b in files.items()})
out=Path('order-results.zip')
with zipfile.ZipFile(out,'w')as z:
    for k,b in sorted(files.items()):
        z.writestr(zipfile.ZipInfo(k),b,zipfile.ZIP_STORED if k.endswith('.xz')else zipfile.ZIP_DEFLATED,compresslevel=9)
with zipfile.ZipFile(out)as z:
    assert z.testzip()is None
    z.extractall('replay')
print('archive',len(files),out.stat().st_size,digest(out.read_bytes()),flush=True)
print('review in',Path.cwd())
