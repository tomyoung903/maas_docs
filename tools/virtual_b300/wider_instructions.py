"""Build the standalone instruction experiment without any measured outcomes."""
from pathlib import Path
from tempfile import TemporaryDirectory
from hashlib import sha256
from zipfile import ZipFile,ZipInfo,ZIP_DEFLATED
import json,subprocess,sys,os
d=Path(os.environ['VB'])/'frozen/rectInstructions1'
dst=Path('docs/virtual-b300/benchmarks/width-rectangle-instructions.zip')
def dig(b):return sha256(b).hexdigest()
seal=(d/'seal.json').read_bytes()
assert dig(seal)=='fd40e5271d349e061313f1aa0f4dcb1668d1098ac738aaf2a453602f02448392'
content={'seal.json':seal}
for f,h in json.loads(seal)['sha256'].items():
    assert not Path(f).is_absolute()and '..'not in Path(f).parts and f.isascii()
    b=(d/f).read_bytes()
    assert dig(b)==h
    content[f]=b
with ZipFile(dst,'w')as z:
    for k,v in sorted(content.items()):
        z.writestr(ZipInfo(k),v,compress_type=ZIP_DEFLATED,compresslevel=9)
with TemporaryDirectory()as tmp:
    with ZipFile(dst)as z:
        assert z.testzip()is None
        z.extractall(tmp)
    subprocess.run([sys.executable,'-BSu','verify.py','--node','128','repeat'],cwd=tmp,check=True)
print('Supplement',len(content),dst.stat().st_size,dig(dst.read_bytes()))
