"""Publish the compressed untimed packet inputs, separate timings and CPU reproduction kit."""
from pathlib import Path
import gzip,hashlib,json,sys,zipfile,subprocess
def sha(x):return hashlib.sha256(x).hexdigest()
WEB=Path(__file__).resolve().parents[2]/'docs/virtual-b300'
base=Path(sys.argv[1])/'frozen/ordered1'
manifest=(base/'SHA256.json').read_bytes()
assert sha(manifest)=='7d86c20ee0ed98a7fad176a337d0d8d6f97c7274b2972e02fcc985ebaad078ae'
files={'SHA256.json':manifest}
for rel,h in json.loads(manifest).items():
    data=(base/rel).read_bytes()
    assert sha(data)==h
    files[rel]=data
assert files['launch.txt']==(WEB/'chip-joint.txt').read_bytes()
raw=json.loads((WEB/'chip-joint.json').read_bytes())
obs=json.loads(files['validation/samples.json'])
assert obs==[{k:r[k]for k in ['op','case','t','d','samples']}for r in raw]
for name,vals in [('catalog',('op','case','t','d')),('samples',('case','samples'))]:
    (WEB/f'sector-{name}.json').write_text(json.dumps([{k:r[k]for k in vals}for r in obs],separators=(',',':'))+'\n')
binary=Path(sys.argv[2])/'sector-input.bin'
if not binary.exists():
    subprocess.run([sys.executable,'-BS',base/'sector_pack.py',binary.parent,binary,base/'reference/plans.json'],check=True)
payload=binary.read_bytes()
assert sha(payload)=='c3a7875bcb73c08b9a265ca471a5f93627d1566ddb7569920d3699973d6163bc'
(WEB/'sector-input.bin').write_bytes(payload)
for k in ('BurstQueue.lean','OrderedClock.lean'):(WEB/k).write_bytes(files[k])
for k in ('ordered.json','forecast.csv'):
    (Path(__file__).parent/('sector-'+k+'.gz')).write_bytes(gzip.compress(files['reference/'+k],mtime=0))
out=WEB/'sectors-replay.zip'
with zipfile.ZipFile(out,'w')as z:
    for name in sorted(files):
        meta=zipfile.ZipInfo(name,(2026,12,30,0,0,0))
        meta.external_attr=0o100644<<16
        z.writestr(meta,files[name],zipfile.ZIP_DEFLATED,compresslevel=9)
with zipfile.ZipFile(out)as f:assert f.testzip()is None and len(f.namelist())==len(files)
print(len(files),'files',out.name,out.stat().st_size,sha(out.read_bytes()))
