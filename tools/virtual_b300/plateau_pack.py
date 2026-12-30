"""Bundle the adaptive hit-window certificate and two independent endpoint engines."""
from pathlib import Path
from zipfile import ZipFile,ZIP_DEFLATED,ZipInfo
import os,sys,hashlib,json
vb=Path(os.environ['VB'])
site=Path('docs/virtual-b300')
lib=Path(__file__).resolve().parent
proofs=vb/'validation/panel1/plateau'
files={k:(proofs/k).read_bytes()for k in ['window.mjs','scan.mjs','windows.json','ranges.txt','checked.csv']}
for k in ['plateau_data.py','range_inputs.py']:files[k]=(vb/k).read_bytes()
for n in 'Blackwell Decode Arbiter Control Fabric Placement Roster RangePanels RangeRun LRUStack HitWindow Plateau PlateauData'.split():
    files[n+'.lean']=(vb/'step'/(n+'.lean')).read_bytes()
files['programs.json']=(site/'memory/programs.json').read_bytes()
files['capacity.json']=(site/'benchmarks/capacity.json').read_bytes()
files['lean-toolchain']=b'leanprover/lean4:v4.37.1\n'
files['verify.py']=(lib/'plateau_verify.py').read_bytes()
files['README.md']=(lib/'plateau_notes.md').read_bytes()
def sha(b):return hashlib.sha256(b).hexdigest()
files['SHA256.json']=(json.dumps({k:sha(v)for k,v in files.items()},sort_keys=True,indent=1)+'\n').encode()
dest=site/'memory/stability.zip'
with ZipFile(dest,'w')as z:
    for k,b in sorted(files.items()):z.writestr(ZipInfo(k),b,compress_type=ZIP_DEFLATED,compresslevel=9)
with ZipFile(dest)as z:
    assert z.testzip()is None
    if len(sys.argv)>1:
        target=Path(sys.argv[1]);target.mkdir(exist_ok=False);z.extractall(target)
print(len(files),dest,dest.stat().st_size,sha(dest.read_bytes()))
