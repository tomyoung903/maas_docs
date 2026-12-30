"""Release all predictions and the original plan before launching a single trial."""
from pathlib import Path
from tempfile import TemporaryDirectory
import hashlib,subprocess,zipfile,sys,os,json
def sha(b):return hashlib.sha256(b).hexdigest()
root=Path(os.environ['VB'])/'frozen/rect1'
target=Path('docs/virtual-b300/benchmarks/width-rectangle.zip')
seal=(root/'seal.json').read_bytes()
assert sha(seal)=='fb51af05af78092d97eeae254b4c3b98ba96999cac8a5924794e9f30908e2807'
files={'seal.json':seal}
for f,h in json.loads(seal)['content'].items():
    assert Path(f).name==f and f.isascii()and f!='guard.py'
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
    subprocess.run([sys.executable,'-BS','verify.py','--lean'],cwd=tmp,check=True)
