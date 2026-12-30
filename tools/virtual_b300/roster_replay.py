"""Reverse two traces, then check a separate launch sweep. Python 3.10+."""
import base64,collections,hashlib,json,os,shutil,struct,subprocess,sys,tempfile,zlib
from pathlib import Path
from roster_facts import build,rotate
from roster_evidence import certificate
def sha(b):return hashlib.sha256(b).hexdigest()
def read(name):return Path(name).read_bytes()
def files(name):
    for key,h in json.loads(read(name)).items():
        if sha(read(key))!=h:raise ValueError('wrong bytes '+key)
def unpack(rec,k,n):
    buf=zlib.decompress(base64.b64decode(rec['values'],validate=True))
    assert len(buf)==24*n and sha(buf)==rec['sha']
    result=[]
    for i,(a,b,mode,rank,size,check)in enumerate(struct.iter_unpack('<6I',buf)):
        assert a==b and 0<=a<148 and mode==int(k>0)
        assert size==max(1,k) and rank==i%size
        assert 0x3e000000<=check<0x3f800000
        result.append(a)
    return result
def recover(a,b):
    assert sorted(a)==sorted(b)==list(range(148))
    # The first label of the second sweep must equal a[1].
    markers=b[:b.index(a[1])]
    q=[]
    for x in a:
        if x in markers:q.append([])
        q[-1].append(x)
    assert [row[0]for row in q]==markers and all(len(g)%2==0 for g in q)
    assert rotate(q,1)==b
    return q
def infer():
    v=json.loads(read('inputs.json'))
    a,b=[unpack(r,k,148)for k,r in enumerate(v['records'])]
    q=recover(a,b)
    assert a==v['ordinary'] and b==v['explicit']
    assert read('RosterFacts.lean')==build(a,b).encode()
    print('groups',len(q),'sizes',list(map(len,q)),'pivot',a[1],'at',b.index(a[1])+1)
    return q
def forecast(q,k,n):
    ordinary=[s for row in q for s in row]
    if k:return dict(explicit=rotate(q,k)[:n])
    one=set(rotate(q,1)[:n])
    two=set(rotate(q,2)[:n])
    return dict(flat=ordinary[:n],ones=[s for s in ordinary if s in one],pairs=[s for s in ordinary if s in two])
def sweep(q):
    b=read('partial-plan.json')
    assert sha(b)=='8b252def83b0a5c0cc94ea75b621df7ec762f4bf438537ea26a9b78f1569f1b2'
    p=json.loads(b)
    assert p['trials']==2 and p['launch_count']==418
    expected={}
    for i,(x,y,k,g,t,m)in enumerate(p['configs']):
        assert (y,g,t,m)==(1,int(k>0),128,184320)
        z=forecast(q,k,x)
        assert z==p['expected'][i]
        assert all(len(s)==len(set(s))==x for s in z.values())
        expected[k,x]=z
    assert set(expected)=={(k,n)for k in (0,1,2,4,8)
        for n in range(k or 1,len(rotate(q,k or 2))+1,k or 1)}
    assert len(expected)==418
    print('recreated the sealed vectors for all',len(expected),'launch configurations')
    return expected
def verify(q,expected,board):
    p=json.loads(read('partial-plan.json'))
    records=json.loads(read('validation/'+board+'.json'))
    display=json.loads(read('validation/'+board+'-labels.json'))
    assert len(display)==len(records)==836
    seen=set();rows=[];stats=collections.defaultdict(collections.Counter)
    for row,shown in zip(records,display,strict=True):
        i=row['i'];j=row['j']
        assert 0<=i<418 and j in (0,1)and (i,j)not in seen
        seen.add((i,j))
        n,_,k,*_=p['configs'][i]
        ids=unpack(row,k,n)
        assert [k,n,j,ids]==shown
        rows.append(dict(k=k,n=n,trial=j,observed=ids))
        for mode,guess in expected[k,n].items():
            part='explicit'+str(k) if k else 'known' if n in (1,8,74,148)else 'new'
            hits=sum(x==y for x,y in zip(ids,guess,strict=True))
            stats[part,mode].update(grids=1,exact=int(hits==n),blocks=n,hits=hits)
    assert len(seen)==836
    for k,v in sorted(stats.items()):print(board,*k,dict(v))
    assert read('validation/GridReadings.lean')==certificate(rows).encode()
    print(board,'all 61,612 labels reproduce the literal Lean certificate')
    return stats
def proof(with_data):
    names=['Placement','Roster','TwoProbe','RosterFacts']+(['GridReadings']if with_data else [])
    with tempfile.TemporaryDirectory()as td:
        env=dict(os.environ,LEAN_PATH=td)
        for k in names:
            name=k+'.lean'
            src=Path('validation')/name if k=='GridReadings'else Path(name)
            shutil.copyfile(src,Path(td)/name)
            r=subprocess.run(['lean','-s65536','-j2','-o',k+'.olean',name],env=env,cwd=td,check=True,text=True,stdout=subprocess.PIPE,stderr=subprocess.STDOUT)
            assert 'sorryAx'not in r.stdout and 'error:'not in r.stdout
            print(r.stdout.strip(),flush=True)
if __name__=='__main__':
    if not __debug__:raise RuntimeError('enable assertions')
    os.chdir(Path(__file__).resolve().parent)
    files('SHA256.json')
    q=infer()
    if '--predict'in sys.argv:
        i=sys.argv.index('--predict')
        k,n=map(int,sys.argv[i+1:i+3])
        if k not in (0,1,2,4,8)or n<1 or n%(k or 1) or n>len(rotate(q,k or 2)):raise ValueError('outside first pass')
        print('width',k,'blocks',n,json.dumps(forecast(q,k,n)))
    else:
        expected=sweep(q)
        with_data='--predict-only'not in sys.argv
        if with_data:
            files('validation/SHA256.json')
            for k in json.loads(read('validation/boards.json')):verify(q,expected,k)
            old=json.loads(read('validation/prior.json'))
            total=compact=pairs=0
            for i,j,n,obs in old:
                alt=forecast(q,0,min(148,n))
                assert len(obs)==min(n,148)
                total+=len(obs)
                compact+=sum(x==y for x,y in zip(alt['flat'],obs,strict=True))
                pairs+=sum(x==y for x,y in zip(alt['pairs'],obs,strict=True))
            print('earlier first-pass prefixes',len(old),'compact',compact,'pairs',pairs,'of',total)
            assert (len(old),compact,pairs,total)==(250,32910,33390,33390)
        if '--lean'in sys.argv:proof(with_data)
        print('verified')
