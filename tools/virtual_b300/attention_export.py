"""Export attention records from the 255-case run. Keep measurements separate."""
from pathlib import Path
from zipfile import ZipFile,ZipInfo,ZIP_DEFLATED
import hashlib,json,sys,os,tempfile,shutil
def sha(b):return hashlib.sha256(b).hexdigest()
def pack(q):return (json.dumps(q,sort_keys=True,separators=(',',':'))+'\n').encode()
def read(p):return json.loads(p.read_bytes())
def build(v,j,out,home=Path(__file__).resolve().parent):
    seal=read(v/'frozen/attention255/seal.json')
    files={}
    def add(path,k,sig=None):
        b=path.read_bytes()
        if sig:assert sha(b)==sig,k
        assert k not in files
        files[k]=b
    def same(k,sig=None):add(v/k,k,sig)
    for key,part in [('routes','flash255'),('bus','flashbus')]:
        root='frozen/'+part+'/'
        same(root+'manifest.json',seal[key])
        for k,h in read(v/root/'manifest.json')['source'].items():same(root+k,h)
    for k in ('routes','bus'):
        for p in sorted((j/k/'records').glob('*.json')):
            path=str(p.relative_to(j))
            assert sha(p.read_bytes())==seal['records'][path]
    for k in ['frozen/attention255/seal.json','frozen/attention255/predictions.json','frozen/attn1/fabric.csv','frozen/split1/fabric.csv',
        'flash_seal.py','flash_score.py','step/flash_cycle.cpp','attention_order.py','step/ClockOrder.lean','step/AttentionOrder.lean','validation/attention255/results.json']:
        same(k)
    for f in (j/'exchange').glob('*'):
        add(f,'data/'+f.name)
    add(j/'secondary/proof.json','data/cycle.json','262fa00ed78110b75cc827d663ba7b3994f125708132c0072438adb1131d6a9a')
    files['data/notes.json']=pack({f.stem:f.read_text() for f in (j/'bus/notes').glob('*.txt')})
    rows=read(v/'validation/attention255/results.json')
    fc=read(v/'frozen/attention255/predictions.json')
    hdr=read(v/'frozen/retrospective/headers.json')
    samples=read(v/'validation/retrospective/samples.json')
    stages=read(v/'validation/retrospective/stages.json')
    assert len(fc)==255 and set(fc)==set(rows['rows'])=={k for k,h in hdr.items()if h['op']=='at_sdpa'}
    assert len(stages['split'])==34 and set(stages['split'])<=set(fc)
    files['data/shapes.json']=pack({k:hdr[k]for k in fc})
    files['data/times.json']=pack(dict(rows={k:samples['rows'][k]for k in fc},sources=samples['sources'],stages=stages))
    add(home/'attention_check.py','verify.py')
    add(home/'attention_notes.md','README.md')
    out.mkdir(exist_ok=True,parents=True)
    dest=out/'attention-replay.zip'
    files['CHECKSUMS.json']=pack({k:sha(b)for k,b in files.items()})
    with ZipFile(dest,'w')as z:
        for k,v in sorted(files.items()):z.writestr(ZipInfo(k),v,ZIP_DEFLATED,7)
    with ZipFile(dest)as z:
        assert z.testzip()is None
        assert all(sha(z.read(k))==sha(b)for k,b in files.items())
    print(dest.name,len(files),dest.stat().st_size,sha(dest.read_bytes()))
    case=[]
    for k,f in fc.items():
        r=rows['rows'][k]
        stages=[dict(issues=v['issues'],lanes=v['lanes'],mma=v['mma'],sectors=v['sectors'],
              ticks=v['stream']['ticks'],waves=v['stream']['waves'],blocks=n['grid'],slots=n['occupancy'])for v,n in zip(f['stage'],hdr[k]['nodes'],strict=True)]
        case.append(dict(**r,steps=stages,ticks=f['stream'][0],localTicks=f['local'][0]))
    (out/'results.json').write_bytes(pack(dict(rows=sorted(case,key=lambda r:r['id']),groups=rows['groups'],utc=seal['utc'],forecast=seal['forecasts'])))
if __name__=='__main__':build(*map(Path,sys.argv[1:4]))
