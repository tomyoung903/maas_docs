"""Check all output bytes and winners against independent float32 sorting.
CUB emits an unsorted top-k. When tied, any distinct in-range indices
carrying the selected multiset are accepted. There is no timing input.
"""
import struct,hashlib,sys
from pathlib import Path
def number(n):return struct.unpack('<f',struct.pack('<I',n))[0]
def select(file,rows):
    cases=[[int(t)for t in line.split()[5:]]for line in rows.read_text().splitlines()]
    out=[]
    traces=[]
    h=hashlib.sha256()
    length=0
    with file.open()as f:
        for line in f:
            if line.startswith('W '):
                h.update(line.encode())
                length+=1
                continue
            assert line.startswith('C ')
            if out:
                assert length==16
                traces.append(h.hexdigest())
            h=hashlib.sha256();length=0
            i,cta,t,bars,issues,*buf=map(int,line.split()[1:])
            assert i==len(out)and cta==i%32 and len(buf)==24
            values,idx,high=buf[:8],buf[8::2],buf[9::2]
            assert all(x==0 for x in high)and len(set(idx))==8 and min(idx)>=0 and max(idx)<4096
            row=cases[i]
            assert len(row)==4096
            assert values==[row[j] for j in idx],(i,idx)
            expect=sorted(map(number,row),reverse=True)[:8]
            assert sorted(map(number,values),reverse=True)==expect,(i,idx,list(map(number,values)),expect)
            out.append((idx,bars,issues))
    if out and length==16:traces.append(h.hexdigest())
    return out,traces

import json,hashlib,csv
from collections import Counter
BASE=Path(__file__).resolve().parent
def read(f):return json.loads((BASE/f).read_bytes())
ISA=read('radix-isa.json')
DATA=read('radix-words.json')
RULES=ISA['costs']
KEYS=[i[0]for i in ISA['program']]
WIDTHS=(2048,3072,4096,5120,7168,8192)
BATCHES=(148,1184)
BITS=list(range(3,33))
CHECK=read('replay.json')
B='B 148 2032000 7680 3996000\n'
def sha(data):return hashlib.sha256(data).hexdigest()
def verify(path,key):
    if sha(path.read_bytes())!=CHECK[key]:raise ValueError('replay mismatch '+key)
def program(t,w,alt=0,rcp=2):
    code=[x.copy()for x in ISA['program']]
    dims=dict(rows=t,width=w,resident=((w+4095)//4096)*4096)
    for pc,j,arg in ISA['parameters']:code[pc][j]=4*(512+dims[arg])
    if alt:
        for pc,j,x in ISA['alternate']:code[pc][j]=x
    n=len(code)
    out=[f'P 17 0 {t} 1 1 512 1 1 {n} {n} 400 401 402 403 404 405 406 407']
    for pc,row in enumerate(code):
        if row[0]=='rcp':row[-1]=4*(512+rcp)
        out.append(str(pc)+' '+' '.join(map(str,row)))
    return '\n'.join(out)+'\n'
def inputs(t,w,alt=0):
    def line(i,k,x):return ' '.join(map(str,[i,k,*DATA['pointers'][alt],*x]))+'\n'
    if t==32:return ''.join(line(i,i%32,v)for i,v in enumerate(DATA['primary']))
    d=DATA['bits'][str(w)]
    row=d['words'].copy()
    out=[]
    for id_ in [*BITS,103,112,123,132]:
        row[d['ninth']]=0x3fffffff ^ (1<<(32-id_%100))
        out.append(line(id_,0 if id_<100 else t-1,row))
    return ''.join(out)
def shape(pc,lanes,g,e,h,n,stack,sh,at,post,barrier,kinds,stats,scenario):
    u,a,c=RULES[pc]
    name=kinds[pc]
    assert 0<lanes<2**32 and g&lanes==g
    assert c in range(1<<17) and ((c>>5)&7)!=6 and ((c>>8)&7)!=6
    stats['issues']+=1
    stats['lanes']+=g.bit_count()
    if name=='stop':assert g==0
    if e:
        stats['requested_lane_bytes']+=n
        stats['sectors']+=e
    if sh:stats['shared_bytes']+=sh
    if h:stats['bank_rounds']+=h
    if at:stats['atomic_addends']+=at
    if barrier:stats['barriers']+=1
    if post:stats['posts']+=1
    if stack:stats['stack_sectors']+=stack
    if not g:
        stats['off']+=1
        if name in {'bar','bulk','gs','ss','sl','ls','ll','windows','incShared','addShared','await','arrive','exit'}:
            assert not (e+h+stack+at+barrier+post)
            return ('control','alu',1,0,c)
    if e:
        assert name in ('bulk','gs')
        if name=='bulk':
            assert 0<e<=512 and sh==n==e*32
            stats['copies']+=1
        return ('memory','copy' if name=='bulk' else 'store',1,e*32,c)
    if h:
        assert name in {'ss','sl','windows','incShared','addShared'}
        return ('memory','shared',1,128*h,c)
    if stack:
        assert name in ('ll','ls')
        kind='shared'if scenario=='stackLocal'else ('load' if name=='ll'else 'store')
        return ('memory',kind,1,stack*32,c)
    if name=='bar':
        assert barrier==32
        return ('control','barrier',1,0,c)
    if name=='arrive':
        assert post==1
        return ('control','publish',1,0,c)
    if name=='await':
        assert g==0xffffffff
        stats['waits']+=1
        return ('control','phase',1,0,c)
    if name=='exit' and g:
        assert g==0xffffffff
        return ('control','exit',1,0,c)
    assert u!='memory'
    return (u,'alu',a,0,c)
def parse(log,scenario,kinds):
    byrow=[];counters=[]
    with log.open()as f:
        for line in f:
            if line.startswith('C '):
                i,cta,_,bars,issues,*buf=map(int,line.split()[1:])
                assert i==len(byrow)
                byrow.append([]);stats=Counter()
                counters.append(stats)
                continue
            _,id_,warp,*values=line.split()
            assert i==int(id_)and int(warp)==len(byrow[-1])
            path=[shape(*map(int,z.split(',')),kinds,stats,scenario)for z in values]
            assert path[-1][1]=='exit'
            assert sum(r[1]=='barrier'for r in path)==bars
            assert sum(r[1]=='phase'for r in path)==1
            if any(r[1]=='copy'for r in path):
                ops=[r[1]for r in path]
                assert ops.index('copy')<ops.index('publish')<ops.index('phase')
            byrow[-1].append(tuple(path))
            if int(warp)==15:
                assert stats['copies']==stats['posts']==1 and stats['waits']==16
                assert stats['issues']==issues and stats['barriers']==16*bars
                assert stats['requested_lane_bytes']==16480
    assert len(byrow)==40 and all(len(x)==16 for x in byrow)
    return byrow,counters
def bundle(blocks):
    order={}
    groups=Counter(tuple(order.setdefault(w,len(order))for w in cta)for cta in blocks)
    out=['K 16 32 %d 1'%len(order)]
    for w in order:
        out.append('P '+str(len(w)))
        out.extend(' '.join(map(str,k))for k in w)
    out.append('W '+str(len(groups)))
    out.extend('G %d '%v+' '.join(map(str,k))for k,v in groups.items())
    return '\n'.join(out)+'\n'
def decode(file,w):
    idx=DATA['bits'][str(w)]['ninth']
    template=DATA['bits'][str(w)]['words']
    with file.open()as f:
        for h in f:
            assert h.startswith('C ')
            id_,cta,rounds,bars,issues,*output=map(int,h.split()[1:])
            assert len(output)==24
            ids=output[8::2]
            row=template.copy();row[idx]=0x3fffffff ^ (1 << (32-id_%100))
            assert len(set(ids))==8 and output[9::2]==[0]*8
            assert [row[i]for i in ids]==output[:8]
            assert sorted(map(number,row),reverse=True)[:8]==sorted(map(number,output[:8]),reverse=True)
            warps=[]
            for warp in range(16):
                k,i,j,ev=next(f).split(' ',3)
                assert k=='W' and (int(i),int(j))==(id_,warp)
                warps.append(ev)
            yield id_,cta,issues,bars,ids,warps
def compileRow(kinds,xs,w):
    stats=Counter()
    paths={}
    ids=[]
    for warp,line in enumerate(xs):
        seq=[];posted=waited=0
        for item in line.split():
            values=tuple(map(int,item.split(',')))
            pc=values[0]
            unit,kind,a,b,c=shape(*values,kinds,stats,'primary')
            if kind=='publish':
                assert warp==0 and posted<2
                if posted:kind+='1'
                posted+=1
            elif kind=='phase':
                assert waited<2
                if waited:kind+='1'
                waited+=1
            seq.append('%s %s %d %d %d'%(unit,kind,a,b,c))
        assert seq[-1].split()[1]=='exit' and waited==(w+4095)//4096
        assert not warp and posted==waited or warp and not posted
        ids.append(paths.setdefault(tuple(seq),len(paths)))
    assert stats['copies']==stats['posts']==(w+4095)//4096
    assert stats['waits']==16*stats['posts']and stats['requested_lane_bytes']==4*w+96
    return paths,ids,stats
def make(paths,ids,t):
    reps=t//148
    assert t%148==0
    lines=[f'K 16 {t} {len(paths)} {reps}']
    for path in paths:
        lines.append('P '+str(len(path)))
        lines.extend(path)
    lines.extend(['W 1\nG 148 '+' '.join(map(str,ids))]*reps)
    return '\n'.join(lines)+'\n'

def normal(dir,which):
    name='rev' if which=='reverse' else 'fwd'
    rows,_=parse(dir/(name+'.log'),which,KEYS)
    text=B+bundle(rows[:32])
    if which=='primary':text+=''.join(bundle([row]*32)for row in rows[32:])
    (dir/(which+'.txt')).write_text(text)
    if which=='primary':verify(dir/'primary.txt','primary.txt')
def expanded(dir,w):
    checks=read('tests/'+str(w)+'.json')
    same={}
    solutions={}
    text=B
    for t in BATCHES:
        for i,cta,issues,bars,ids,warps in decode(dir/f'{t}-{w}.log',w):
            pos=i%100
            h=sha(''.join(warps).encode())
            if t==148 and i<100:
                solutions[i]=compileRow(KEYS,warps,w)
                same[i]=h
            assert h==same[pos] and cta==(0 if i<100 else t-1)
            if i>=100:continue
            paths,labels,stats=solutions[i]
            assert stats['issues']==issues and stats['barriers']==16*bars
            part=make(paths,labels,t)
            row=checks[(t//148>1)*30+pos-3]
            assert row['events']==h and row['traffic']==stats and row['pc']==sha(part.encode()) and row['order']==ids
            text+=part
    path=dir/(str(w)+'.txt')
    path.write_text(text)
    verify(path,str(w)+'/launch.txt')
