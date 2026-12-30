"""Build a hardware report from the two immutable forecast records, with all simulation endpoints."""
from pathlib import Path
import json,hashlib,os,subprocess,sys,zipfile,shutil
d=Path(sys.argv[1]).resolve()
boards=sys.argv[2:]
assert boards in (['A'],['A','B'])
d.mkdir(parents=True,exist_ok=False)
v=Path(os.environ['VB']).resolve()
s=Path(__file__).resolve().parent
z=Path('docs/virtual-b300/benchmarks')
def dig(b):return hashlib.sha256(b).hexdigest()
def put(k,b):
    dest=d/k
    dest.parent.mkdir(exist_ok=True,parents=True)
    dest.write_bytes(b)
for side,name,h in [('panel','check','508edf304c1aa3e3b81d9c9a56c587391ab62a4c0b457f3616a7e96481150eca'),
                    ('instruction','instructions','2fae21ffec45061a4c39945804f72518728974831f85719798eaeb688186605d')]:
    f=z/f'width-rectangle-{name}.zip'
    assert dig(f.read_bytes())==h
    with zipfile.ZipFile(f)as q:
        for k in q.namelist():
            assert not Path(k).is_absolute() and '..'not in Path(k).parts
            put(side+'/'+k,q.read(k))
for src,tgt in [('rectangle_report.py','check.py'),('rectangle_results.md','README.md')]:
    put(tgt,(s/src).read_bytes())
for k in ['rectangle_instructions.py','rectangle_limits.py','rectangle_endpoints.py']:put(k,(v/k).read_bytes())
for k in ['TotalOrderBound.lean','RectanglePair.lean']:put(k,(v/'step'/k).read_bytes())
put('lean-toolchain',b'leanprover/lean4:v4.37.1\n')
for board in boards:
    a=v/'validation'/('rect2'if board=='A'else'rect2b')
    for k in ['observed.json','scores.json','instruction-scores.json','order-limits.json']:
        put('hardware/'+board+'/'+k,(a/k).read_bytes())
src=v/'validation/rectClock'
meta=json.loads((src/'report.json').read_bytes())
put('endpoints/report.ref',(src/'report.json').read_bytes())
for name,h in meta['rows']:
    b=(src/name).read_bytes()
    assert dig(b)==h
    put('endpoints/'+name,b)
os.chdir(d);sys.path.insert(0,str(d))
import check
put('rectangle-results.json',check.pack(check.report(boards)))
paths=sorted(p for p in Path('.').rglob('*')if p.is_file())
assert not any('__pycache__'in p.parts for p in paths)
put('manifest.json',check.pack(dict(boards=boards,files={str(p):dig(p.read_bytes())for p in paths})))
f=Path('rectangle-results.zip')
with zipfile.ZipFile(f,'w')as kit:
    for b in [*paths,Path('manifest.json')]:
        kit.writestr(zipfile.ZipInfo(b.as_posix()),b.read_bytes(),zipfile.ZIP_DEFLATED,compresslevel=9)
with zipfile.ZipFile(f)as kit:
    assert kit.testzip()is None
    kit.extractall('offline')
print('digest',dig(f.read_bytes()),len(paths)+1,f.stat().st_size,flush=True)
