"""Keep the original prediction zip unchanged. Repackage its contents with separate observations."""
from pathlib import Path
from zipfile import ZipFile,ZIP_DEFLATED,ZipInfo
import sys,hashlib,shutil,json,tempfile
from statistics import median
root,site,*names=sys.argv[1:];root=Path(root);site=Path(site)
sys.path.insert(0,str(root/'step'))
from operator_evidence import validate
from operator_recheck import raw,sha
def canon(d):return (json.dumps(d,sort_keys=True,separators=(',',':'))+'\n').encode()
def h(b):return hashlib.sha256(b).hexdigest()
dest=site/'benchmarks'
with ZipFile(dest/'predictions.zip')as z:files={q:z.read(q)for q in z.namelist()}
assert h(files['seal.json'])=='8a8fd6bd3174bdb90ca6cfd2bd7e3e9246939f9b7728bd48275843f35147e98a'
files['PLAN.md']=files.pop('README.md')
for p in ['hold_trial.py','graph.py','measure.py','suite.py']:files[p]=(root/p).read_bytes()
files['operator_recheck.py']=(root/'step'/'operator_recheck.py').read_bytes()
files['verify.py']=(root/'step'/'operator_evidence.py').read_bytes()
files['README.md']=(root/'step'/'OPERATOR.md').read_bytes()
scores={};boards={}
for name in names:
    v=root/'validation'/name
    obs=raw(v/'observed.json');board=obs['board']
    assert board not in boards and board in 'AB'
    boards[board]=obs
    files['board-'+board+'.json']=(v/'observed.json').read_bytes()
    files['activity-'+board+'.json']=(v/'activity.json').read_bytes()
with tempfile.TemporaryDirectory()as s:
    d=Path(s)
    for p,b in files.items():(d/p).write_bytes(b)
    for board in sorted(boards):
        res=validate(d,board)
        print(board,res['tasks'],res['operators'],res['stream']['mape'])
        scores[board]=res
assert scores
files['results.json']=canon(scores)
files['SHA256.json']=canon({p:h(b)for p,b in files.items()})
name=dest/'operators.zip'
with ZipFile(name,'w')as z:
    for k,b in sorted(files.items()):
        z.writestr(ZipInfo(k,date_time=(2026,12,30,10,40,0)),b,compress_type=ZIP_DEFLATED)
with ZipFile(name)as z:assert z.testzip()is None
print(name,len(files),name.stat().st_size,sha(name))
(dest/'operators.json').write_bytes(canon(dict(boards=boards,scores=scores)))
