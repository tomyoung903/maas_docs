"""Rebuild the original score, the collision tree and the integer capacity certificate."""
from datetime import datetime
from fractions import Fraction
from tmem_verify import *
from group_literals import data,control
import tmem_tree as tree
import tmem_groups as groups

def checksum(k):return digest(Path(k).read_bytes())
def check(raw,p,f):
    assert raw['plan']==digest(pack(p))
    assert raw['values']==len(raw['samples'])*256*128==292454400
    assert raw['cc']=='10.3' and raw['sm']==148
    bins={};cuts=[];spread={};peak=(Fraction(0),None)
    for index,((w,m,j),row) in enumerate(zip(p['order'],raw['samples'],strict=True)):
        assert len(row)==m.bit_count()
        assert len({x for a,b,u,v,x,y in row}|{u for a,b,u,v,x,y in row})==1
        assert len({v for a,b,u,v,x,y in row})==len(row)
        assert all(0<=a<b and v==y for a,b,u,v,x,y in row)
        assert min(q[0]for q in row)==0 and max(q[0]for q in row)<=min(q[1]for q in row)
        t=1+max(q[1]for q in row)
        assert j==len(bins.setdefault((w,m),[]))
        bins[w,m].append(t)
        share=any(m&mask==mask for mask in groups.target)
        speed=Fraction(len(row)*4161536,t)
        if speed>peak[0]:peak=(speed,[index,w,m,j,t,len(row)*4161536])
        cuts.append([m,t,speed>512,speed>1024,(1+int(share))*4161536>256*t])
    assert len(bins)==1275 and all(len(v)==7 for v in bins.values())
    assert sorted(k for k,v in bins.items()if not all(0<x<1000000 for x in v))==[]
    assert f['pairs']==list(groups.target)
    for w in widths:
        a=[];b=[]
        for m in groups.cells:
            (b if tree.collision(m,groups.target)else a).extend(bins[w,m])
        spread[str(w)]=[min(a),max(a),min(b),max(b)]
    def sums(k):return sum(x[k]for x in cuts)
    return bins,spread,peak[1],[sums(t)for t in (2,3,4)]

def review(meta,p,f,b,plan):
    raw=read(Path(b)/'observed.json')
    assert raw['committed']==meta['utc']and raw['board']==b
    assert datetime.fromisoformat(raw['started'])>datetime.fromisoformat(meta['utc'])
    bins,bounds,wit,counts=check(raw,p,f)
    s=score(p,f,raw)
    assert pack(s)==(Path(b)/'scores.json').read_bytes()
    assert all(s['stable'][str(w)+'-'+str(m)]==v for (w,m),v in bins.items())
    v=s['summary']['all']
    assert v['count']==v['stable']==v['together']==v['samePartition']==8925
    assert counts==[v['shared512'],v['shared1024'],v['local256']]
    assert s['peaks']['all']['idx']==wit[0]
    assert data(s)in Path('GroupCard'+b+'.lean').read_text()
    values=groups.proof(*control(s))
    for q in range(7):
        # Check every shuffled pass, even though the proof names the first pass only.
        samples={m:bins[32,m][q]for m,t,a,drop in values['cuts']}
        assert values['minimum']==[max(groups.ceiling(c,m,t)for m,t in samples.items())for c in groups.cells]
    answer=[]
    for w in widths:
        for j in range(7):
            out,path=tree.walk(plan,lambda m:bins[w,m][j]*256>=2*4161536)
            assert list(groups.target)==out
            answer.append(path)
    assert all(x==answer[0]for x in answer)
    assert all(y<2*4161536//256<=z for x,y,z,t in bounds.values())
    return dict(board=b,date=raw['started'],wordChecks=raw['values'],summary=v,peak=wit,pairs=s['pairs'],
        widths={str(w):[bins[w,m]for m in groups.cells]for w in widths},
        bounds=bounds,path=answer[0],groups=values)

def generate(boards,prior):
    m,p,f=verify()
    specs=tree.design()
    assert tree.leanBody(specs['tree'])in Path('CollisionTree.lean').read_text()
    return dict(boards={b:review(m,p,f,b,specs['tree'])for b in boards},
        prior=prior,tree=specs,seal=checksum('seal.json'))
def build(boards,prior):
    Path('tmem-results.json').write_bytes(pack(generate(boards,prior)))
def compile_lean(boards):
    names=['TrafficWindow','RegisterGrouping','GroupCount','TmemWindow','CollisionTree','RareColumn','FixedCollision']
    for b in boards:names+=['GroupCard'+b,'CapacityCard'+b]
    with tempfile.TemporaryDirectory()as path:
        for f in ['lean-toolchain']+[s+'.lean'for s in names]:shutil.copyfile(f,Path(path)/f)
        for k in names:
            r=subprocess.run(['lean','-j2','-s65536','-o',k+'.olean',k+'.lean'],cwd=path,
             stdout=subprocess.PIPE,stderr=subprocess.STDOUT,env=dict(os.environ,LEAN_PATH=path))
            print(r.stdout.decode(),flush=True);r.check_returncode()
            assert b'sorryAx'not in r.stdout and b'uses `sorry`'not in r.stdout
def synthetic():
    p=read(Path('tmem-plan.json'))
    f=table(p);b=sorted(read(Path('tmem-results.json'))['boards'])[0]
    raw=read(Path(b)/'observed.json')
    for column,bad in ((0,-1),(1,0),(2,999),(3,99),(4,999),(5,99)):
        row=raw['samples'][0][0]
        saved=row[column];row[column]=bad
        try:check(raw,p,f)
        except AssertionError:pass
        else:raise AssertionError('bad trace accepted')
        row[column]=saved
    for m in range(256):
        for n in (1,64,65,16352,16353,32687,32688):
            for c in range(256):
                r=groups.ceiling(c,m,n);need=(m&c).bit_count()*4161536
                assert (r-1)*n<need<=r*n
    print('Six bad traces rejected. Checked 458,752 integer ceiling boundaries.')
def run():
    if not __debug__:raise SystemExit('Enable assertions')
    for k,h in read(Path('CHECKSUMS.json')).items():assert checksum(k)==h,k
    assert checksum('seal.json')=='a0cf74bb234a0a76aa0390c3003a8510a8812fdec27f6d05884348f9f2628d35'
    result=read(Path('tmem-results.json'));boards=list(result['boards'])
    rebuilt=generate(boards,result['prior'])
    assert pack(rebuilt)==Path('tmem-results.json').read_bytes()
    for b,v in rebuilt['boards'].items():
        print(b,v['summary'],'witness',v['peak'],v['groups']['any4'],flush=True)
    if '--synthetic'in sys.argv:synthetic()
    if '--lean'in sys.argv:compile_lean(boards)
if __name__=='__main__':run()
