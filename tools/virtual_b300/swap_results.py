"""Recompute all preregistered measures and test a shared delay hypothesis."""
from pathlib import Path
from fractions import Fraction
from statistics import median
import json,hashlib,sys,tempfile
from swap_plan import pack
from swap_score import twice,PAIRS,MASKS,sign
from swap_verify import verify,synthetic,build as prove,lemmas
from swap_review import review,compare
def read(f):return json.loads(Path(f).read_bytes())
def sha(b):return hashlib.sha256(b).hexdigest()
def twice_ns(q,kind):
    if kind=='median':return q['time'],q['time']
    if kind=='ranges':return 2*q['min'],2*q['max']
    if kind=='blocks':return min(q['blocks']),max(q['blocks'])
    raise ValueError(kind)
def bounds(q):
    transfer=-(-q['bytes']*2032//7672320)
    base=q['local']
    a,b=[-(-v*1000//2032)for v in [max(base,transfer),base+transfer]]
    assert 0<a<=b==q['pause']
    if not q['bytes']:assert a==b==q['overlap']
    return 2*a,2*b
def common(points,kind):
    # Work in half nanoseconds. A cost may be anywhere from the max
    # of the local and external clocks to their rounded serial sum.
    # There is one extra nonnegative delay shared by every input.
    rows=[(*bounds(q),*twice_ns(q,kind))for q in points]
    assert all(a<=b and 0<x<=y for a,b,x,y in rows)
    lo=Fraction(0);ids=None
    for i,(a,b,x,y)in enumerate(rows):
        e=Fraction(a-y,y)
        if e>lo:lo=e;ids=[i]
        for j,(c,k,u,v)in enumerate(rows):
            e=Fraction(x+c-b-v,x+v)
            if e>lo:lo=e;ids=[i,j]
    # Exact existence certificate at the pairwise lower bound. A model
    # value after the best admissible delay is never used as a forecast.
    p,d=lo.numerator,lo.denominator
    H=max([0]+[d*x-d*b-p*x for a,b,x,y in rows])
    for a,b,x,y in rows:
        v=max(d*a+H,d*x-p*x)
        assert d*a+H<=v<=d*b+H and d*x-p*x<=v<=d*y+p*y
    if lo:
        assert ids and p<d
        if len(ids)==2:
            a,b,x,y=rows[ids[0]]
            c,k,u,v=rows[ids[1]]
            assert (x+c-b-v)*d==(x+v)*p
    return dict(error=[p,d],cases=len(points),witness=[[points[i]['id'],points[i]['mask']]for i in (ids or [])])
def extra(z,b):
    pts=[q for r in z['rows']for q in r['points']]
    index={(r['b'],r['t'],q['mask']):q for r in z['rows']for q in r['points']}
    fixed=[index[(30,t,31)]for t in [3072,192]]
    assert all(not x['bytes']for x in fixed)
    fixedbounds=[bounds(a)for a in fixed]
    assert fixedbounds==[(169134,169134),(22822,22822)]
    src=Path('step/DelayCard'+b+'.lean').read_text()
    for j,name in enumerate(['long','short']):
        a,k=fixedbounds[j]
        for label,mode in [('Median','median'),('Range','ranges')]:
            x,y=twice_ns(fixed[j],mode)
            assert f'def {name}{label} : Row := ⟨{a},{k},{x},{y},by decide,by decide⟩'in src
    zero=[q for q in pts if q['bytes']==0]
    repeat=[q for q in zero if q['mask']==31]
    groups=dict(all=pts,zero=zero,repeat=repeat,sameGrid=fixed)
    delays={key:{tag:common(v,tag)for tag in ['median','ranges','blocks']}for key,v in groups.items()}
    assert 10*delays['sameGrid']['ranges']['error'][0]>delays['sameGrid']['ranges']['error'][1]
    # Recheck the original comparisons without relying on the score accumulator.
    for hit in z['rows']:
        assert [q['mask']for q in hit['points']]==MASKS
        by={q['mask']:q for q in hit['points']}
        for a in by.values():
            assert len(a['samples'])==24 and twice(a['samples'])==a['time']
            assert a['min']==min(a['samples'])and a['max']==max(a['samples'])
        for diff,(l,r) in zip(hit['differences'],PAIRS,strict=True):
            a,y=by[l],by[r]
            assert diff['pair']==[l,r]and diff['diff']==a['time']-y['time']
            delta=[x-t for x,t in zip(a['samples'],y['samples'],strict=True)]
            assert twice(delta)==diff['paired']
            assert diff['wins']==sum(i>0 for i in delta)
            assert diff['loss']==sum(i<0 for i in delta)
            assert diff['disjoint']==int(a['min']>y['max'])-int(a['max']<y['min'])
    return delays
def view(b,o,z):
    assert b==o['board']
    return dict(board=b,start=o['started'],verified=o['examined'],total=o['total'],passed=o['passed'],
        delays=extra(z,b),**z)
def inspect(boards):
    m,p,forecasts=verify()
    data={};obs={}
    for b in boards:
        assert b in ('A','B')
        obs[b]=read(f'{b}/observed.json')
        results=review(m,p,forecasts,obs[b])
        assert results==read(f'{b}/scores.json')
        data[b]=view(b,obs[b],results)
    if len(boards)==2:
        assert set(boards)==set('AB')
        n=compare(obs['A'],obs['B'])
        print(n,'shape pairs matched in both boards')
    return data,p,forecasts
def build(boards,prior):
    data,p,fc=inspect(boards)
    js=dict(boards=data,seal=sha(Path('seal.json').read_bytes()),prior=prior)
    Path('swap-results.json').write_bytes(pack(js))
def run():
    if not __debug__:raise ValueError('Enable assertions')
    for k,h in read('CHECKSUMS.json').items():assert sha(Path(k).read_bytes())==h,k
    assert sha(Path('seal.json').read_bytes())=='7d1786bf7d82e229d08483731b749c4020f95207f8b5f560f9d37f8f027ce386'
    result=read('swap-results.json')
    assert result['seal']==sha(Path('seal.json').read_bytes())
    data,p,fc=inspect(result['boards'])
    assert data==result['boards']
    for b,v in data.items():
        print('Card',b,v['passed'],'shapes and',v['verified'],'verified outputs')
        print('Main score',v['score'])
        print('Share KV only',v['contrasts'][0])
        print('Common delay, two repetitions at batch 30',v['delays']['sameGrid'])
    if '--lean'in sys.argv:
        lemmas.append('CommonDelay')
        for card in data:lemmas.append('DelayCard'+card)
        with tempfile.TemporaryDirectory()as path:prove(Path(path),False)
    if '--synthetic'in sys.argv:synthetic(p,fc)
if __name__=='__main__':run()
