"""Construct public score rows from precomputed predictions and raw samples. Standard library only."""
from pathlib import Path
from collections import defaultdict,Counter
from statistics import median,mean,quantiles
from fractions import Fraction
import re,os,json,csv,sys,hashlib
source,web,last,pipe=map(Path,sys.argv[1:5])
out=web/'benchmarks'
out.mkdir(exist_ok=True)
def read(p):return json.loads(p.read_bytes())
def digest(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def write(f,d):(out/f).write_text(json.dumps(d,sort_keys=True,separators=(',',':'))+'\n')
def group(op):return {'at':'PyTorch','fi':'FlashInfer','v':'vLLM'}[op.split('_')[0]]
names=dict(re.findall(r"(\w+):'([^']+)'",(web/'article.mjs').read_text().split('const names={')[1].split('}')[0]))
def obs(r,ys):
    ys2=[int(x)for x in ys]
    assert ys2==ys and min(ys)>0 and len(ys)%2
    r['samples']=ys2
    r['measured']=median(ys2)
    return r
def gettag(r):return r['op'],r['t'],r['d']
def published(n):
    raw=read(web/(n+'.json'));return raw if isinstance(raw,list)else[raw]
def metrics(rows):
    n=len(rows)
    a=[Fraction(abs(r['stream']-r['measured']),r['measured'])for r in rows]
    op=defaultdict(list)
    for r,v in zip(rows,a):op[r['op']].append(v)
    return dict(n=n,operations=len(op),trials=sum(len(r['samples'])for r in rows),
        mape=100*float(mean(a)),p50=100*float(median(a)),p90=100*float(quantiles(a,n=10,method='inclusive')[-1]),
        macro=100*float(mean(mean(u)for u in op.values())),within=sum(z<=Fraction(1,10)for z in a),
        fast=sum(r['stream']<r['measured']for r in rows),local=100*mean(abs(r['local']/r['measured']-1)for r in rows))
# Rejoin all measured lists, including cases with multiple launches.
m={}
for s in 'chip-full radix-normal ring-observations cluster-observations chip-nine chip-exchange chip-split matrix-observations'.split():
    for q in published(s):
        assert q['case']not in m
        m[q['case']]=q
c={x['case']:x for x in read(web/'coverage.json')}
compare=read(last/'local.json')['rows']
main=[]
for a,b in zip(read(last/'stream.json')['rows'],compare,strict=True):
    k=a['case'];x=m[k]
    assert k==b['case']and gettag(a)==gettag(b)==gettag(x)==gettag(c[k]) and a['primary']==x['primary']
    r=dict(id=f'm{k}',case=k,op=a['op'],lib=group(a['op']),t=a['t'],d=a['d'],name=names[a['op']],
        primary=a['primary'],stream=a['predicted_ns'],local=b['predicted_ns'],ticks=a['ticks'],localTicks=b['ticks'],
        requests=a['request_bytes'],issues=a['warp_instructions'],launches=c[k]['launches'])
    obs(r,x['samples'])
    assert r['measured']==a['measured_ns']==b['measured_ns'] and len(r['samples'])==a['trials']
    main.append(r)
assert len(main)==len(m)==len(c)==82 and len(set(map(gettag,main)))==82
# Derive grid forecasts by summing integer wave ticks. No timing data is read by this function.
model=read(web/'grid-ticks.json')
def grid(i,n):
    s=model['spec'][i];full,tail=divmod(n,s['cap'])
    ret=dict(requests=n*s['sectors']*32,issues=n*s['issues'],waves=full+bool(tail))
    for mode in ['stream','local']:
        tab=model['ticks'][i][mode]
        time=full*tab[-1]+tab[tail]
        ret['ticks'if mode=='stream'else'localTicks']=time
        ret[mode]=(time*1000000+model['clock']-1)//model['clock']
    return ret
ops=['at_add','at_gelu','at_mul','at_tanhgelu']
def gridrows(fname,archive,prefix):
    actual=read(web/f'grid-{fname}.json')
    keys={(q['i'],q['t'],q['d']):q for q in actual}
    assert len(keys)==len(actual)
    scores=list(csv.DictReader((source/f'validation/{archive}/scores.csv').read_text().splitlines()))
    out=[]
    for z in scores:
        i,t,d,n=map(int,[z[k]for k in ['program','t','d','tiles']])
        x=keys.pop((i,t,d));assert n==x['n'] and n*1024==t*d and ops[i]==z['op']
        rec=dict(id=f'{prefix}{len(out)}',op=ops[i],lib='PyTorch',name=names[ops[i]],tiles=n,t=t,d=d,**grid(i,n))
        obs(rec,x['samples'])
        assert rec['measured']==float(z['median']) and all(rec[k]==int(z[k])for k in ['stream','local','waves'])
        out.append(rec)
    assert not keys
    return out
history=gridrows('activity','grid1','g')
fresh=gridrows('fresh','prospect1','f')
shapeSeal=read(source/'frozen/prospect1/seal.json')
assert shapeSeal['table']==digest(source/'frozen/prospect1/outputs.json')
for row,q in zip(fresh,read(source/'frozen/prospect1/outputs.json'),strict=True):
    assert list(gettag(row))==q['task']and all(row[k]==q[k]['ns']for k in ['stream','local'])
manifest=read(source/'validation/prospect1/exposure.json')
assert manifest['auditThrough']==shapeSeal['utc']
prior={(q['op'],q['n']):q['runs']for q in manifest['prior']}
historyKeys={(q['op'],q['tiles'])for q in history}
assert historyKeys<=prior.keys()
assert not set(map(gettag,fresh))&set(map(gettag,main+history))
for q in fresh:
    k=(q['op'],q['tiles'])
    q['prior']='grid'if k in historyKeys else 'cache'if k in prior else 'new'
reused=Counter(r['prior']for r in fresh)
assert reused==dict(grid=30,cache=2,new=76)
allmain={gettag(r):r for r in main}
for r in history:
    if gettag(r)in allmain:
        same=allmain[gettag(r)]
        assert all(r[k]==same[k]for k in ['samples','stream','local','ticks','localTicks'])
        r['repeat']=same['id']
assert len([r for r in history if 'repeat'in r])==6
groups=dict(primary=[r for r in main if r['primary']],all=main,grid=history,
            fresh=fresh,strict=[r for r in fresh if r['prior']=='new'],repeat=[r for r in fresh if r['prior']!='new'])
counts={k:metrics(v)for k,v in groups.items()}
for k,s in counts.items():print(k,s['n'],s['operations'],s['trials'],*[round(s[x],3)for x in ['mape','p50','p90','macro','within','fast','local']])
unique=main+[x for x in history if 'repeat'not in x]+fresh
assert len(set(map(gettag,unique)))==len(unique)==473
print('unique',len(unique),sum(len(x['samples'])for x in unique))
write('measurements.json',dict(main=main,history=history,fresh=fresh,metrics=counts,
    historicalPairs=len(historyKeys),priorPairs=len(prior),distinct=len(unique),observations=sum(len(x['samples'])for x in unique),
    sealed=shapeSeal['utc'],predictionHash=shapeSeal['table']))
# Count unsupported candidates, distinct binary symbols and distinct resource demands separately.
f=source/'frozen/operator1'
s=read(f/'seal.json')
for name,sig in s['content'].items():assert digest(f/name)==sig
assert digest(out/'forecasts.json')==s['content']['forecasts.json']
blocked=read(f/'programs.json')['unsupported']
pred=read(f/'forecasts.json')
assert len(pred)==560 and len({v['sig']for v in pred})==35 and len({v['path']for v in pred})==30
assert len(blocked)==28
assert not set(read(f/'prior.json'))&set(v['sig'] for v in pred)
write('screen.json',dict(rejections=blocked,rounding=[k for k,x in read(f/'programs.json')['ok'].items()if x['rounds']]))
# Lower and upper bounds describe a separate scheduling experiment for a subset of the launch set.
steps=[list(map(int,z.split())) for z in (pipe/'shaped/both.txt').read_text().splitlines()]
assert len(steps)==93 and len(set(x[0]for x in steps))==73
witness=[]
for a in read(pipe/'score.json'):
    r=next(v for v in main if v['case']==a['case'])
    xs=r['samples'];lo,hi=min(xs),max(xs)
    assert [lo,hi]==a['bounds'] and gettag(r)==gettag(a)
    times=[q for q in steps if q[0]in a['ids']]
    lower,basic,upper=[(sum(q[j]for q in times)*125+253)//254 for j in (3,4,6)]
    label='early'if upper<lo else 'late'if lower>hi else 'open'
    assert 0<lower<=upper<=basic
    witness.append(dict(id=r['id'],programs=a['ids'],lo=lower,hi=upper,withoutPorts=basic,status=label))
assert Counter(r['status']for r in witness)==dict(open=42,early=26,late=1)
assert {z for q in witness for z in q['programs']}==set(range(73))
write('intervals.json',dict(rows=witness,waves=steps))
print('Window inclusions',Counter(r['status']for r in witness))
