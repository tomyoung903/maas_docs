"""Pack and recover both relative timestamps and both SM labels. No absolute device clocks."""
from pathlib import Path
from array import array
from itertools import product
import os,hashlib,lzma,gzip,json,struct,sys
from ordering import recover,project,Counter,pack,digest,chunks
from order_score import score
import residence_score

def encode(plan,obs):
    # Column-major to keep this archive small.
    words=array('i')
    buf=bytearray()
    for (i,n,r),rec in zip(plan['order'],obs['records'],strict=True):
        assert rec and len(rec)==n
        words.extend(x for row in rec for x in row)
    assert words.itemsize==4
    if sys.byteorder!='little':words.byteswap()
    b=words.tobytes()
    for i in range(16):buf.extend(b[i::16])
    return lzma.compress(buf,preset=2),digest(b)

def inspect(plan,compressed,meta):
    b=lzma.decompress(compressed)
    n=sum(j[1]for j in plan['order'])
    assert len(b)==16*n
    block=bytearray(len(b))
    for i in range(16):block[i::16]=b[i*n:(i+1)*n]
    assert digest(block)==meta['blocks']
    sets=[];pos=total=0
    for i,k,r in plan['order']:
        a=block[pos:pos+16*k];pos+=len(a)
        vec=list(struct.iter_unpack('<4i',a))
        assert all(0<=l<148 and 0<=d<148 and 0<=s<t for l,d,s,t in vec)
        assert len(vec)==k and min(x[2]for x in vec)==0
        sets.append(vec)
        total+=k*plan['configs'][i][0]
    assert pos==len(b) and total==meta['values'] and meta['capacity']==[c for x,y,c in plan['configs']]
    return dict(records=sets,**meta)

def compact(plan,obs):
    # For the browser, send the two extreme times used by the overlap test.
    b=bytearray(b'ORD1')
    for (i,n,r),v in zip(plan['order'],obs['records'],strict=True):
        b.extend(struct.pack('<BBHII',i,r,n,max(x[2]for x in v),min(x[3]for x in v)))
        for j in (0,1):b.extend(bytes(x[j]for x in v))
    return bytes(b)

def family(g,n,a,b,d):
    assert 0<=a<=8 and 0<=b<=8 and 0<=d<=8 and a<=b+d
    rows=chunks(g,n)
    small=[bytes(x for g in v[:3]for x in g)for v in rows]
    long=[bytes(g) for v in rows for g in v[3:]if g]
    q=bytearray();prior=0
    for j,s in enumerate(small):
        cut=0 if j==0 else (a if n>=(j+1)*148 else b)+(j-1)*d
        assert prior<=cut<=len(long)
        q.extend(b''.join(long[prior:cut]));q.extend(s);prior=cut
    q.extend(b''.join(long[prior:]))
    assert len(q)==n
    return bytes(q)

def challenge(g,v):
    target=project(g,445)[1];slots=[108,236,404]
    assert all(target[i]==142 for i in slots)
    c=[(a,b,d)for a,b,d in product(range(9),repeat=3) if a<=b+d]
    options={h:family(g,445,*h)for h in c}
    assert len(c)==609 and target==options[6,8,7]
    assert len(set(options.values()))<=609
    choices=[]
    for k in range(8):
        fits=[p for p,z in options.items()if all(z[i]==target[i] for j,i in enumerate(slots)if k>>j&1)]
        choices.append(len(fits))
    assert fits==[(6,8,7)]
    examples=[(5,6,8),(6,6,8),(6,7,7)]
    diffs=[[i for i,x in enumerate(target)if x!=options[h][i]]for h in examples]
    assert all(diffs)and len(set().union(*diffs))==sum(map(len,diffs))
    return dict(counts=choices,intervals=[[min(s),max(s),len(s)]for s in diffs],
        readings=[v[i]for i in slots],match=v==target)

def audit(plan,old,g,obs,isTransfer):
    vs=json.loads(Path('placement.json').read_bytes())
    if isTransfer:output=score(plan,vs,old,obs)
    else:output=residence_score.score(plan,vs,obs)
    stats=Counter();both=[];four=[]
    for index,((i,n,rep),row)in enumerate(zip(plan['order'],obs['records'],strict=True)):
        x=bytes(r[0]for r in row)
        a,b=project(g,n)
        assert b==family(g,n,6,8,7)
        stats.update(launches=1,blocks=n,countMatches=int(Counter(a)==Counter(x)),wave=int(x==a),interleaved=int(x==b),
          exactLabels=sum(u==v for u,v in zip(b,x)))
        if n==155 and i==0:both.append(x)
        if n==445 and i==1 and isTransfer:four.append(challenge(g,x))
    assert both and plan['order'][0]==[0,155,0]
    j=project(g,155)[1]
    return output,dict(total=dict(stats),first=digest(both[0]),next=digest(both[1]),
        path=[q for q,(a,b)in enumerate(zip(both[0],j))if a!=b],controls=len(both)-1,normal=sum(v==j for v in both[1:]),
        marker=four)
