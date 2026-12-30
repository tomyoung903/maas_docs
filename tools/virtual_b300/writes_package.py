"""Build the public store replay from a frozen snapshot, adding validation separately."""
from pathlib import Path
import json,hashlib,sys,zipfile
def sha(x):return hashlib.sha256(x).hexdigest()
WEB=Path(__file__).resolve().parents[2]/'docs/virtual-b300'
base=Path(sys.argv[1])/'frozen/stores1'
src=base/'step'
files={}
for line in (base/'SHA256').read_text().splitlines():
    h,where=line.split('  ')
    if sha((base/where).read_bytes())!=h:raise ValueError(where)
for name in ('Scalar Route Reciprocal Payload Sector Bounds ByteTrace StoreRun WriteGroup '
             'Arbiter Blackwell Decode Control Fabric Flow StageRun FlushRun FlushRows FlushBound').split():
    files[name+'.lean']=(src/(name+'.lean')).read_bytes()
for name in ('lean-toolchain byte_check.py stage_plan.py byte_pattern.py flush_cross.py flush_rows.py '
             'flush_observations.py fabric_cross.py flow_cross.cpp replay_writes.py').split():
    files[name]=(src/name).read_bytes()
for name in 'bounds0.txt bounds1.txt space0.out space1.out space0.txt space1.txt launch.txt stage.txt'.split():
    files['program/'+name]=(base/name).read_bytes()
for name in 'check0.txt groups0.json pattern.json masks.csv independent.csv combined.csv coarse.csv'.split():
    files['reference/'+name]=(base/name).read_bytes()
files['README.md']=(src/'WRITES.md').read_bytes()
files['validation/FlushTrials.lean']=(src/'FlushTrials.lean').read_bytes()
with zipfile.ZipFile(WEB/'joint-replay.zip')as old:
    files['validation/activity.json']=old.read('joint/activity.json')
    files['validation/original.csv']=old.read('joint/fabric.csv')
    assert old.read('joint/launch.txt')==files['program/launch.txt']
    assert files['validation/activity.json']==(WEB/'chip-joint.json').read_bytes()
assert files['program/launch.txt']==(WEB/'chip-joint.txt').read_bytes()
for name in ('WriteGroup.lean','FlushBound.lean','FlushRows.lean','FlushTrials.lean'):
    (WEB/name).write_bytes((src/name).read_bytes())
assert len(files['reference/combined.csv'].splitlines())==99
assert len(files['reference/masks.csv'].splitlines())==257
(Path(__file__).parent/'flush.csv').write_bytes(files['reference/masks.csv'])
files['SHA256.json']=(json.dumps({k:sha(b)for k,b in files.items()},sort_keys=True,indent=1)+'\n').encode()
out=WEB/'writes-replay.zip'
with zipfile.ZipFile(out,'w')as z:
    for name in sorted(files):
        meta=zipfile.ZipInfo(name,(2026,12,30,0,0,0))
        meta.external_attr=0o100644<<16
        z.writestr(meta,files[name],zipfile.ZIP_DEFLATED,compresslevel=9)
with zipfile.ZipFile(out)as f:assert f.testzip()is None and len(f.namelist())==len(files)
print(len(files),'files',out.name,out.stat().st_size,sha(out.read_bytes()))
