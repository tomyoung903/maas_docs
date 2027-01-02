"""Find every required input and position for preserving the largest worst miss."""
from sweep import *
from joint import obtain
from itertools import combinations
def evaluate(prof,keys=None,skip=None):
    subset=idx if keys is None else [idx[j]for j in sorted(keys)]
    data=arch
    if skip is not None:
        k,j=skip;item=idx[k]
        # Preserve all other sample extrema, and make this position inactive.
        data=dict(arch)
        r=data[item]=dict(data[item])
        t=r['trials']=[list(x)for x in r['trials']]
        t[0][j+1]=1;t[1][j+1]=10**6
    return obtain(data,ticks,subset,'range',prof)
def val(d):return F(*d['value'])
def entry(prof):
    base=locked['joint']['all']['range'][prof]['all']
    w=val(base)
    rows=sorted((t//3,t%3)for t,v in base['prices'])
    inputs=sorted(set(k for k,j in rows))
    reduced=evaluate(prof,inputs)
    assert val(reduced)==w
    drops=[];no_call=[]
    for k in inputs:
        no=evaluate(prof,[i for i in range(126)if i!=k])
        drops.append(no)
    for k,j in rows:
        relaxed=evaluate(prof,skip=(k,j))
        no_call.append(relaxed)
    print(prof,inputs,rows,round(float(w),6),flush=True)
    print('Remove input',[(k,round(float(val(t)),5))for k,t in zip(inputs,drops)],flush=True)
    print('Widen position',[(ij,round(float(val(t)),5))for ij,t in zip(rows,no_call)],flush=True)
    assert max(map(val,drops+no_call))<w
    return dict(rows=rows,ids=inputs,all=base,reduced=reduced,omit=drops,skip=no_call)
def power():
    out=[]
    for n in range(1,5):
        for ids in combinations([14,38,54,76],n):
            c=evaluate('free',ids)
            print(ids,round(float(val(c)),6))
            out.append(dict(ids=ids,cert=c))
    return out
if __name__=='__main__':
    assert __debug__
    a=power()
    d={p:entry(p)for p in signals}
    print(write('web/essential.json',dict(cases=d,power=a)))
