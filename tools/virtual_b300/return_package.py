"""Publish only the two audited paths and the matching proof bundle."""
from pathlib import Path
import gzip,hashlib,json,sys,zipfile
def sha(x):return hashlib.sha256(x).hexdigest()
WEB=Path(__file__).resolve().parents[2]/'docs/virtual-b300'
base=Path(sys.argv[1])/'frozen/return1'
manifest=(base/'SHA256.json').read_bytes()
assert sha(manifest)=='fdf1e5a67213ed12e383060400dfabc1f4a94265bf14d06ea19ead14a60ae5e9'
files={'SHA256.json':manifest}
for rel,h in json.loads(manifest).items():
    data=(base/rel).read_bytes()
    assert sha(data)==h
    files[rel]=data
src=(WEB/'chip-joint.txt').read_bytes().decode().split('\nK ')
assert ('\nK '.join([src[0],src[27],src[28]])+'\n').encode()==files['pair.txt']
rows=json.loads((WEB/'chip-joint.json').read_bytes())
samples=[{k:r[k]for k in ['case','op','t','d','samples']}for r in rows if r['case']in (60,61)]
assert samples==json.loads(files['validation/same-samples.json'])
out=WEB/'return-replay.zip'
for rel in ('SameScan.lean','ReturnPath.lean','ReturnProof.lean','validation/SameBound.lean','validation/SameOverlap.lean','validation/SameTrials.lean'):
    (WEB/Path(rel).name).write_bytes(files[rel])
(WEB/'multiply.txt').write_bytes(files['pair.txt'])
(WEB/'multiply-observations.json').write_bytes(files['validation/same-samples.json'])
for name in ['multiply.txt','multiply-observations.json']:
    print(name,(WEB/name).stat().st_size)
js=files['same_cross.mjs'].decode().split("import fs from 'node:fs'")[0].rstrip()
js=js.replace('observe=null,protocol=null){','observe=null,protocol=null,latency=0){')
assert js.count('latency')==2
(WEB/'return-machine.mjs').write_text(js+'\n')
(Path(__file__).parent/'multiply.csv.gz').write_bytes(files['reference/same.csv.gz'])
assert len(gzip.decompress(files['reference/same.csv.gz']).splitlines())==16385
with zipfile.ZipFile(out,'w')as z:
    for name in sorted(files):
        meta=zipfile.ZipInfo(name,(2026,12,30,0,0,0))
        meta.external_attr=0o100644<<16
        z.writestr(meta,files[name],zipfile.ZIP_DEFLATED,compresslevel=9)
with zipfile.ZipFile(out)as f:assert f.testzip()is None and len(f.namelist())==len(files)
print(len(files),'files',out.name,out.stat().st_size,sha(out.read_bytes()))
