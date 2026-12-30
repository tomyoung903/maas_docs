"""Pack forecasts, scorer and a CPU replay. Never read results on the board."""
from pathlib import Path
from zipfile import ZipFile,ZipInfo,ZIP_DEFLATED
import hashlib,json,sys,zlib
def sha(b):return hashlib.sha256(b).hexdigest()
def pack(q):return (json.dumps(q,sort_keys=True,separators=(',',':'))+'\n').encode()
def read(p):return json.loads(p.read_bytes())
def build(v,src,out,home=Path(__file__).resolve().parent):
    fs={}
    def add(k,path,h=None):
        b=path.read_bytes()
        if h:assert sha(b)==h,k
        assert fs.setdefault(k,b)==b
    d=v/'frozen/frontier1'
    seal=read(d/'seal.json')
    add('seal.json',d/'seal.json')
    for name,h in seal['includes'].items():add(name,d/name,h)
    model=read(d/'model.json')
    assert sha(fs['model.json'])==seal['model']
    for k,h in model['sources'].items():
        if k=='programs/map1/static.z':continue
        add(k,v/k,h)
    for kind,h in model['prior'].items():
        k='frozen/'+kind+'/manifest.json'
        add(k,v/k,h)
    add('frozen/retrospective/headers.json',v/'frozen/retrospective/headers.json','f4ca228915bcd007622c66cea8964a0a713c30e63040cac1b6e2e5784bd5ea17')
    add('verify.py',home/'frontier_check.py')
    add('README.md',home/'frontier.md')
    data=src/'exchange'
    add('data/records.json',data/'records.json')
    for x in read(data/'records.json'):add('data/'+x['name'],data/x['name'],x['digest'])
    jobs=read(d/'frontier-plan.json')['jobs']
    predictions=read(d/'predictions.json')
    hashes={}
    dashboard=[]
    for j in sorted(jobs,key=lambda x:x['id']):
        i=j['id'];p=predictions[j['key']]
        assert sha(pack(p))==sha((src/'samples'/f'{i}.json').read_bytes())
        trace=f'slots/traces/{i}.z'
        b=(src/trace).read_bytes()
        assert sha(b)==p['logs'][trace]
        hashes[str(i)]=sha(zlib.decompress(b))
        rec={k:j[k]for k in ['id','heads','tokens','boundary','group','step','key']}
        rec.update(ticks=p['ticks'],ns=p['ns'],blocks=j['launch']['grid'][0]*j['heads'],issues=p['control']['stage'][0]['issues'])
        dashboard.append(rec)
    fs['data/trace-contents.json']=pack(hashes)
    assert set(hashes)==set(map(str,range(300,408)))
    assert all('results'not in k and 'observed'not in k and 'validation/'not in k for k in fs)
    fs['CHECKSUMS.json']=pack({k:sha(b)for k,b in fs.items()})
    out.mkdir(exist_ok=True,parents=True)
    dest=out/'frontier-predictions.zip'
    with ZipFile(dest,'w')as z:
        for k,b in sorted(fs.items()):z.writestr(ZipInfo(k),b,ZIP_DEFLATED,7)
    with ZipFile(dest)as z:
        assert z.testzip()is None
        assert all(z.read(k)==b for k,b in fs.items())
    print(dest.name,len(fs),dest.stat().st_size,sha(dest.read_bytes()))
    summary=dict(utc=seal['utc'],sha=sha(fs['seal.json']),forecast=seal['includes']['predictions.json'],
        archive=sha(dest.read_bytes()),model=seal['model'],issues=seal['issues'],reference=seal['reference'],rows=dashboard)
    (out/'frontier.json').write_bytes(pack(summary))
if __name__=='__main__':build(*map(Path,sys.argv[1:4]))
