"""Build the downloadable self-contained capacity proof and replay kit."""
from zipfile import ZipFile,ZipInfo,ZIP_DEFLATED
from pathlib import Path
from hashlib import sha256
import sys,json,os
root=Path(os.environ['VB'])
out=Path(sys.argv[1])
checks=Path(sys.argv[2])
src=Path(__file__).resolve().parent
first=root/'frozen/allocation1'
second=root/'frozen/confirm1'
sha=lambda x:sha256(x).hexdigest()
def pack(x):return (json.dumps(x,separators=(',',':'),sort_keys=True)+'\n').encode()
def read(p):return json.loads(p.read_bytes())
def build():
    s=read(second/'seal.json')
    base=read(first/'seal.json')
    files={k:(second/k).read_bytes()for k in s['content']}
    assert all(k==Path(k).name and sha(files[k])==v for k,v in s['content'].items())
    assert all(files[k]==(first/k).read_bytes() and sha(files[k])==v for k,v in base['content'].items())
    files['initial.json']=(first/'seal.json').read_bytes()
    files['seal.json']=(second/'seal.json').read_bytes()
    files['audit.py']=(src/'capacity_audit.py').read_bytes()
    files['START.md']=(src/'capacity_designs.md').read_bytes()
    assert not {'guard.py','alloc.cubin'}.intersection(files)
    for v in ['part-0','part-1','mixed','quick']:
        name=v+'.json'
        files['software/'+name]=(checks/name).read_bytes()
    fs=read(first/'allocation-plan.json');cf=read(second/'confirm-plan.json')
    assert sha(files['initial.json'])=='d79d8bf0b8d6b64afd83bf6502e1cee2d274e618a686e3802620a5a2d543a8f9'
    assert sha(files['seal.json'])=='7610bdfce38b6f216d048baa95cae30fe6c81f6e08b2d7ff97d28cf5797d3748'
    files['manifest.json']=pack({f:sha(b)for f,b in files.items()})
    out.mkdir(parents=True,exist_ok=True)
    z=out/'capacity-designs.zip'
    with ZipFile(z,'w')as q:
        for f,b in sorted(files.items()):
            assert f==Path(f).as_posix()and'..'not in f
            assert b.decode('utf8').encode()==b
            q.writestr(ZipInfo(f),b,ZIP_DEFLATED,9)
    with ZipFile(z)as q:
        assert all(q.read(f)==b for f,b in files.items())
        assert len(q.infolist())==len(files)
    data=dict(tests=fs['tests'],limits=fs['limits'],controls=fs['controls'],target=fs['target'],
        four=cf['tests'],fourLimits=cf['limits'],initial=base['utc'],sealed=s['utc'],archive=read(first/'occupancy.json'),
        ordinary=read(checks/'part-0.json'),mixed=read(checks/'mixed.json'),designs=sha(z.read_bytes()),
        inputs={id:[[r['tag'],r['warps'],r['regs'],r['dynamic'],r['barriers'],r['cap']]for r in x['rows']]
                    for id,x in [('fixed',fs),('second',cf)]})
    data['ordinary']={k:2*v if type(v)is int else [i*2 for i in v]for k,v in data['ordinary'].items()}
    (out/'designs.json').write_bytes(pack(data))
    print(z.name,len(files),z.stat().st_size,data['designs'])
if __name__=='__main__':
    assert __debug__
    build()
