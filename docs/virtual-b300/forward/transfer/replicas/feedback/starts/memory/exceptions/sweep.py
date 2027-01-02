"""All one and two input range optima. Run from the extracted exceptions/ directory."""
from pathlib import Path
import sys,time,json
sys.path.insert(0,'build')
from family import earlier,load,inputs,profiles,Game,F,pack,sha,write
from solve import solve
from planes import verify
from collections import Counter
from itertools import combinations_with_replacement
from concurrent.futures import ProcessPoolExecutor
arch=earlier()
idx=inputs('all',arch)
ticks=load('inputs/union.json','0e13683d3b4dcfd63b904e0a96a1307de31a1f06c93e9afc3c3295b47b14ded0')['ticks']
old=load('summary/pairs.json','0b405240542b1bf06827c808e3599d561102872eac8dc83ca47ddd62d175cc7d')
locked=load('summary/union.json','7b8784bfd6ac4bbc35e9f2ac87a3823a7ed9b96e2a545c1ff3b72ec548552606')
pairs=list(combinations_with_replacement(range(126),2))
signals=['free','direct','input','flex','common']
def one(m):
    prof,i,j=m
    keys=[idx[i],idx[j]]if i<j else[idx[i]]
    g=Game(arch,ticks,keys,'range',prof)
    cert=solve(g)
    value=verify(g,cert)
    if i==j:
        ref='flex'if prof=='free'else'common'if prof=='input'else prof
        assert cert['value']==locked['single'][idx[i]]['range'][ref]['value']
        if prof=='free':assert value<=32
    elif prof=='free':assert (value>32)==((i,j)==(45,54))
    return [cert['mix'],cert['prices'],cert['scale'],cert['value']]
def count(allrows):
    own={i:F(*r[-1])for (i,j),r in zip(pairs,allrows,strict=True)if i==j}
    v=[(F(*r[-1]),i,j)for (i,j),r in zip(pairs,allrows,strict=True)if i!=j]
    assert all(t>=max(own[i],own[j])for t,i,j in v)
    print('Single <=32',sum(x<=32 for x in own.values()),'Pairs',len(v),'zero',sum(t==0 for t,i,j in v))
    for z in [0,8,16,24,31,32,40,44,45,64,128,256,512,1024]:
        usable=sum(x<=z for x in own.values())
        gaps=sum(t>z>=max(own[i],own[j]) for t,i,j in v)
        count=sum(t<=z for t,i,j in v);assert gaps+count==usable*(usable-1)//2
        if z in [0,16,24,31,32,44,45,64,512]:print(z,usable,count,gaps)
    print('Largest',[(round(float(t),5),i,j)for t,i,j in sorted(v,reverse=True)[:5]])
def run():
    assert __debug__ and len(pairs)==8001
    start=time.monotonic()
    with ProcessPoolExecutor(3)as pool:
        for profile in sys.argv[1:]or signals:
            assert profile in profiles
            rows=[]
            for r in pool.map(one,[(profile,*p)for p in pairs],chunksize=23):
                rows.append(r)
                if len(rows)%2000==0:print(profile,len(rows),round(time.monotonic()-start,2),flush=True)
            raw=pack(rows)
            print(profile,'results',write('web/'+profile+'.json',rows),len(raw))
            count(rows)
if __name__=='__main__':run()
