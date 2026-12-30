"""Archive the predeclared four-unit test with anonymized block readings."""
from pathlib import Path
import zipfile,hashlib,json,os,sys
web=Path('docs/virtual-b300/scheduling')
root=Path(os.environ['VB'])
dest=Path(sys.argv[1])
boards=sys.argv[2:]
assert boards and boards==sorted(set(boards))and set(boards)<=set('AB')
def sha(b):return hashlib.sha256(b).hexdigest()
d=web/'warp-predictions.zip'
assert sha(d.read_bytes())=='1ed5482b1e7faaa660e19b689f4248887ee9c97ae62887ee7fbcad419e46b738'
with zipfile.ZipFile(d)as z:files={k:z.read(k)for k in z.namelist()}
p=json.loads(files['mask-all.json'])
for f in ('mask_values.py','pair_payload.py','mask_all.py','graph.py'):
    b=(root/'frozen/allpairs1'/f).read_bytes()
    assert sha(b)==p['remote'][f]
    files[f]=b
for f in ('clock_graph.py','warp_study.py','warp_radius.py','WARPS.md'):files[f]=(root/f).read_bytes()
for f in ('WarpEvidence.lean','WarpRobust.lean','WarpLimits.lean','WarpMinimum.lean','BitCount.lean'):
    files[f]=(root/'step'/f).read_bytes()
out=[]
for x in boards:
    path=root/'validation/warp_public'
    for token in ('clocks','summary','cases','graph','noise'):
        f=x+'-'+token+'.json'
        files[f]=(path/f).read_bytes()
    summ=json.loads(files[x+'-summary.json'])
    f='Noise'+x+'.lean'
    files[f]=(root/'step'/f).read_bytes()
    out.append({**summ,'proofs':json.loads(files[x+'-noise.json'])})
    if summ['exclusion']['anchors']==90 and summ['exclusion']['false']==0:
        f='Board'+x+'.lean'
        files[f]=(path/f).read_bytes()
files['REPLAY.json']=(json.dumps({f:sha(b)for f,b in files.items()},sort_keys=True,indent=1)+'\n').encode()
bundle=web/'warp-replay.zip'
with zipfile.ZipFile(bundle,'w')as z:
    for k,b in sorted(files.items()):z.writestr(zipfile.ZipInfo(k),b,compress_type=zipfile.ZIP_DEFLATED,compresslevel=9)
with zipfile.ZipFile(bundle)as z:
    assert z.testzip()is None
    dest.mkdir(exist_ok=False)
    z.extractall(dest)
print('records',len(files),bundle.stat().st_size,sha(bundle.read_bytes()))
f=web/'warps.json'
f.write_text(json.dumps(out,separators=(',',':'),sort_keys=True)+'\n')
print('map',f.stat().st_size,sha(f.read_bytes()))
