"""Recover all early labels and a smaller directed witness set from the archived marks."""
import sys
from release_verify import *
from release_score import summarize
from refill_literals import readings,render
from statistics import median
from datetime import datetime

def checked(b,m,p,f):
    obs=read(Path(b)/'observed.json')
    assert obs['board']==b and obs['plan']==digest(pack(p))
    assert obs['committed']==m['utc'] and datetime.fromisoformat(m['utc'])<datetime.fromisoformat(obs['started'])
    assert obs['attributes']['active']==1 and obs['sm']==148 and obs['cc']=='10.3'
    assert obs['verified']==m['totals']['outputs']
    raw=obs['records']
    report=summarize(p,raw,f)
    assert pack(report)==(Path(b)/'scores.json').read_bytes()
    r=report['sets']['all']
    assert r['exact']['individual']['verified']==r['n']==len(raw)==2085
    assert r['n']==r['head']==r['stable']==r['valid']and not r['overlap']
    literal=readings(p,obs)
    assert render(literal)in Path('RefillCard'+b+'.lean').read_text()
    d,s,margins,delays,levels=literal
    assert 0<min(delays)<=max(delays) and len(delays)==m['totals']['returns']
    assert sum(len(v)for v in levels.values())==m['totals']['blocks']
    small={'directed':[[None]*10 for _ in range(5)],'separate':[[None]*8 for _ in range(5)]}
    column=dict(zip(['separate','directed'],columns()))
    out=[];hits=0
    for index,(k,rows)in enumerate(zip(p['order'],raw,strict=True)):
        cat,pos,fast,n,_=p['rows'][k]
        assert len(rows)==n
        initial=rows[:148]
        assert [q[0]for q in initial]==p['pre']
        assert all(q[0]==q[1]for q in rows)
        after=rows[148:]
        cut=min(q[3]for q in initial if q[5]==1024)
        early=sorted(q[0]for q in after if q[2]<cut)
        assert fast==early
        hits+=len(early)
        item=report['rows'][index]
        assert item['strict']==cut-max(q[2]for q in after if q[2]<cut)
        assert item['strict']>0
        out.append([k,item['span'],item['strict']])
        if cat.endswith('-short-grid'):
            key=cat.removesuffix('-short-grid')
            assert key in small
            run=index//417
            assert small[key][run][pos]is None
            labels=column[key]
            assert fast==[x for x,v in enumerate(labels)if v>>pos&1]
            new={q[0]:q[2]for q in after}
            timestamps=[[u[2],u[3],new.get(u[0],0)]for u in sorted(initial)]
            assert all(x<y and (z>y if i in fast else z==0)for i,(x,y,z)in enumerate(timestamps))
            assert len(new)==len(fast)==74
            small[key][run][pos]=timestamps
    assert hits==r['observed']==16280
    def gap(matrix):return min(y-x for row in matrix for x,y in row)
    assert all(q['every']==21756 for k,q in report['pairs'].items()if not k.startswith('separate'))
    grid={str(n):report['sets']['grid'+str(n)]for n in (149,222,296)}
    progression={str(n):[min(v),median(v),max(v)]for n,v in levels.items()}
    return dict(start=obs['started'],n=r['n'],outputs=obs['verified'],all=r,grid=grid,clock=progression,marks=small,
        strict=min(margins),directed=gap(d),singleton=gap(s),cases=out,delay=sorted(Counter(delays).items()))

def generate(boards,prior):
    m,p,f=verify()
    return dict(seal=digest(Path('seal.json').read_bytes()),prior=prior,
        forecasts=[[x['spanNs'],x['waveNs'],*x['nominalTicks']] for x in f],
        boards={b:checked(b,m,p,f)for b in boards})
def build(boards,prior):
    Path('release-results.json').write_bytes(pack(generate(boards,prior)))
def run():
    if not __debug__:raise SystemExit('Enable assertions')
    for k,h in read(Path('CHECKSUMS.json')).items():assert digest(Path(k).read_bytes())==h,k
    assert digest(Path('seal.json').read_bytes())=='0375de7e4909a2aec507657f793f910929f1c20e25344baf4e2d497992ecf5f1'
    result=read(Path('release-results.json'));boards=list(result['boards'])
    rebuilt=generate(boards,result['prior'])
    assert pack(rebuilt)==Path('release-results.json').read_bytes()
    modules.append('RefillEvidence')
    for b,v in rebuilt['boards'].items():
        print('Card',b,v['n'],'launches. Directed gap',v['directed'],'singleton gap',v['singleton'],'elapsed comparison',v['all']['time'],flush=True)
        modules.append('RefillCard'+b)
    if '--synthetic'in sys.argv:synthetic(*verify()[1:])
    if '--lean'in sys.argv:lean()
if __name__=='__main__':run()
