"""Read the two experimental records and reproduce the predictions with a processor only."""
from pathlib import Path
from datetime import datetime
import os,sys,shutil,subprocess,tempfile,hashlib,json
from collections import Counter,defaultdict
from history_emit import proofs
from axis_plan import project_law
from residence import recover,pack,digest
from residence_score import score
def read(k):return json.loads(Path(k).read_bytes())
def verify(out):
    m=read('seal.json')
    primer=read('primer-seal.json')
    assert digest(Path('primer-seal.json').read_bytes())=='1a0853f2e3e69879017e15d3ac872d73d29ac89e66d671dc8a6be616579ee0c6'
    for k in ['axis_plan.py','ordering.py','primer_plan.py','primer_score.py','PRIMER.md','placement.json']:
        assert digest(Path(k).read_bytes())==primer['content'][k]
    p=read('residence-plan.json')
    v=read('placement.json')
    g=recover(v)
    assert digest(Path('seal.json').read_bytes())=='2f19b3549780bdc28ad520a4a2056e8406174c1330b80d27c918ff025e8c4e10'
    for k,h in m['content'].items():
        assert digest(Path(k).read_bytes())==h
    assert p['order'][0]==[0,155,0]and p['order'][69]==[0,155,1]
    pred=[];groups=defaultdict(set);exceptions=[];hits=0
    for j,(i,n,r) in enumerate(p['order']):
        y=project_law(g,n,6,8,7)
        x=project_law(g,n,6,8 if j else 5,7)
        assert len(x)==n
        assert Counter(x)==Counter(y)
        groups[i,n].add(x)
        pred.append([(c,c)for c in x])
        hits+=sum(a==b for a,b in zip(x,y))
        if x!=y:exceptions.append(j)
    assert len(groups)==694 and [k for k,t in groups.items()if len(t)>1]==[(0,155)]
    assert exceptions==[0]and hits==393235-66
    rows=[];check=[]
    for lab,stamp in [('A','110e445a07a5e6ce36635b78abdfdb37cbefc8cd5a8e986fc8ac07a78e245d93'),
             ('B','0e603d3e077ef7b3fce1c36e026edab8ab2f05c89bd74da89e73fb9c9ffe3df8')]:
        fn=lab+'.json'
        assert digest(Path(fn).read_bytes())==stamp
        a=read(fn)
        assert a['committed']==m['utc']and datetime.fromisoformat(a['committed'])<datetime.fromisoformat(a['started'])
        assert (datetime.fromisoformat(a['started'])<datetime.fromisoformat(primer['utc']))==(lab=='A')
        assert a['board']==lab and a['sm']==148 and a['cc']=='10.3'and a['plan']==digest(pack(p))
        assert a['capacity']==[v[2]for v in p['configs']]
        assert a['values']==sum(p['configs'][i][0]*n for i,n,_ in p['order'])==75708672
        assert len(a['records'])==len(p['order'])==1558
        orig=score(p,v,a)
        assert pack(orig)==Path(lab+'-scores.json').read_bytes()
        assert orig['counts']==dict(grids=1558,labels=393235,changedSM=0,noCommonInterval=0,witness=1558)
        assert orig['repeats']==dict(changed=[[0,155,7,2]],panels=694)
        assert orig['first']['pair']==(64,45) and orig['first']['suggested']==None
        assert orig['sets']['all']['wave/wave']['exact']==1280
        for j,(xs,zs)in enumerate(zip(a['records'],pred,strict=True)):
            assert len(zs)==len(xs)
            for (s,e,t0,t1),z in zip(xs,zs,strict=True):
                assert 0<=s<148 and (s,e)==z and 0<=t0<t1<2**31
        check.append(a['output']);rows.append(a['records'])
        print(lab,'starts and ends match regenerated placements on all',len(pred),'grids.',flush=True)
    assert check[0]==check[1]
    proofs(out,*rows,pred)
def main():
    assert set(sys.argv[1:])<={'--lean'}
    os.chdir(Path(__file__).resolve().parent)
    for k,h in read('SHA256.json').items():assert digest(Path(k).read_bytes())==h
    with tempfile.TemporaryDirectory()as t:
        d=Path(t)
        verify(d)
        for name in ['HistoryLabels.lean','HistoryCosts.lean']:
            assert (d/name).read_bytes()==Path(name).read_bytes()
        print('694 distinct (grid, launch configuration) pairs. Exactly one pair had more than one label vector.',flush=True)
        if '--lean'in sys.argv:
            for k in ['PlacementHistory.lean','lean-toolchain']:shutil.copy(k,d)
            for name in ('PlacementHistory','HistoryCosts','HistoryLabels'):
                subprocess.run(['lean','-j1','-s65536','-o',name+'.olean',name+'.lean'],env={**os.environ,'LEAN_PATH':t},cwd=t,check=True)
if __name__=='__main__':
    if not __debug__:raise SystemExit('Please enable assertions.')
    main()
