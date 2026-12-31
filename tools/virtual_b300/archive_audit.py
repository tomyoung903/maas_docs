"""CPU scoring and evidence checks. This program never generates a timing prediction."""
from pathlib import Path
from collections import defaultdict,Counter
from statistics import median,mean
from fractions import Fraction as F
import hashlib,json,sys
from geometry_proof import generate,SCALE
from geometry_gap import generate as gap,report

def exact(data,key='stream'):
    es=[]
    groups=defaultdict(list)
    for r in data:
        t=median(r['samples'])
        err=F(abs(r[key]-t),t)
        es.append(err);groups[r['op']].append(err)
    return mean(es),median(es),mean(mean(g)for g in groups.values()),sum(10*e<=1 for e in es)
def audit(root):
    def read(name):return json.loads((root/name).read_bytes())
    rows=read('rows.json')
    assert len(rows)==6052 and len({(r['op'],r['t'],r['d'])for r in rows})==len(rows)
    assert len({r['op']for r in rows})==44
    assert sum(len(r['samples'])for r in rows)==150552
    assert Counter(r['engine']for r in rows)==dict(wave=2673,tile=546,exchange=22,routes=2153,attention=255,decode=202,radix=201)
    for i,r in enumerate(rows):
        assert r['id']==i and r['ng']in(1,2)and r['source']in range(8)
        assert (r['op']=='fi_topk')==(r['engine']=='radix')
        assert all(type(y)is int and y>0 for y in [r['local'],r['stream'],*r['samples']])
    bodies,tots=generate(rows)
    assert tots==read('totals.json')
    for k,b in bodies.items():assert b==(root/(k+'.lean')).read_bytes(),k
    text,info=gap(root,rows)
    assert text==(root/'GapNumbers.lean').read_bytes()
    assert info==read('gap.json')
    assert (info['distinct'],info['repeated'],info['members'])==(5478,351,925)
    assert [len(info[k]['allpairs'])for k in ('ranges','medians')]==[61,553]
    report(info)
    for label,items in [('matched',[r for r in rows if r['engine']!='radix']),('radix',[r for r in rows if r['engine']=='radix']),('overall',rows)]:
        n,tr,s,l,a,b,early,low,high,near=tots[label]
        m,middle,macro,count=exact(items)
        u=exact(items,'local')[0]
        assert n==len(items)and s<=m*SCALE*n<=s+n and l<=u*SCALE*n<=l+n
        assert a<=s<=b and near==count
        print(label,n,'rows',tr,'trials')
        print('  stream %.6f%%, median %.6f%%, macro %.6f%%, local %.6f%%'%(100*m,100*middle,100*macro,100*u))
        print('  in 10%',count,'early',early,'under min',low,'over max',high)
        print('  range envelope [%.9f%%, %.9f%%]'%(100*a/(n*SCALE),100*b/(n*SCALE)))
    return rows
def verify(path,root,rows):
    idx=json.loads((root/'index.json').read_bytes())
    results=[json.loads(s)for s in path.read_text().splitlines()]
    assert len(results)==len(idx)==6052
    for x,(i,op,t,d,h) in zip(results,idx,strict=True):
        assert i==x['id'] and x['hash']==h
        r=rows[i]
        assert (op,t,d)==(r['op'],r['t'],r['d'])
        assert x['stream']==r['stream'] and x['local']==r['local'],i
        for col,time in [('ticks','stream'),('localTicks','local')]:
            assert x[time]==(x[col]*1000+2031)//2032
    print('All',len(idx)*2,'browser-engine clocks agree.')
if __name__=='__main__':
    assert __debug__
    root=Path(__file__).resolve().parent
    for line in (root/'sha256.txt').read_text().splitlines():
        h,f=line.split('  ')
        assert hashlib.sha256((root/f).read_bytes()).hexdigest()==h,f
    rs=audit(root)
    if len(sys.argv)==2:verify(Path(sys.argv[1]),root,rs)
    print('PASS')
