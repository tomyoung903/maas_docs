"""Replay the nine single-residency blockwise FP8 workloads on a CPU."""
import argparse,hashlib,json,os,statistics,subprocess,tempfile,shutil
from pathlib import Path
from itertools import product
from concurrent.futures import ProcessPoolExecutor
from grid_cross import cross
import ring_cross
HERE=Path(__file__).resolve().parent
MS=(224,304,320,480,736,912,1040,1072,1120)
MODES=('stream','cold','resident')
POLL=('test','fast')
SIX=tuple(m+'_'+p for p in POLL for m in reversed(MODES))
def sha(b):return hashlib.sha256(b).hexdigest()
def read(k):return json.loads((HERE/k).read_bytes())
def check_projection(cfg,spatial):
    tasks=set();shapes={};masks={};count=0;issues=0
    for r in spatial:
        m,x,y,s=(r[k]for k in ('m','x','y','salt'))
        h=cfg[str(m)];a,b,k,stages=h['shape']
        nx,ny,nz=h['grid']
        assert 0<=x<nx and 0<=y<ny and s in (0,1)and nz==1
        assert nx==(m+a-1)//a and ny==16 and nx*ny<=148
        assert m in MS and b==k==128 and a in (64,128)
        sig=m,x,y,s
        assert sig not in tasks;tasks.add(sig)
        v=r['info'];height=min(a,m-a*x)
        assert v['fma']==a*b*4096*2
        assert v['tmaIn']==(a+b)*4096 and v['tmaOut']==2*a*b
        assert v['LDTM']==a*b and v['dead']<=v['issued'] and v['scale']==height*4+32
        assert shapes.setdefault(m,r['control'])==r['control']
        assert masks.setdefault((m,height),(r['all'],v))==(r['all'],v)
        count+=height*b;issues+=v['warps']
    assert len(tasks)==sum(2*cfg[str(m)]['work'][0]for m in MS)==2016
    assert count==sum(2*2048*m for m in MS)
    assert issues==56957952 and len(masks)==17
    print(len(tasks),'untimed block projections,',issues,'warp events,',len(masks),'classes with identical mask and count summaries')
def check():
    if not __debug__:raise ValueError('Enable Python assertions')
    dig=read('SHA256.json')
    for k,h in dig.items():assert sha((HERE/k).read_bytes())==h,k
    raw=read('timed.json');cfg=read('config.json')
    assert len(raw['trials'])==54 and len(raw['traces'])==108
    table=read('table.json');samples=read('samples.json')
    assert [t['rows']for t in table]==list(MS)
    times={s['rows']:s['block']for s in samples}
    index={t['rows']:t for t in table}
    assert all(len(times[m])==41 and index[m]['actual']==statistics.median(times[m])for m in MS)
    for j,t in zip(product(MS,MODES,POLL),raw['trials'],strict=True):
        m,mode,poll=j
        assert j==(t['m'],t['mode'],t['poll'])
        assert index[m][mode+'_'+poll]==t['hdr'][1]==(t['hdr'][0]*125+253)//254
        assert sum(t['bill'].values())==t['hdr'][3]
    assert sum(t['hdr'][2]*2 for t in raw['trials'])==3029176
    text=(HERE/'GridGap.lean').read_text(encoding='utf8')
    vectors=[]
    for m,name in [(304,'small'),(736,'large')]:
        v=[index[m][k]for k in SIX]
        assert 'def '+name+' : Six := ⟨'+','.join(map(str,v))+'⟩' in text
        vectors.append(v)
    a,b=index[304]['actual'],index[736]['actual']
    assert (a,b)==(10912,11360)
    rise=min(y-x for x,y in zip(*vectors));assert rise==1235
    assert rise-(b-a)==787 and a+b==22272
    assert 100*rise>103*(b+59)-97*(a-59)
    extra=[index[224][k]for k in SIX]
    assert 'def firstGrid : Six := ⟨'+','.join(map(str,extra))+'⟩' in text
    assert index[224]['actual']==10816
    assert min(y-x for x,y in zip(extra,vectors[1]))==1235
    assert 100*1235>103*(11360+12)-97*(10816-12)
    check_projection(cfg,read('spatial.json'))
    print('rows     board  resident      cold    stream    parked resident / cold / stream  (ns)')
    for r in table:print(*[str(r[k]).rjust(9)for k in ('rows','actual',*SIX)])
    for k in SIX:
        loss=statistics.mean(abs(t[k]/t['actual']-1)for t in table)
        assert abs(read('scores.json')[k]['mape']-loss*100)<1e-9
        print(k,'mean absolute percentage error',round(loss*100,3))
    print('Minimum rise',rise,'ns. Median rise',b-a,'ns. At least one relative error >= 787/22272 under GridGap.Common.')
    return cfg,raw
def invoke(d,cmd):
    r=subprocess.run(cmd,cwd=d,capture_output=True,env={**os.environ,'LEAN_PATH':str(d)},timeout=300)
    if r.returncode or b'sorry' in r.stdout or b'sorry' in r.stderr:
        raise RuntimeError((cmd,r.stdout[-900:],r.stderr[-900:]))
    return r.stdout
def build(d,spatial):
    base='Scalar Route Reciprocal Payload Sector ExitIf Count BlockStore Block Ring'.split()
    rest='Blackwell Decode Arbiter Control Fabric RingClock RingGrid'.split()
    entries={'grid':[*base,*rest,'RingGridRun']}
    if spatial:entries['walk']=[*base,'RingRun']
    modules=list(dict.fromkeys(m for names in entries.values()for m in names))
    for name in [m+'.lean'for m in modules]+['lean-toolchain']:
        shutil.copyfile(HERE/name,d/name)
    version=invoke(d,['lean','--version'])
    assert b'4.37.1' in version
    print(version.decode().strip(),flush=True)
    for m in modules:
        invoke(d,['lean','-j2','-o',m+'.olean','-c',m+'.c',m+'.lean'])
        invoke(d,['leanc','-O2','-c',m+'.c','-o',m+'.o'])
    for entry,names in entries.items():
        invoke(d,['leanc','-O2',*[m+'.o'for m in names],'-o',entry])
    print('Built',*entries,flush=True)
def clock(task):
    d,m,mode,poll,s,h=task
    nx,ny,nz=h['grid'];x,y=(nx-1,ny-1)if s else (0,0)
    code=d/f'{m}-{s}.txt';cost=d/(str(h['code'])+'.cost')
    layout=(*h['profile'],x,y,0,*h['work'])
    args=[d/'grid',code,cost,mode,poll,*map(str,layout)]
    data=invoke(d,args)
    out=d/f'{m}-{mode}-{poll}-{s}.log'
    out.write_bytes(data)
    hdr,rows=ring_cross.fromfile(out)
    op,fields=ring_cross.parse(code,cost)
    bill=cross(hdr,rows,op,fields,mode,poll,h['profile'],h['work'][:-1],m,*h['shape'][:2],nx,ny)
    if (m,mode,poll,s)==(736,'stream','test',0):
        alt=invoke(d,[args[0],d/'unknown.txt',*args[2:]])
        out.write_bytes(alt);alt_head,changed=ring_cross.fromfile(out)
        assert alt_head==hdr
        diff=[(x,y)for x,y in zip(rows,changed,strict=True)if x!=y]
        assert len(diff)==12
        for known,unknown in diff:
            assert known[1]==27 and known[:4]+known[5:]==unknown[:4]+unknown[5:]
            assert (known[4],unknown[4])==(0,32), (known,unknown)
    out.unlink()
    return sha(data),list(hdr),bill
def position(task):
    d,r,h=task
    m,x,y,s=(r[k]for k in ('m','x','y','salt'))
    a,b=h['work'][1:3]
    args=[d/'walk',d/f'{m}-{s}.txt',str(x),str(y),'0',str(a),str(b),'fwd','fast']
    assert sha(invoke(d,args))==r['path'],(m,x,y,s)
    return 1
def rebuild(cfg,raw,rows,p,spatial):
    with tempfile.TemporaryDirectory(prefix='grid-gap-')as tmp:
        d=Path(tmp)
        build(d,spatial)
        for n in ['39.cost','54.cost','unknown.txt']+[f'{m}-{s}.txt'for m in rows for s in (0,1)]:
            shutil.copyfile(HERE/n,d/n)
        todo=[(j,(d,m,mode,poll,s,cfg[str(m)]))for j,(m,mode,poll,s)in enumerate(product(MS,MODES,POLL,range(2)))if m in rows]
        with ProcessPoolExecutor(max_workers=p)as pool:
            for i,((j,t),(h,header,bill))in enumerate(zip(todo,pool.map(clock,[t for j,t in todo]),strict=True)):
                ref=raw['trials'][j//2]
                assert h==raw['traces'][j]and header==ref['hdr']and bill==ref['bill'],t
                if (i+1)%12==0:print(t[1],'12/12 complete timed logs and Python replay checks',flush=True)
            if spatial:
                tasks=[(d,r,cfg[str(r['m'])])for r in read('spatial.json')if r['m']in rows]
                for i,u in enumerate(pool.map(position,tasks),1):
                    if i%100==0 or i==len(tasks):print(i,len(tasks),'full untimed paths regenerated',flush=True)
        shutil.copyfile(HERE/'GridGap.lean',d/'GridGap.lean')
        print(invoke(d,['lean','-j2','GridGap.lean']).decode())
def main():
    p=argparse.ArgumentParser()
    p.add_argument('--lean',action='store_true',help='recompile the predictor and check the theorem')
    p.add_argument('--rows',type=int,choices=MS,nargs='+',default=[224,304,736])
    p.add_argument('--all',action='store_true',help='replay all nine sizes')
    p.add_argument('--spatial',action='store_true',help='also regenerate every untimed block trace for selected sizes')
    p.add_argument('--jobs',default=2,type=int,choices=range(1,17))
    a=p.parse_args();cfg,raw=check()
    if a.lean or a.all or a.spatial:rebuild(cfg,raw,MS if a.all else a.rows,a.jobs,a.spatial)
if __name__=='__main__':main()
