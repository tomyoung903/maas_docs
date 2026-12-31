"""Publish only CPU code, an original CUDA example image and the sealed predictions."""
from pathlib import Path
from zipfile import ZipFile,ZipInfo,ZIP_DEFLATED
import hashlib,os,json,sys
base=Path(os.environ['VB'])
folder=base/'frozen/offline1'
src=Path(__file__).resolve().parent
def sha(x):return hashlib.sha256(x).hexdigest()
def read(q):return json.loads(q.read_bytes())
def pack(z):return (json.dumps(z,sort_keys=True,separators=(',',':'))+'\n').encode()
def main(out):
    out.mkdir(exist_ok=True,parents=True)
    content=read(folder/'seal.json')['content']
    assert len(content)==134
    files={k:(folder/k).read_bytes()for k in content}
    assert all(sha(files[k])==digest for k,digest in content.items())
    files['seal.json']=(folder/'seal.json').read_bytes()
    files['ExitRoute.lean']=(base/'step/ExitRoute.lean').read_bytes()
    files['lean-toolchain']=(base/'frozen/confirm1/lean-toolchain').read_bytes()
    files['README.md']=(src/'offline_inputs.md').read_bytes()
    files['verify.mjs']=(src/'offline_verify.mjs').read_bytes()
    assert sha(files['seal.json'])=='22b3a2e9e220dd1ca470574ce797215798a643569a5c7a0d9275422d2db8e539'
    assert not(set(files)&{'guard.py','observed.json','scores.json'})
    z=out/'offline-compiler.zip'
    with ZipFile(z,'w')as kit:
        for f,b in sorted(files.items()):
            assert '..'not in f and not Path(f).is_absolute()
            if f not in ('example_set.cubin','pipeline.wasm'):assert b.decode().encode()==b
            kit.writestr(ZipInfo(f),b,ZIP_DEFLATED,9)
    with ZipFile(z)as kit:
        assert len(kit.infolist())==len(files) and all(kit.read(k)==v for k,v in files.items())
    print(z.name,z.stat().st_size,len(files),sha(z.read_bytes()))
    samples=dict(digest=sha(z.read_bytes()),utc=read(folder/'seal.json')['utc'],forecast=content['predictions.json'],
        source=(folder/'examples.cu').read_text(),cases=read(folder/'requests.json'),predictions=read(folder/'predictions.json')['predictions'],
        programs=[files['programs/%02d.txt'%i].decode()for i in range(96)])
    (out/'examples.json').write_bytes(pack(samples))
if __name__=='__main__':main(Path(sys.argv[1]))
