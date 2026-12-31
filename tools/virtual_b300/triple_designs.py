"""Build a public standalone Lean design proof from the committed 12-warp forecasts."""
from pathlib import Path
import hashlib,os,sys,json,zipfile
def sha(data):return hashlib.sha256(data).hexdigest()
def run():
    home=Path(os.environ['VB'])
    root=Path(__file__).resolve().parent
    out=Path(sys.argv[1]);out.mkdir(exist_ok=True,parents=True)
    prior=Path('docs/virtual-b300/decode/triple-predictions.zip')
    forecast=sha(prior.read_bytes())
    assert forecast=='ba5709a3b253a91ed1d5409b594609bda9e7c5ec41e6592d56e9e9d9b6cd63b4'
    with zipfile.ZipFile(prior)as z:
        q=json.loads(z.read('reference.json')); seal=sha(z.read('seal.json'))
        entries={'lean-toolchain':z.read('lean-toolchain')}
    entries['verify_design.py']=(root/'triple_designs_check.py').read_bytes()
    entries['README.md']=(root/'triple_designs.md').read_bytes()
    entries['triple_codes.py']=(home/'triple_codes.py').read_bytes()
    for suffix in ('','Nine','Normal','Table','Change','Five','Seal'):
        key='Triple'+suffix+'.lean'
        entries[key]=(home/'step'/key).read_bytes()
    metadata=dict(small=q['small'],fast=q['fast'],zip=forecast,seal=seal,files={k:sha(b)for k,b in entries.items()})
    entries['design.json']=(json.dumps(metadata,sort_keys=True)+'\n').encode()
    archive=out/'triple-designs.zip'
    with zipfile.ZipFile(archive,'w')as z:
        for k,data in sorted(entries.items()):z.writestr(zipfile.ZipInfo(k),data,zipfile.ZIP_DEFLATED,8)
    with zipfile.ZipFile(archive)as z:
        assert z.testzip()is None and all(z.read(k)==v for k,v in entries.items())
    print(archive,len(entries),archive.stat().st_size,sha(archive.read_bytes()))
if __name__=='__main__':
    assert __debug__
    run()
