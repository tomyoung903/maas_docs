"""Independent audit of FlashInfer top-k benchmark records and store-width bounds."""
from pathlib import Path
from datetime import datetime
from fractions import Fraction as F
from statistics import median,mean
from radix_inputs import sha,load,dump
from radix_score import study,show,ARMS
from rank_bounds import build,show as ranges
from rank_delta import derive as delta
from rank_replay import verify,same,run,compile_cpp,width
import argparse,sys,os,shutil,tempfile,subprocess,zipfile
LOCK='9ff8813dee238e4d95f226a6bb870d55dca37f4b239ab2ca13d6ecec6ca1c23a'
ARCHIVE='0ee3bd03bc0843c76871cc8bc00c5ba146b8e34121fbd1fd1fa938f0ab294d4d'
def signals(p,f,obs,score):
    tbl={};rows=[]
    for j,o in zip(p['jobs'],obs['rows'],strict=True):
        k=j['key']
        assert k==o['key']and o['status']=='accepted'
        a=o['activities']
        assert len(a)==24 and o['bits']==j['input']and o['dispatch']==j['launch']
        assert all(0<=x<10**10 and 0<y<10**9 for x,y in a)
        s=[y for _,y in a[3:]]
        assert s==o['samples']and j['t']*8==o['elements']
        tbl[j['d'],j['t']]=(median(s),f['rows'][k]['ns'])
        rows.append(dict(key=k,samples=s))
    assert len(tbl)==249 and sum(x['elements']for x in obs['rows'])==obs['verified']==3311552
    assert score['trials']==5229 and score['excluded']==[]
    for arm in ARMS:
        for section in ['all','new','archive']:
            e=[F(y[arm],u)-1 for (d,t),(u,y)in tbl.items()
                if section=='all'or (section=='new')==(t in (147,149,295,297))]
            s=score['groups'][section][arm]
            assert s['n']==len(e)and s['within10']==sum(abs(q)*10<=1 for q in e)
            assert s['mape']==float(mean(map(abs,e)))and s['worst']==float(max(map(abs,e)))
        for border in [0,148,296]:
            err=[]
            for d in map(int,p['rows']):
                for t in ([border]if border else[148,296]):
                    u,a=tbl[d,t-1];v,b=tbl[d,t+1]
                    err.append(abs(F(b[arm]*u,a[arm]*v)-1))
            s=score['edge'][str(border)][arm]
            assert s['n']==len(err)and abs(s['ratioError']-float(mean(err)))<1e-14
    return rows
def bands(p,f):
    box=load('intervals.json');changes=load('differences.json')
    assert len(box)==418 and len(changes)==36
    for d,s in p['rows'].items():
        a,b,c=[changes[str(k)+'/'+d+'.json']for k in (1,2,3)]
        assert a['rows']==b['rows']==c['rows']==s['size']
        assert a['edits']==[]and b['edits']==c['edits']
        assert len(b['edits'])==b['changedIssues']
    rs={}
    for name,j in box.items():
        for q in j['stats']:
            k=q['width'],q['first'],q['count'],q['profile']
            assert name==str(k[0])+'/'+str(k[1])+'.json'and k not in rs
            rs[k]=q
            assert q['unstable']==q['firstUnstable']==0 and q['lo']==q['ticks']==q['hi']
            assert q['minBytes']<=q['bytes']<=q['maxBytes']
            assert q['maxBytes']-q['minBytes']==q['changes']*(96 if k[3]%2 else 32)
            assert q['spread']<=q['external']-q['visible']and q['grants']>=q['external']
    assert len(rs)==4*623
    def sumup(a):
        out={k:sum(q[k]for q in a)for k in ['grants','changes','minBytes','maxBytes','bytes','external','visible','spread','unstable']}
        return dict(**out,maxWidth=max(q['maxWidth']for q in a),pieces=len(a))
    results=[]
    for m in range(4):
        z=[];unique=set()
        for j in p['jobs']:
            d,t=j['d'],j['t']
            paths=[(d,i,min(148,t-i),m)for i in range(0,t,148)]
            unique.update(paths);wid=[rs[k]for k in paths]
            pred=f['rows'][j['key']]
            assert sum(q['ticks']for q in wid)==pred['ticks']['stream0']
            assert sum(q['bytes']for q in wid)==pred['variants'][0]['bytes']
            assert sum(q['grants']for q in wid)==pred['variants'][0]['stats']['issues']
            z.extend(wid)
        assert len(unique)==623
        results.append(dict(pieces=sumup([rs[k]for k in unique]),used=sumup(z)))
    assert results[3]['pieces']['changes']==1183432 and results[3]['used']['grants']==7287762167
    print('Store widths 32 to 128 bytes',results[3])
    return results
def derive(boards):
    same('seal.json',LOCK)
    seal=load('seal.json');p,f=verify();y=load('solutions.json')
    out={}
    for board in boards:
        base=Path(board)
        obs=load(base/'observed.json')
        assert obs['board']==board and obs['sm']==148 and obs['cc']=='10.3'
        assert obs['committed']==seal['utc']and obs['protocol']==seal['plan']
        assert datetime.fromisoformat(obs['started'])>datetime.fromisoformat(seal['utc'])
        assert [x[0]for x in obs['clocks']]==list(range(0,249,20))
        src,proof,score=build(p,f,y,obs,board)
        assert score==load(base/'scores.json')and proof==load(base/'robust.json')
        assert src==Path('step/Rank'+board+'.lean').read_bytes()
        rows=signals(p,f,obs,score)
        code,intervals=delta(score,board)
        assert intervals==load(base/'delta.json')and code==Path('step/RankDelta'+board+'.lean').read_bytes()
        print('Board',board,'checked elements',obs['verified'])
        show(score);ranges(proof)
        out[board]=dict(start=obs['started'],source=sha((base/'observed.json').read_bytes()),
            verified=obs['verified'],rows=rows,proof=proof,delta=intervals,groups=score['groups'],edge=score['edge'],
            trials=score['trials'],excluded=score['excluded'],clocks=obs['clocks'])
    return dict(forecast=seal['includes']['predictions.json'],archive=ARCHIVE,seal=LOCK,boards=out,bands=bands(p,f))
def lean(boards):
    with tempfile.TemporaryDirectory()as tmp:
        shutil.copy('lean-toolchain',tmp)
        chain='Blackwell Decode Arbiter Control Fabric CreditBand ClockGap ClockKink ClockDelta'.split()
        for base in chain+[pref+b for pref in ('Rank','RankDelta')for b in boards]:
            name=base+'.lean'
            shutil.copy(Path('step')/name,tmp)
            r=subprocess.run(['lean','-j2','-s65536','-o',base+'.olean',name],cwd=tmp,env=dict(os.environ,LEAN_PATH=tmp),
              stdout=subprocess.PIPE,stderr=subprocess.STDOUT)
            print(base,r.stdout.decode().strip(),flush=True)
            r.check_returncode()
            assert not any(b in r.stdout for b in (b'sorryAx',b'native_decide',b'uses `sorry`'))
            if base.startswith('Rank'):assert r.stdout.count(b'depends on axioms:')==(3 if base.startswith('RankDelta')else 12)
def replay(ds):
    from radix_diff import one
    from radix_slack import changed,evaluate
    p,f=verify()
    changes=load('differences.json');box=load('intervals.json')
    with tempfile.TemporaryDirectory()as temp:
        w=Path(temp);compile_cpp(w)
        exe=w/'widths'
        run(['g++','-std=c++20','-O3','step/radix_slack.cpp','-o',exe])
        for name in ['chip.mjs','radix.mjs','radix_tape.mjs','radix-plan.json','radix-isa.json','radix-words.json','thresholds.json']:
            shutil.copyfile(name,w/name)
        for d in ds:
            n=p['rows'][str(d)]['size']
            width(w,p,f,d,f['layout'])
            for m in (1,2,3):
                one(w,d,m,n)
                k=str(m)+'/'+str(d)+'.json'
                assert load(w/'differences'/k)==changes[k]
            dif=changed(w,d,n)
            for pos in range(0,n,148):
                h=evaluate(w,p,d,pos,dif.get(pos,[]),exe)
                assert h==box[str(d)+'/'+str(pos)+'.json']
            print('Rebuilt and matched every bound at width',d,flush=True)
def main(args):
    for k,h in load('RESULTS.json').items():same(k,h)
    q=load('rank-results.json')
    boards=''.join(q['boards'])
    assert boards in ('A','B','AB')
    assert derive(boards)==q
    if args.forecast:
        same(args.forecast,ARCHIVE)
        with zipfile.ZipFile(args.forecast)as z:
            assert set(z.namelist())==set(load('CHECKSUMS.json'))|{'CHECKSUMS.json'}
            for k in z.namelist():assert z.read(k)==Path(k).read_bytes()
        print('Original forecast archive matched')
    if args.lean:lean(boards)
    ds=list(map(int,load('radix-plan.json')['rows']))if args.all else args.width
    if ds:replay(ds)
    print('All results verified')
if __name__=='__main__':
    if not __debug__:raise SystemExit('Enable Python assertions')
    ap=argparse.ArgumentParser()
    ap.add_argument('--forecast')
    ap.add_argument('--lean',action='store_true')
    ap.add_argument('--width',type=int,action='append',default=[])
    ap.add_argument('--all',action='store_true')
    main(ap.parse_args())
