"""Release all predictions and the original plan before launching a single trial."""
from pathlib import Path
from tempfile import TemporaryDirectory
import hashlib,subprocess,zipfile,sys,os,json
def sha(b):return hashlib.sha256(b).hexdigest()
root=Path(os.environ['VB'])/'frozen/rect2'
target=Path('docs/virtual-b300/benchmarks/width-rectangle-check.zip')
seal=(root/'seal.json').read_bytes()
assert sha(seal)=='217c8675af0c3fafcbcbca3e3532ea11c9fbc9c720bd006cec38257eccc4e0a3'
files={'seal.json':seal}
for f,h in json.loads(seal)['content'].items():
    assert not Path(f).is_absolute() and '..'not in Path(f).parts and f.isascii()and f!='guard.py'
    files[f]=(root/f).read_bytes()
    assert sha(files[f])==h
with zipfile.ZipFile(target,'w')as z:
    for k,v in sorted(files.items()):
        z.writestr(zipfile.ZipInfo(k),v,compress_type=zipfile.ZIP_DEFLATED,compresslevel=9)
print('archive',target.stat().st_size,sha(target.read_bytes()),len(files),flush=True)
with TemporaryDirectory()as tmp:
    with zipfile.ZipFile(target)as z:
        assert z.testzip()is None
        z.extractall(tmp)
    subprocess.run([sys.executable,'-BS','check_change.py'],cwd=tmp,check=True)
