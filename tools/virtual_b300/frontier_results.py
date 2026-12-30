"""Check every retained interval and repeat the held-out attention comparison."""
from pathlib import Path
from datetime import datetime
from statistics import mean,median
from fractions import Fraction as F
import argparse,math,os,sys,subprocess,tempfile,shutil,zipfile
from frontier_plan import load,dump,sha,ARMS
from frontier_score import study,show,check_predictions
from frontier_bounds import dataset,report
LOCK='0525aca1b4b53266f896f574ae436fa8fe2dadf212eb12da05ff14c9d136d800'
ARCHIVE='8921d9d21cc99aed5ff24c7a1fac86c28e7edddd4aa4cbb6e13a0f1270599665'
def read(f,h):
    b=Path(f).read_bytes()
    assert sha(b)==h,f
    return b
def together(obs,p,pred,score):
    # Derive all 2,160 median forecast errors directly from the retained activities.
    rec=[];pairs={}
    for j,o in zip(p['jobs'],obs['rows'],strict=True):
        assert j['key']==o['key']and o['status']=='accepted'
        a=o['activities']
        assert len(a)==72 and len(o['symbols'])==2
        assert all(0<=x<10**10 and 0<y<10**9 for x,y in a)
        first,again=[[a[3*i+s][1] for i in range(3,24)]for s in (1,2)]
        assert o['samples']==[first,again]
        assert o['n']==128*j['tokens']*j['heads']and o['fail']==0 and o['repeat']
        assert len(o['output'])==64 and o['dispatch']==j['launch']
        assert pairs.setdefault((j['heads'],j['boundary']),o['prefix'])==o['prefix']
        rec.append(dict(id=j['id'],key=j['key'],first=first,repeat=again))
    assert len(rec)==108 and len(pairs)==36
    assert sum(x['n']for x in obs['rows'])==obs['verified']==682131456
    for condition in ['first','repeat']:
        q=score['conditions'][condition]
        for mode in ARMS:
            e=[F(pred[r['key']]['ns'][mode],median(r[condition]))-1 for r in rec]
            a=q[mode]['absolute']
            assert a['n']==108 and a['early']==sum(v<0 for v in e)
            assert a['within10']==sum(abs(v)*10<=1 for v in e)
            assert a['mape']==float(sum(map(abs,e))/len(e))
            assert a['worst']==float(max(map(abs,e)))
    return sorted(rec,key=lambda r:r['id'])
def derive(boards):
    seal=load('seal.json')
    assert sha(read('seal.json',LOCK))==LOCK
    for name,h in seal['includes'].items():read(name,h)
    p=load('frontier-plan.json');pred=load('predictions.json')
    assert check_predictions(p,pred,seal['model'])==seal['issues']
    out={}
    for board in boards:
        base=Path(board)
        obs=load(base/'observed.json')
        assert obs['board']==board and obs['sm']==148 and obs['cc']=='10.3'
        assert obs['committed']==seal['utc']and obs['protocol']==seal['plan']
        assert datetime.fromisoformat(obs['started'])>datetime.fromisoformat(seal['utc'])
        assert [x[0] for x in obs['clocks']]==list(range(0,108,9))
        score=study(p,pred,obs)
        assert score==load(base/'scores.json')
        rows=together(obs,p,pred,score)
        src,proof=dataset(p,pred,obs)
        assert src==Path('Frontier'+board+'.lean').read_bytes()
        assert proof==load(base/'robust.json')
        print('Board',board,'checked elements',obs['verified'])
        show(score);report(proof)
        out[board]=dict(start=obs['started'],verified=obs['verified'],rows=rows,proof=proof,
                        source=sha((base/'observed.json').read_bytes()),score=score)
    if boards=='AB':
        a,b=[load(Path(q)/'observed.json')for q in boards]
        assert all(x['prefix']==y['prefix']and x['dispatch']==y['dispatch'] for x,y in zip(a['rows'],b['rows'],strict=True))
        print('Bitwise equal output digests between boards',sum(x['output']==y['output']for x,y in zip(a['rows'],b['rows'])))
    return dict(forecast=seal['includes']['predictions.json'],seal=LOCK,archive=ARCHIVE,boards=out)
def lean(boards):
    with tempfile.TemporaryDirectory()as tmp:
        shutil.copy('lean-toolchain',tmp)
        for base in ['ClockGap']+['Frontier'+b for b in boards]:
            name=base+'.lean'
            shutil.copy(name,tmp)
            r=subprocess.run(['lean','-j2','-s65536','-o',base+'.olean',name],cwd=tmp,env=dict(os.environ,LEAN_PATH=tmp),
              stdout=subprocess.PIPE,stderr=subprocess.STDOUT)
            print(r.stdout.decode(),end='')
            r.check_returncode()
            assert b'depends on axioms:'in r.stdout and not any(b in r.stdout for b in (b'sorryAx',b'native_decide',b'uses `sorry`'))
def main(args):
    for k,h in load('CHECKSUMS.json').items():read(k,h)
    q=load('frontier-results.json')
    boards=''.join(q['boards'])
    assert boards in ('A','B','AB')
    assert derive(boards)==q
    if args.forecast:
        read(args.forecast,ARCHIVE)
        with zipfile.ZipFile(args.forecast)as z:
            for k in list(load('seal.json')['includes'])+['seal.json']:
                assert z.read(k)==Path(k).read_bytes()
            print('Original forecast archive matched')
    if args.lean:lean(boards)
    print('All results verified')
if __name__=='__main__':
    if not __debug__:raise SystemExit('Enable Python assertions')
    ap=argparse.ArgumentParser()
    ap.add_argument('--forecast')
    ap.add_argument('--lean',action='store_true')
    main(ap.parse_args())
