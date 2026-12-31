"""Export the committed protocol without using a hardware measurement."""
from pathlib import Path
from hashlib import sha256
from zipfile import ZipFile
from io import BytesIO
import re,json,sys
def digest(b):return sha256(b).hexdigest()
def put(p,b):
    if not p.exists():p.write_bytes(b)
    assert p.read_bytes()==b,p
def run(kit,folder):
    b=kit.read_bytes()
    assert digest(b)=='63a4eef2ba6f7a657712db5562587fa5caf45b2532295388e2c21eb4f279afbe'
    with ZipFile(BytesIO(b))as z:
        keys=z.namelist()
        assert len(set(keys))==len(keys)==17 and all(Path(k).name==k for k in keys)
        m=z.read('seal.json')
        assert digest(m)=='5f22a69cc68cd25ca92d87a5a2da931ae69444a43327acd0e1fcd1b7c4386a69'
        obj=json.loads(m)
        assert sorted(keys)==sorted([*obj['content'],'seal.json'])
        for k,h in obj['content'].items():
            d=z.read(k)
            assert digest(d)==h
            assert not re.search(r'(?:/home/|/mnt/[cde]/|/root/|[a-z]:\\Users|GPU-[0-9a-f]{8}-|dev[-]d[a-z]{2}[0-9]|[.]kube/|PRIVATE KEY|ghp_|sk-[0-9A-Za-z]{25})',d.decode('utf8'),flags=re.I),k
        p=json.loads(z.read('duplex-plan.json'))
        f=json.loads(z.read('forecast.json'))
        out=dict(tests=p['tests'],primary=p['primary'],utc=obj['utc'],seal=digest(m),cases=f['cases'])
        assert f['inputs']==digest(z.read('duplex-plan.json'))
        assert len(out['tests'])==len(out['cases'])==180 and out['primary']==148
        put(folder/'duplex-plan.zip',b)
        put(folder/'duplex-plan.json',(json.dumps(out,sort_keys=True,separators=(',',':'))+'\n').encode())
        put(folder/'Duplex.lean',z.read('Duplex.lean'))
    print(out['utc'],out['seal'])
if __name__=='__main__':
    assert __debug__
    run(*map(Path,sys.argv[1:]))
