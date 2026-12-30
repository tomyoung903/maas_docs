"""Release all predictions and the original plan before launching a single trial."""
from pathlib import Path
from tempfile import TemporaryDirectory
import hashlib,subprocess,zipfile,sys,os,json
def sha(b):return hashlib.sha256(b).hexdigest()
root=Path(os.environ['VB'])/'frozen/order1'
target=Path('docs/virtual-b300/scheduling/order-predictions.zip')
seal=(root/'seal.json').read_bytes()
assert sha(seal)=='49b6048a3f6badc35046b1a8af406e0f2dbf7d47e1c18d51996af1b33e6320a5'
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
    subprocess.run([sys.executable,'-BS','order_verify.py'],cwd=tmp,check=True)
