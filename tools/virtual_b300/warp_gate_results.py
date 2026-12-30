"""Publish the replay and the exact binary feeds for the barrier page."""
from pathlib import Path
import sys,os,json,zipfile,gzip,hashlib,shutil
web=Path('docs/virtual-b300')
src=Path(__file__).resolve().parent
v=Path(os.environ['VB'])
def sha(b):return hashlib.sha256(b).hexdigest()
boards=sys.argv[2:]
assert boards in (['A'],['A','B'])
dest=Path(sys.argv[1])
archive=web/'warps/gate-predictions.zip'
assert sha(archive.read_bytes())=='f8bf5f5b126036f4e3d6376981cce71978084075214008a4259057ec7ac1f1ea'
with zipfile.ZipFile(archive)as z:files={k:z.read(k)for k in z.namelist()}
for name in ('GateBias','GateCorpus'):
    k='step/'+name+'.lean'
    files[k]=(v/k).read_bytes()
files['gate_bias.py']=(v/'gate_bias.py').read_bytes()
files['replay.py']=(src/'warp_gate_replay.py').read_bytes()
files['RESULTS.md']=(src/'warp_gate_results.md').read_bytes()
page=web/'barrier'
page.mkdir(exist_ok=True)
dataset=dict(boards={},code=json.loads(files['gate-plan.json'])['code'],seal=sha(files['seal.json']))
for board in boards:
    d=v/'validation'/('gates1b'if board=='B'else'gates1')
    for k in ['observed','scores','radius']:
        files[k+'-'+board+'.json']=(d/(k+'.json')).read_bytes()
    n='Bias'+board+'.lean'
    files[n]=(d/n).read_bytes()
    s=json.loads(files['scores-'+board+'.json'])
    r=json.loads(files['radius-'+board+'.json'])
    b=(d/'clocks.bin.gz').read_bytes()
    assert sha(gzip.decompress(b))==r['raw']
    (page/('clocks-'+board+'.bin')).write_bytes(b)
    dataset['boards'][board]=dict(scores=s['panels'],bias=r,compressed=sha(b),
       start=json.loads(files['observed-'+board+'.json'])['started'])
(page/'summary.json').write_text(json.dumps(dataset,separators=(',',':'),sort_keys=True)+'\n')
files['RESULTS.json']=(json.dumps({k:sha(v)for k,v in files.items()},sort_keys=True,indent=1)+'\n').encode()
out=page/'barrier-replay.zip'
with zipfile.ZipFile(out,'w')as z:
    for k,v in sorted(files.items()):z.writestr(zipfile.ZipInfo(k),v,compress_type=zipfile.ZIP_DEFLATED,compresslevel=9)
with zipfile.ZipFile(out)as z:
    assert z.testzip()is None
    dest.mkdir(exist_ok=False)
    z.extractall(dest)
print(len(boards),len(files),out.stat().st_size,sha(out.read_bytes()),flush=True)
