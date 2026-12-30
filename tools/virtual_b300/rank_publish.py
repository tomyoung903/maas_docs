"""Build a forecast-only release from the sealed top-k programs and values."""
from pathlib import Path
from zipfile import ZipFile,ZipInfo,ZIP_DEFLATED
from datetime import datetime
import os,sys,json,hashlib,subprocess,tempfile
def sha(b):return hashlib.sha256(b).hexdigest()
def dump(v):return (json.dumps(v,sort_keys=True,separators=(',',':'),allow_nan=False)+'\n').encode()
def summary(d,archive):
    seal=json.loads(d['seal.json']);p=json.loads(d['radix-plan.json'])
    f=json.loads(d['predictions.json']);truth=json.loads(d['solutions.json'])
    seeds=p['rows'];rows=[]
    for j in sorted(p['jobs'],key=lambda j:(j['d'],j['t'])):
        k=j['key'];y=f['rows'][k];a=y['variants'][0]
        s=a['stats'];r=y['refill']
        assert all(z['selection']in truth[k]['selections']for z in y['variants'])
        assert all(q in r for q in ['local','stream'])
        rows.append(dict(t=j['t'],d=j['d'],key=k,input=j['input'],fresh=not j['archive'],passes=j['rank'],
            ticks=y['ticks'],ns=y['ns'],copies=s['copies'],issues=s['issues'],active=s['active'],
            rank=s['rank'],traffic=a['bytes'],barriers=s['barriers'],stack=s['stack'],
            floor=a['floors'],busy=r['stream']['busy'],idle=r['stream']['idle'],ties=truth[k]['ties'],
            changed=sum(x['bytes']!=a['bytes']for x in y['variants'][1:])))
    assert len(rows)==249 and len(set(x['key']for x in rows))==249
    assert sum(x['fresh']for x in rows)==48 and sum(x['t']for x in rows)==413944
    assert sum(x['issues']for x in rows)==7287762167 and sum(x['ties']for x in rows)==4
    assert len(seeds)==12 and sum(v['size']for v in seeds.values())==60857
    assert sum(int(d)*z['size']for d,z in seeds.items())==318937600
    return dict(seal=sha(d['seal.json']),archive=archive,forecast=sha(d['predictions.json']),
          model=seal['model']if 'model'in seal else f['model'],plan=seal['plan'],utc=seal['utc'],fields=seal['clocks'],rows=rows)
def publish(sim,src,out):
    source=sim/'frozen/radix249'
    lock=sim/'frozen/rank1'
    d={}
    def add(name,f,want=None):
        b=f.read_bytes()
        assert not name.startswith('/')and '..'not in Path(name).parts
        if want:assert sha(b)==want,f
        assert d.setdefault(name,b)==b
    add('seal.json',lock/'seal.json')
    seal=json.loads(d['seal.json'])
    assert seal['predictionCount']==2490 and seal['main']=='stream0'
    for name,h in seal['includes'].items():
        if name!='radix_seal.py':add(name,lock/name,h)
    for name,h in seal['source'].items():
        if name!='guard.py':assert sha(d[name])==h
    for name in ('model','service','refill'):
        spec=json.loads(d[name+'.json'])
        assert datetime.fromisoformat(spec['utc'])<datetime.fromisoformat(seal['utc'])
        for k,h in spec.get('sources',spec.get('includes',{})).items():
            add(k,source/k,h)
    for k,h in [('chip.mjs','chip.mjs'),('radix.mjs','radix.mjs'),('radix-isa.json','radix-isa.json'),('radix-words.json','radix-words.json')]:
        original=(Path('docs/virtual-b300')/h).read_bytes()
        if k=='radix.mjs':
            limit=b"need(a>=0&&a<=4096,'integer conversion')"
            assert original.count(limit)==1
            original=original.replace(limit,limit.replace(b'4096',b'8192'))
        assert d[k]==original
    add('lean-toolchain',sim/'frozen/tmem1/lean-toolchain')
    add('rank_replay.py',sim/'rank_replay.py')
    add('rank_visits.py',sim/'rank_visits.py')
    add('slots.json',Path(sys.argv[2])/'slots.json')
    assert len(json.loads(d['slots.json']))==12
    add('README.md',src/'rank_notes.md')
    assert all(q not in d for q in ('guard.py','radix_seal.py','observed.json','scores.json','dataset.py'))
    d['CHECKSUMS.json']=dump({k:sha(b)for k,b in d.items()})
    out.mkdir(exist_ok=True,parents=True)
    z=out/'rank-predictions.zip'
    with ZipFile(z,'w')as f:
        for k,b in sorted(d.items()):f.writestr(ZipInfo(k),b,ZIP_DEFLATED,7)
    with ZipFile(z)as f:
        assert f.testzip()is None and all(f.read(k)==b for k,b in d.items())
    data=summary(d,sha(z.read_bytes()))
    data['slotHash']=sha(d['slots.json'])
    (out/'slots.json').write_bytes(d['slots.json'])
    (out/'rank.json').write_bytes(dump(data))
    print('Public package',len(d),z.stat().st_size,'archive',data['archive'],'summary',sha(dump(data)))
if __name__=='__main__':
    assert __debug__
    publish(Path(os.environ['VB']),Path(__file__).resolve().parent,Path(sys.argv[1]))
