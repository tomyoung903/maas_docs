"""Build a public index without device timings, plus a separate comparison file."""
from pathlib import Path
import json,hashlib,os,sys,zlib
def sha(b):return hashlib.sha256(b).hexdigest()
def encode(x):return json.dumps(x,allow_nan=False,sort_keys=True,separators=(',',':')).encode()
def read(p,h=None):
    b=p.read_bytes()
    if h:assert sha(b)==h
    return json.loads(b)
def write(out,s):
    b=encode(s)+b'\n';out.write_bytes(b)
    print(out.name,len(b),sha(b))
def gather(root,web,d):
    d.mkdir(parents=True,exist_ok=True)
    f=root/'frozen/feed202'
    p=read(f/'forecasts.json','f32e0e87b7c1e006ee76bdb61f43875c2c1556c8c23b133bfcf2b6716b2ad7e0')
    a=root/'validation/feed266'
    labels=read(a/'case_ids.json')
    index=read(web/'archive/index.json')
    assert len(labels)==len(p['rows'])==202
    routes={};classes={}
    kind=dict(Tlds=1,Tor=1,Tand=1,Cxor=1,Tsts=2,Csend=2,Cwrite=2,Acopy=3,Amma=4)
    reference={}
    for key,id in sorted(labels.items(),key=lambda v:v[1]):
        b,t=map(int,key.split('-'))
        record=p['rows'][key]
        layout=read(f/'demands'/(key+'.json'))
        assert layout['program']==record['program']
        assert index[id]==[id,'v_mla',t,128*b,record['program']]
        src=zlib.decompress((f/'progs'/(key+'.z')).read_bytes())
        assert sha(src)==record['program']
        table={}
        for pc,op,size,words,ticks,val,count in layout['demands']:
            if op in ('Atwrite','Tread'):continue
            assert table.setdefault((pc,size),(kind[op],ticks))==(kind[op],ticks)
        schema=[[pc,size,*v]for (pc,size),v in sorted(table.items())]
        h=sha(encode(schema))
        assert record['layout']==h and classes.setdefault(h,schema)==schema
        routes[str(id)]=h
        ref={}
        for name,z in sorted(record['forecasts'].items()):
            if name.split('-')[-1]not in ['stores','together']:continue
            ref[name]=sha(encode([z[k]for k in ['head','requests','readTicks','coreTicks','blocks','stall','trace','booking']]))
        assert len(ref)==8
        reference[id]=ref
    print('distinct instruction layouts',len(classes))
    write(d/'ports.json',dict(routes=routes,layouts=classes))
    diffs=read(a/'differences.json','1bfe3fa06238f107dd5c9815f29b17f165b8d1a879ffafe748a232ce89109cbd')
    identify=read(a/'identify.json')
    joins=read(root/'validation/feed202/scores.json','d82804694959f1a741e1f4d44d19b76539129c5a8950ffa7271d18d05e195728')
    reps=read(root/'validation/replicas202/scores.json')
    rows=[];modes=joins['modes']
    assert identify['modes']==modes
    for trial,rep in zip(joins['rows'],reps['rows'],strict=True):
        b,t,i=(trial[k]for k in ('b','t','id'))
        short=str(b)+'-'+str(t)
        raw=p['rows'][short]['forecasts']
        assert i==rep['id'] and len(joins['rows'])==202
        ns=[trial[m]for m in modes]
        assert ns==identify['rows'][str(i)]['ns']
        rows.append(dict(id=i,b=b,t=t,observed=trial['samples'],ns=ns,ticks=[raw[m]['head'][0]for m in modes],
            service=[rep[k]for k in reps['modes']],hashes=reference[i],delta=diffs[short]))
    write(d/'audit.json',dict(modes=modes,service=reps['modes'],rows=rows,marks=read(a/'markers.json')[:2],
        events=p['events'],reservations=p['reservations'],replicas=reps['events']))
    for name,source in [('mma-feed.mjs',f),('copy-probe.mjs',a)]:
        (d/name).write_bytes((source/name).read_bytes())
    print('shape and slot digests consistent')
if __name__=='__main__':
    assert __debug__
    gather(*map(Path,sys.argv[1:]))
