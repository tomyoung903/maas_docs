"""Export the barrier challenge with no identifiers, allocation code or results."""
from pathlib import Path
from tempfile import TemporaryDirectory
import hashlib,subprocess,zipfile,sys,os,json
files={}
def sha(b):return hashlib.sha256(b).hexdigest()
root=Path(os.environ['VB'])/'frozen/gates1'
src=Path(__file__).resolve().parent
target=Path('docs/virtual-b300/warps/gate-predictions.zip')
seal=(root/'seal.json').read_bytes()
assert sha(seal)=='0f6f5fa8f01d4774179e56d0451d3f129ad042420e08055511d78dc591a1c1ae'
files['seal.json']=seal
for f,h in json.loads(seal)['includes'].items():
    assert f.isascii()and not f.startswith('/')and '..'not in f and f!='guard.py'
    files[f]=(root/f).read_bytes()
    assert sha(files[f])==h
files['verify.py']=(src/'warp_gate_verify.py').read_bytes()
files['README.md']=(src/'warp_gate_readme.md').read_bytes()
with zipfile.ZipFile(target,'w')as z:
    for k,v in sorted(files.items()):
        z.writestr(zipfile.ZipInfo(k),v,compress_type=zipfile.ZIP_DEFLATED,compresslevel=9)
print('archive',target.stat().st_size,sha(target.read_bytes()),len(files),flush=True)
with TemporaryDirectory()as tmp:
    with zipfile.ZipFile(target)as z:
        assert z.testzip()is None
        z.extractall(tmp)
    subprocess.run([sys.executable,'-BS','verify.py','--lean'],cwd=tmp,check=True)
    subprocess.run([sys.executable,'-B','gate_synthetic.py'],cwd=tmp,check=True)
