"""Replay the registered TMA scores, then verify two post-measurement certificates."""
from tile_verify import verify,pack,counts,modules,lean,fake
from tile_score import summarize,budget,recurrence,order
from fractions import Fraction
from pathlib import Path
from datetime import datetime
import sys,json,re,hashlib,statistics,math
def read(f):return json.loads(Path(f).read_bytes())
def sha(b):return hashlib.sha256(b).hexdigest()
def ratio(a):return [a.numerator,a.denominator]
def extremes(s):
    # Reconstruct all 13 maxima from raw block records.
    half=[];full=[]
    for row in s['rows']:
        first,again=(q['slow']for q in row['arms'])
        x,y=first[1],again[1]
        gap=Fraction(abs(x-y),x+y)
        near,far=(first[0],again[2])if first[0]>again[2]else(again[0],first[2])
        lower=Fraction(max(0,near-far),near+far)
        half.append((gap,row['params'],max(x,y),min(x,y)))
        full.append((lower,row['params'],near,far))
    out={}
    for label,items in [('medians',half),('ranges',full)]:
        e,params,a,b=max(items)
        assert 0<e<1 and e==Fraction(a-b,a+b)
        for v,_,u,t in items:
            if not v:continue
            assert u>t
            center=Fraction(2*u*t,u+t)
            assert abs(center/u-1)==abs(center/t-1)==v<=e
        out[label]=dict(error=ratio(e),params=params,high=a,low=b)
    return out
def card(text,samples):
    # The Lean statement requires every elapsed interval to be at least
    # the corresponding minimum. It also specifies two attained values.
    body=text.split('def bound (d j T : Nat) :=')[1].split('structure Evidence')[0]
    tuples=sorted((int(j)+1,int(d),int(t))for d,j,t in re.findall(r'd = ([0-9]+) ∧ j = ([0-9]+) ∧ ([0-9]+) ≤ T',body))
    assert tuples==samples and len(tuples)==12
    v={(s,d):t for s,d,t in tuples}
    span=min((s for s,d,t in tuples if d==1),key=lambda s:Fraction(v[s,1],s))
    low=v[span,1]//span;top=v[96,4]
    assert f'serial : r 1 {span-1} {v[span,1]}'in text and f'piped : r 4 95 {top}'in text
    assert f'def pair (c f : Nat) := c + f ≤ {low} ∧ 96*c + f ≤ {top}'in text
    # Independent exhaustive projection, including zero service.
    limit=min(t//s for s,d,t in tuples)
    assert limit==top//96 and low>=limit
    border=[]
    for c in range(limit+1):
        b=min(budget(d,s,c,t)for s,d,t in tuples)
        assert b==min(low-c,top-96*c)and b>=0
        assert all(recurrence(d,s,c,b)<=t for s,d,t in tuples)
        assert any(recurrence(d,s,c,b+1)>t for s,d,t in tuples)
        border.append(b)
    # Each individual observation admits one of these witnesses. Both
    # fail on the whole set even though all their parameters are positive.
    witnesses=[[1,low],[limit,top-96*limit+1]]
    assert all(not all(recurrence(d,s,c,f)<=t for s,d,t in tuples)for c,f in witnesses)
    assert all(any(recurrence(d,s,c,f)<=t for c,f in witnesses)for s,d,t in tuples)
    return dict(sumBound=low,serial=v[span,1],serialSteps=span,pipeline=top,limit=limit,
        choices=sum(x+1 for x in border),positiveService=sum(x+1 for x in border[1:]),
        gap128=border[192],failure=witnesses)
def review(m,p,obs,s,b):
    assert b==obs['board']and b in ('A','B')and obs['sm']==148 and obs['cc']=='10.3'
    assert obs['committed']==m['utc'] and datetime.fromisoformat(obs['started'])>datetime.fromisoformat(m['utc'])
    assert obs['plan']==m['source']['tile-plan.json']==sha(pack(p))
    assert obs['verified']==counts(p)['words']
    assert [v['depth'] for v in obs['attributes']]==[1,2,4,8]
    assert all(v['active']==1 and v['attrs'][1:5]==[0,0,28 if v['depth']==1 else 32,103]for v in obs['attributes'])
    assert s==summarize(p,obs['records'])and s['valid']
    v=s['stats']
    assert v['blocks']==353600 and v['smChanged']==0 and v['distinctSM']==v['launches']==5200
    vmin={};readings=0
    for i,(q,params,details)in enumerate(zip(s['rows'],p['order'],obs['records'],strict=True)):
        assert q['params']==params
        n,steps,u,a,d=params
        for arm in (0,1):
            trials=details[p['discard']:]
            assert len(trials)==13
            peaks=[]
            for rep,trial in enumerate(trials):
                bins=trial[arm]
                assert len(bins)==n
                peaks.append(max(point[-1]for point in bins))
                for rank,(sm0,sm1,t0,t1,ticks)in enumerate(bins):
                    assert sm0==sm1 and t0<t1 and ticks>0
                    ident=(steps,d)
                    cursor=(ticks,i,arm,rep,rank,sm0)
                    vmin[ident]=min(vmin.get(ident,cursor),cursor)
                    readings+=1
            assert [min(peaks),sorted(peaks)[6],max(peaks)]==q['arms'][arm]['slow']
    assert readings==v['blocks']
    table=sorted((s,d,v[0])for (s,d),v in vmin.items())
    proof=card(Path(f'TileCard{b}.lean').read_text(),table)
    assert proof['gap128']==s['budget'][2]
    assert s['minimum']==max(-(-(s*24576)//t)for s,d,t in table)
    assert max(Fraction(s*24576,t)for s,d,t in table)==Fraction(96*24576,proof['pipeline'])
    assert v['below128']==0
    cut=[]
    for steps,d,T in table:
        t,i,arm,r,rank,sm=vmin[steps,d]
        assert t==T
        cut.append(dict(steps=steps,slots=d,ticks=T,case=i,call=arm,repeat=r,block=rank,sm=sm))
    def counts_of(xs,k):return [sum(r[k]==i for r in xs)for i in (-1,0,1)]
    c=s['contrasts']
    tests=dict(firstRepeat=counts_of(c['repeat'],6),depth=counts_of(c['depth'],7),
      equalVolume=counts_of([r[4]for r in c['equal']],1))
    limits=extremes(s)
    return dict(board=b,start=obs['started'],verified=obs['verified'],stats=s['stats'],minimum=s['minimum'],
        proof=proof,active=cut,history=limits,comparisons=tests,rows=s['rows'])
def pooled(records):
    a,b=(records[k]for k in 'AB')
    def allowed(t):
        m=t['proof']['limit']
        assert min(x['ticks']//x['steps']for x in t['active'])==m
        return {(c,f)for c in range(m+1)for f in range(1+min(
            budget(x['slots'],x['steps'],c,x['ticks'])for x in t['active']))}
    left=allowed(a);right=allowed(b)
    assert right<left and (192,361)in (left-right)
    assert len(left)==101665 and len(right)==95124
    assert len({p for p in right if p[0]})==94571
    assert all(t['stats']['blocks']==353600 for t in (a,b))
    return dict(observations=707200,pairs=len(right),positive=94571,
       fromA=len(left-right),fromB=0,at192=max(f for c,f in right if c==192))
def build(boards,prior):
    meta,p=verify()
    records={}
    for b in boards:
        obs=read(f'{b}/observed.json');s=read(f'{b}/scores.json')
        records[b]=review(meta,p,obs,s,b)
    js=dict(boards=records,seal=sha(Path('seal.json').read_bytes()),prior=prior)
    if boards=='AB':js['pool']=pooled(records)
    Path('tile-results.json').write_bytes(pack(js))
def run():
    if not __debug__:raise ValueError('Enable assertions')
    for k,h in read('CHECKSUMS.json').items():assert sha(Path(k).read_bytes())==h,k
    assert sha(Path('seal.json').read_bytes())=='13be4fe45bb69b4ced7d5fe0bceb9347542be4506dc8452622bee4bf684cd7d7'
    meta,p=verify()
    result=read('tile-results.json')
    assert result['seal']==sha(Path('seal.json').read_bytes())
    modules.append('TileHistory')
    for b in result['boards']:
        obs=read(f'{b}/observed.json');s=read(f'{b}/scores.json')
        v=review(meta,p,obs,s,b)
        assert v==result['boards'][b]
        print('Card',b,v['stats']['blocks'],'observations. Minimum integer byte capacity',v['minimum'])
        print('Integer constraints',v['proof'])
        print('History errors',v['history'])
        modules.append('TileCard'+b)
    if set(result['boards'])==set('AB'):
        together=pooled(result['boards'])
        assert result['pool']==together
        print('Common parameters across boards',together)
        modules.append('TileBoth')
    if '--lean'in sys.argv:lean()
    if '--synthetic'in sys.argv:fake(p)
if __name__=='__main__':run()
