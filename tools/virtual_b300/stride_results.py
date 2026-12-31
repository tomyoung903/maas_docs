"""Rebuild the variable-length test and verify the secondary dependency check."""
from stride_verify import *
from datetime import datetime
from stride_instances import instances
from stride_period import make_series
import zipfile,sys
PLAN='29b8bdcdc973c23847ddc63a437e1acea845095b7edc8b1df857eb0b7d5f255b'
EXTRA='3b584b949d1f082fea2ef788aa29cc60692b7f0ed5a4f93c4da221b0608ac34a'
SOURCE='ada5e7c218c12c2fe3103c786ff80f48102004535c7a5e207b44b626656b6ed4'
def checksum(p):return digest(Path(p).read_bytes())
def independent(p,obs,s):
    raw=obs['samples']
    assert obs['cc']=='10.3'and obs['sm']==148 and obs['values']==len(raw)*256*128==208896000
    assert [z['width']for z in obs['attributes']]==list(widths)
    assert all(z['attrs'][0]>=256 and z['attrs'][2]==0 and z['attrs'][4]==103 for z in obs['attributes'])
    trials=defaultdict(list);joined=[];counts=Counter()
    for i,((w,m,n,k),points)in enumerate(zip(p['order'],raw,strict=True)):
        assert len(points)==m.bit_count()
        assert len({x for j in points for x in [j[2],j[4]]})==1 and len({v[3]for v in points})==len(points)
        assert all(0<=x<y and a==b and i0==i1 for x,y,a,i0,b,i1 in points)
        assert min(v[0]for v in points)==0 and max(v[0]for v in points)<=min(v[1]for v in points)
        seq=[(a,v[3])for a,v in zip((h for h in range(8)if m>>h&1),points,strict=True)]
        assert all((a%4==b%4)==(u%4==v%4)for a,u in seq for b,v in seq)
        t=max(j[1]for j in points)+1
        assert s['records'][i]==[t,1,1,1]
        assert k==len(trials[w,m,n]);trials[w,m,n].append(t)
        peak=1+int(bool(m&(m>>4)))
        joined.append((n,t,len(points)*16384,peak*16384))
    assert len(trials)==1275 and all(len(v)==5 for v in trials.values())
    for section,col,target in [('all',2,1024),('local',3,256)]:
        src=s['groups']['all'][section]
        for j,d in enumerate(SKIPS):
            r,i=max((Fraction(max(0,n-d)*item[col],t),-i)for i,item in enumerate(joined)for n,t in [item[:2]])
            assert src['sharp'][str(d)]==[r.numerator,r.denominator,math.ceil(r),-i]
            for k in (target//2,target-1,target):
                assert sum((n-d)*r[col]>k*t for r in joined for n,t in [r[:2]])==src['reject'][str(k)][j]
        for k in (target//2,target-1,target):
            minimum=max(n-t*k//r[col] for r in joined for n,t in [r[:2]])
            assert src['margin'][str(k)][0]==minimum-1
    for w in widths:
        for m in MASKS:
            for a,b in zip(LENGTHS,LENGTHS[1:]):
                x,y=trials[w,m,a],trials[w,m,b]
                for label,step in [('local',64*(1+int(bool(m&(m>>4))))),('shared',16*m.bit_count())]:
                    counts[label]+=int(max(min(x),min(y)-step*(b-a))<=min(max(x),max(y)-step*(b-a)))
    assert len(s['slopes'])==1200
    assert counts['local']==sum(r[5][3]for r in s['slopes'])and counts['shared']==sum(r[6][3]for r in s['slopes'])
    return dict(adjacent=counts,windows=[[w,m,[trials[w,m,n]for n in LENGTHS]]for w in widths for m in MASKS])
def generate(boards,prior):
    meta,p=verify()
    extra=read(Path('replication.json'))
    assert checksum('seal.json')==PLAN and checksum('replication.json')==EXTRA and prior==SOURCE
    for k,h in extra['content'].items():
        assert checksum('B/period.json'if k=='period.json'else k)==h
    data={}
    for b in boards:
        f=Path(b);obs=read(f/'observed.json')
        assert obs['board']==b and obs['committed']==meta['utc']and obs['plan']==digest(pack(p))
        start=datetime.fromisoformat(obs['started'])
        assert datetime.fromisoformat(meta['utc'])<start
        assert (start<datetime.fromisoformat(extra['utc']))==(b=='B')
        q=score(p,obs);assert pack(q)==(f/'scores.json').read_bytes()
        tab=independent(p,obs,q)
        assert instances(p,q,b)==Path('Stride'+b+'.lean').read_bytes()
        src,k=make_series(p,q,b,Path('tmem_probe.sass').read_text())
        assert src==Path('Period'+b+'.lean').read_bytes()and pack(k)==(f/'period.json').read_bytes()
        print(b,'stable',q['summary']['stable'],'periods',k['count'],'increments',tab['adjacent'])
        data[b]=dict(**tab,period=k,records=q['summary'],bounds=q['groups']['all'],
            started=obs['started'],observations=checksum(f/'observed.json'))
    return dict(boards=data,masks=MASKS,widths=widths,lengths=LENGTHS,skips=SKIPS,
        seal=PLAN,prior=prior,replication=EXTRA,response=extra['utc'])
def build(boards,prior):
    assert boards in ('B','AB')
    put(Path('stride-results.json'),pack(generate(boards,prior)))
def checkLean(boards):
    sources=['TrafficWindow','TrafficTable','LoopPeriod']+[a+b for b in boards for a in ('Stride','Period')]
    with tempfile.TemporaryDirectory()as path:
        for f in ['lean-toolchain']+[n+'.lean'for n in sources]:shutil.copyfile(f,Path(path)/f)
        for base in sources:
            r=subprocess.run(['lean','-j2','-s131072','-o',base+'.olean',base+'.lean'],cwd=path,env=dict(os.environ,LEAN_PATH=path),
                stdout=subprocess.PIPE,stderr=subprocess.STDOUT)
            print(r.stdout.decode(),flush=True)
            r.check_returncode()
            assert b'depends on axioms:'in r.stdout and not any(k in r.stdout for k in (b'sorryAx',b'native_decide',b'uses `sorry`'))
def run():
    if not __debug__:raise SystemExit('Enable assertions')
    for k,h in read(Path('CHECKSUMS.json')).items():assert checksum(k)==h
    r=read(Path('stride-results.json'))
    boards=''.join(sorted(r['boards']))
    assert pack(generate(boards,r['prior']))==pack(r)
    if '--forecast'in sys.argv:
        source=Path(sys.argv[sys.argv.index('--forecast')+1]);assert checksum(source)==SOURCE
        with zipfile.ZipFile(source)as z:
            for k in z.namelist():assert z.read(k)==Path(k).read_bytes()
    if '--synthetic'in sys.argv:synthetic(read(Path('stride-plan.json')))
    if '--lean'in sys.argv:checkLean(boards)
    print('Reconstructed score and evidence files.')
if __name__=='__main__':run()
