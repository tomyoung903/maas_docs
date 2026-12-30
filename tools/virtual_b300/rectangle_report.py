"""Verify the archived trials, interval assumptions and independent replays, then reconstruct the browser data."""
from pathlib import Path
from statistics import median
from fractions import Fraction
from datetime import datetime
from collections import Counter
import json,sys,os,hashlib,subprocess,struct,tempfile,shutil,re
primary=Path('panel')
clock=Path('instruction')
sys.path.insert(0,str(primary.resolve()))
import rectangle_score as panel
import rectangle_instructions as trace
import rectangle_limits as limits
import rectangle_endpoints as ends
dig=panel.sha
pack=panel.pack
def value(p):return json.loads(p.read_bytes())
def dispatch(p,obs):
    names={24:'271d2d1bd7321d6f6de683e3e0b8caad7ff28afc896dd63c7f16bffd75d96f42',
           37:'50fa910e7a9c21f92213229e44984eec930f64641013485c15f15f503446b165',
           39:'3c49818bbb04eab741b179840766b6df1547c324269e08abbdc833608492cb4f'}
    assert obs['sm']==148 and obs['cc']=='10.3'
    assert len(obs['rows'])==2 and len(p['jobs'])==131 and (p['samples'],p['discard'])==(21,3)
    seen={};count=checked=0
    skips=[(a,b)for a,b,_ in obs['skipped']]
    assert len(skips)==len(set(skips))
    assert sorted(skips)==[(a,b)for a,x in enumerate(obs['rows'])for b,v in enumerate(x)if v is None]
    for r,ep in enumerate(obs['rows']):
        assert len(ep)==131 and sorted(p['order'][r])==list(range(131))
        for i in p['order'][r]:
            a=ep[i]
            if a is None:continue
            job=p['jobs'][i]
            assert a['key']==job['key']and a['actual']==[job['launch']]
            assert a['checked']==job['t']*job['n']
            checked+=a['checked'];count+=1
            assert len(a['signs'])==2 and all(re.fullmatch('[0-9a-f]{64}',h)for h in a['signs'])
            assert seen.setdefault((job['d'],job['n']),a['signs'])==a['signs']
            e=a['events'];m=a['marks']
            assert len(e)==120 and len(m)==48 and e[0][0]==0
            assert len(a['names'])==3 and a['names'][2]==names[job['code']]
            assert all(t>0 and c>0 and 0<=sm<148 for t,c,sm in m)
            assert all(t>0 for s,t in e)and all(s+t<=u+2 for (s,t),(u,_)in zip(e,e[1:]))
            assert a['samples']==[[e[5*j+k][1]for j in range(3,24)]for k in (2,3)]
    assert checked==obs['checked'] and count+len(skips)==262
    return seen

def score(v,new,records):
    q=[]
    for arm in range(2):
        for epoch in [0,1]:
            e=[];b=[];c=0;w=0
            for i in new:
                ys=records[epoch][i]['samples'][arm];y=median(ys)
                x=v[i][arm]
                e.append(abs(Fraction(x,y)-1));b.append(Fraction(x,y)-1)
                c+=x<min(ys);w+=x>max(ys)
            q.append(dict(mape=float(100*sum(e)/len(e)),signed=float(100*sum(b)/len(b)),early=c,late=w,
                          within=sum(z<=Fraction(1,10)for z in e)))
    return dict(at=q,mape=sum(a['mape']for a in q)/4)
def report(boards):
    assert boards in (['A'],['A','B'])
    m=value(primary/'seal.json')
    assert dig((primary/'seal.json').read_bytes())=='217c8675af0c3fafcbcbca3e3532ea11c9fbc9c720bd006cec38257eccc4e0a3'
    for name,h in m['content'].items():assert dig((primary/name).read_bytes())==h,name
    p=value(primary/'rect-plan.json')
    assert pack(p)==(clock/'rect-plan.json').read_bytes()
    jobs=panel.check(primary)
    assert len(jobs)==131
    link=ends.combine(clock,Path('endpoints'))
    assert pack(link)==Path('endpoints/report.ref').read_bytes()
    assert dig(pack(link['rows']))=='6dbe9239bb167aa782506fc711ac9ed6024dfc3d7ec1ef55ad52b146a5f76517'
    out=dict(boards={},shapes=[],cross=link['totals'],edges=list(panel.edges(jobs)))
    for i,j in enumerate(jobs[:129]):
        r=value(clock/'rows'/f'{i}.json')
        u=limits.terms(r)
        assert (u['k'],u['n'])==(j['k'],j['n']) and r['key']==j['key']
        out['shapes'].append(dict(u,panel=j['ns'],ceiling=j['upper'],seen=j['old']))
    signs={}
    for board in boards:
        d=Path('hardware')/board
        obs=value(d/'observed.json')
        assert obs['board']==board and obs['committed']==m['utc']
        assert datetime.fromisoformat(m['utc'])<datetime.fromisoformat(obs['started'])
        seen=dispatch(p,obs)
        for key,h in seen.items():assert signs.setdefault(key,h)==h
        rec=obs['rows']
        ts=trace.table(primary,clock,obs)
        scores=[panel.compare(jobs,q)for q in rec]
        assert pack(scores)==(d/'scores.json').read_bytes()
        t=trace.score(ts,rec)
        assert pack(t)==(d/'instruction-scores.json').read_bytes()
        b=limits.calculate(jobs,rec,clock)
        assert pack(b)==(d/'order-limits.json').read_bytes()
        ids=[i for i in range(129)if all(a[i]for a in rec)]
        new=[i for i in ids if not jobs[i]['old']]
        assert len(new)==t['new']>0
        methods={label:[[a['alternatives'][label]]*2 for a in ts]for label in trace.modes}
        methods.update(panel=[a['panel']for a in ts],trace=[a['ns']for a in ts])
        methods={key:score(v,new,rec)for key,v in methods.items()}
        for e in (0,1):
            for a in (0,1):
                for label,base in [('panel',scores),('trace',t['epochs'])]:
                    z=base[e]['stats']['new']['arms'][a]
                    assert abs(z['mape']-methods[label]['at'][2*a+e]['mape'])<1e-7
        above=[sum(median(rec[e][i]['samples'][a])>jobs[i]['upper'] for i in new)for a in (0,1)for e in (0,1)]
        view=[[q['samples']if q else None for q in r[:129]]for r in rec]
        out['boards'][board]=dict(y=view,limits=b,methods=methods,new=len(new),bounds=above,
            verified=obs['checked'],repeatClear=t['repeatClear'],markerGHz=t['markerGHz'],
            paired=t['paired'],missing=obs['skipped'])
        print(board,len(new),'shapes,',obs['checked'],'outputs,',t['repeatClear'],'separated repeats,',
              {k:round(v['mape'],5)for k,v in methods.items()},flush=True)
    vals=out['boards']['A']['limits']['check']
    lean=Path('RectanglePair.lean').read_text()
    for label,q in zip(['longer','shorter'],vals[:2]):
        data=json.loads(re.search('def '+label+r' := (\[[^\]]*\])',lean).group(1))
        assert data==limits.features(q,1)['aggregate']
    for side,record in out['boards'].items():
        comparison=record['limits']['check']
        assert comparison[:2]==vals[:2]
        for k,proof in zip(('median','all'),('measured' if side=='A'else'measuredB','all'+side)):
            a,b,u,v=comparison[-1][1][k]
            statement=lean.split('theorem '+proof+' (',1)[1].split(':= by',1)[0]
            assert f'(x : {a} ≤ a) (y : b ≤ {b})' in statement
            assert f'{u}*d ≤ {v}*e' in statement
    return out

def lean():
    with tempfile.TemporaryDirectory()as folder:
        for f in ('lean-toolchain','RectanglePair.lean','TotalOrderBound.lean'):shutil.copy(f,folder)
        for m in ('TotalOrderBound','RectanglePair'):
            msg=subprocess.check_output(['lean','-j2','-s65536','-o',m+'.olean',m+'.lean'],cwd=folder,env=dict(os.environ,LEAN_PATH=folder))
            print(msg.decode(),flush=True)
            assert b'sorryAx'not in msg and b'uses `sorry`'not in msg

def replay(rows,modes,endpoints):
    sys.path.insert(0,str(clock.resolve()))
    import verify as runner
    jobs=runner.verify()
    def update(h,words):
        h.update(struct.pack('<'+'Q'*(len(words)+1),len(words),*words))
    with tempfile.TemporaryDirectory()as temp:
        p=Path(temp)
        runner.build(p)
        for i in rows:
            k,n=jobs[i]['d'],jobs[i]['n']
            program=p/'program.txt'
            program.write_bytes(runner.program(k,n))
            for mode in modes:
                for last in endpoints:
                    v=value(Path('endpoints')/f'{i}-{mode}-{last}.json')
                    assert dig(program.read_bytes())==v['program']
                    x,y=(1,n//128-1)if last else (0,0)
                    arr=[p/'rc',program,runner.root/'39.cost',mode,'test','148','2032000','7680','3996000',
                         str(x),str(y),'0',str(n//64),'8192','16384','8192','524288','4500000000000000','128']
                    head,*pts=subprocess.check_output(arr,cwd=p).splitlines()
                    assert head.startswith(b'H ')and list(map(int,head[2:].split()))==v['summary']
                    assert len(pts)==v['summary'][2]
                    full=hashlib.sha256();norm=hashlib.sha256()
                    for line in pts:
                        r=list(map(int,line.split()))
                        update(full,r);update(norm,[*r[:3],int(r[3]!=0),*r[4:11]])
                    assert full.hexdigest()==v['trace'] and norm.hexdigest()==v['normalized']
                    print(i,mode,last,len(pts),v['trace'][:16],flush=True)
def main():
    import argparse
    if not __debug__:raise SystemExit('Enable assertions')
    parser=argparse.ArgumentParser()
    parser.add_argument('--lean',action='store_true')
    parser.add_argument('--events',nargs=3,metavar=('SHAPE','MODE','ENDPOINT'))
    a=parser.parse_args()
    man=value(Path('manifest.json'))
    for path,digest in man['files'].items():assert dig(Path(path).read_bytes())==digest,path
    assert pack(report(man['boards']))==Path('rectangle-results.json').read_bytes()
    print('Verified the original predictions, both passes, event summaries and browser data.')
    if a.lean:lean()
    if a.events:
        i,k,last=a.events
        ids=range(129) if i=='all'else [int(i)]
        kinds=trace.modes if k=='all'else [k]
        ends=range(2)if last=='all'else [int(last)]
        assert all(0<=i<129 for i in ids)and all(k in trace.modes for k in kinds)and all(i in (0,1)for i in ends)
        replay(ids,kinds,ends)

if __name__=='__main__':main()
