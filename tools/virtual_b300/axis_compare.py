"""Reconstruct the two block-label experiments from precommitted plans and raw relative-time records."""
from pathlib import Path
from collections import Counter
from datetime import datetime
import subprocess,sys,os,hashlib,json
def sha(b):return hashlib.sha256(b).hexdigest()
def enc(x):return (json.dumps(x,separators=(',',':'),sort_keys=True)+'\n').encode()
def read(f):return json.loads(f.read_bytes())
def plan(name):
    if name=='axis':
        import axis_verify as verify
        from axis_score import analysis
        m,p,g,old,probe=verify.verify()
        def score(q):return analysis(p,g,old,probe,q)
    else:
        import primer_verify as verify
        from primer_score import score as evaluate
        m,p,g=verify.verify()
        def score(q):return evaluate(p,g,q)
    return m,p,score
def labels(obs):
    return [bytes(r[0]for r in v)if v else None for v in obs['records']]
def check(name):
    m,p,score=plan(name)
    root=Path('measurements');acts={};reports={}
    for board in ('A','B'):
        f=root/(board+'.json')
        if not f.exists():continue
        q=read(f)
        assert q['committed']==m['utc']and datetime.fromisoformat(q['started'])>datetime.fromisoformat(m['utc'])
        assert q['plan']==sha(enc(p))and q['sm']==148 and q['cc']=='10.3' and q['board']==board
        assert len(q['records'])==len(p['order'])and len(q['output'])==64
        tests=0
        for (config,n,r),points in zip(p['order'],q['records'],strict=True):
            t,mem,cap=p['configs'][config]
            if q['capacity'][config]!=cap:
                assert points is None
                continue
            assert len(points)==n and min(a for u,v,a,b in points)==0
            assert all(0<=u<148 and 0<=v<148 and 0<=a<b for u,v,a,b in points)
            tests+=n*t
        assert tests==q['values']
        if name=='primer':assert q['prechecked']==m['totals']['precursorValues']
        r=score(q)
        assert enc(r)==(root/(board+'-score.json')).read_bytes()
        acts[board]=labels(q)
        import re
        theory=(Path('..')/'FirstPlacement.lean').read_text()
        for index,tag in enumerate(('startup','later')):
            [literal]=re.findall('def '+tag+r' : List Nat := (\[.*\])',theory)
            assert bytes(json.loads(literal))==acts[board][index]
        assert all(acts[board][j]==acts[board][1]for j in range(1,12))
        print(name,board,tests,'correct arithmetic values')
        if name=='axis':
            result={k:r['stats'][k]for k in ['primary','control','trial','axes3','axes2']}
            print('primary',result['primary'])
            print('all multi-grid and flat tests',result['trial']['xyzExact'],'of',result['trial']['launches'])
            print('first controls',[(x[1],x[2])for x in r['controls']])
            print('remaining rules',[(x['readings'],len(x['possible']))if x else None for x in r['tests']])
            reports[board]=dict(start=q['started'],values=tests,totals=result,tests=r['tests'],controls=r['controls'],pairs=r['paired'])
        else:
            print('all',r['totals']['all'],'crossed',r['totals']['crossed'],'repeat counts',r['cells'])
            reports[board]=dict(start=q['started'],values=tests,totals={k:r['totals'][k]for k in ('all','crossed','prefix','suffix')},cells=r['cells'],
                 early=[a[:3]for a in r['details'][:12]],late=[a[:3]for a in r['details'][-8:]],precursors=q['prechecked'])
    assert acts
    rep=dict(boards=reports)
    if len(acts)==2:
        pairs=[(a,b)for a,b in zip(acts['A'],acts['B'],strict=True)if a and b]
        rep['shared']=dict(launches=len(pairs),blocks=sum(len(a)for a,b in pairs),same=sum(a==b for a,b in pairs),
            wrong=sum(i!=j for a,b in pairs for i,j in zip(a,b,strict=True)))
        print('compared boards',rep['shared'])
    return rep
def run():
    home=Path(__file__).resolve().parent
    if len(sys.argv)>1 and sys.argv[1]in ('axis','primer'):
        name=sys.argv[1]
        os.chdir(home/name);sys.path.insert(0,str(home/name))
        report=check(name)
        if '--export'in sys.argv:(home/(name+'.json')).write_bytes(enc(report))
        else:assert (home/(name+'.json')).read_bytes()==enc(report)
        if name=='axis' and '--lean'in sys.argv:
            import axis_verify
            axis_verify.lean()
            cmd=['lean','-s65536','-j1','../FirstPlacement.lean']
            text=subprocess.check_output(cmd,env=dict(os.environ,LEAN_PATH=str(Path.cwd()))).decode()
            assert 'sorryAx'not in text and 'uses `sorry`'not in text
            print(text)
        return
    for k,v in read(home/'CHECKSUMS.json').items():assert sha((home/k).read_bytes())==v
    for name in ('axis','primer'):
        subprocess.run([sys.executable,'-BSu',__file__,name]+(['--lean']if '--lean'in sys.argv else []),check=True)
    print('Checked both registered plans and all observations.')
if __name__=='__main__':
    if not __debug__:raise ValueError('Enable assertions')
    run()
