"""Validate a hardware experiment against the unchanged archive of predictions."""
from pathlib import Path
from statistics import median
from collections import defaultdict
from fractions import Fraction
from datetime import datetime
from tempfile import TemporaryDirectory
from hashlib import sha256
import argparse,sys,os,zipfile,json,subprocess,re,shutil,math
ROOT=Path(__file__).resolve().parent
assert __debug__,'Enable checks by running without -O'
os.chdir(ROOT)
def sha(b):return sha256(b).hexdigest()
def read(p):return json.loads(p.read_bytes())

def gates(board,obs,plan,seal):
    assert set(obs)==set('board rows cc clocks committed cuda driver examined passed peak protocol seconds sm started torch triples'.split())
    assert obs['board']==board and obs['protocol']==seal['includes']['decode-plan.json']
    assert obs['committed']==seal['utc'] and datetime.fromisoformat(obs['started'])>datetime.fromisoformat(obs['committed'])
    assert obs['sm']==148 and obs['cc']=='10.3'
    assert len(obs['rows'])==len(plan['jobs'])==90
    assert [r[0]for r in obs['clocks']]==list(range(0,90,9))
    triples={};pairs=set();count=0
    for p,r in zip(plan['jobs'],obs['rows'],strict=True):
        assert set(r)==set('activities checks dispatch inputs key outputs samples status symbols'.split())
        assert r['key']==p['key'] and r['status']=='accepted'
        assert r['dispatch']==p['launch'] and p['launch']['grid']==[2*p['b'],1,1]
        assert len(r['inputs'])==3 and len(r['outputs'])==len(r['symbols'])==2
        assert all(re.fullmatch('[a-f0-9]{64}',k)for k in r['inputs']+r['outputs']+r['symbols'])
        assert triples.setdefault((p['b'],p['boundary']),r['inputs'])==r['inputs']
        assert len(set(r['symbols']))==2
        pairs.add(tuple(r['symbols']))
        for x,n,rt,at in zip(r['checks'],(512,1),(.02,.002),(.005,.01),strict=True):
            assert x['n']==n*p['b']*128 and x['ok'] is True and x['atol']==at and x['rtol']==rt
            assert 0<=x['mean_abs']<=x['max_abs'] and math.isfinite(x['max_abs'])
            count+=x['n']
        a=r['activities']
        assert len(a)==72 and a[0][0]==0 and all(type(t)==type(d)==int and t>=0 and d>0 for t,d in a)
        assert all(t+d<=v+2 for (t,d),(v,_)in zip(a,a[1:]))
        assert r['samples']==[[dt for _,dt in a[9+i::3]]for i in (1,2)]
    assert len(pairs)==1 and len(triples)==obs['triples']==30 and count==obs['examined']==obs['passed']==269879040

def certify(board,pred,obs):
    classes={
      'history':lambda p,i:(p['b'],p['t']),
      'scalar':lambda p,i:(p['ticks'][i],),
      'time':lambda p,i:(p['ns'][i],),
      'batch':lambda p,i:(p['ticks'][i],p['t'],i)}
    result={};lines=['import RepeatFloor','namespace TiedPrediction.Card'+board,'set_option maxRecDepth 16000','set_option maxHeartbeats 2000000']
    for name,key in classes.items():
        groups=defaultdict(list)
        for p,z in zip(pred,obs['rows'],strict=True):
            assert p['key']==z['key']
            for i,a in enumerate(z['samples']):
                groups[key(p,i)].append((median(a),p['b'],p['t'],i,min(a),max(a)))
        lines.append('def '+name+'Buckets : List Bucket := [')
        blocks=[];rows=[]
        for k,g in sorted(groups.items()):
            lo,hi=min(g),max(g)
            a,b=lo[0],hi[0]
            frac=Fraction(b-a,a+b)
            # Give each label the most favorable possible value from
            # its whole observed interval. If even those intervals
            # separate, any shared answer has a remaining error floor.
            c,d=min(x[5]for x in g),max(x[4]for x in g)
            robust=Fraction(max(d-c,0),c+d)
            rows.append((frac,lo,hi,robust))
            blocks.append('  ⟨'+str(a)+','+str(b)+',['+','.join(str(v[0])for v in g)+']⟩')
        lines.append(',\n'.join(blocks)+']')
        ratio,left,right,_=max(rows)
        robust=max(x[-1]for x in rows)
        u,v=ratio.as_integer_ratio()
        lines.append(f'theorem {name}_floor : sharp {name}Buckets {u} {v} :=\n  certify _ _ _ (by decide) (by decide +kernel) (by decide +kernel)')
        lines.append('#print axioms '+name+'_floor')
        result[name]=dict(groups=len(groups),low=left,high=right,ratio=[u,v],rangeFloor=robust.as_integer_ratio(),
          over10=sum(10*x[0]>1 for x in rows))
    lines.append('end TiedPrediction.Card'+board)
    return result,('\n'.join(lines)+'\n').encode()

def verify(lean=False,build=False):
    archive=ROOT/'decode-predictions.zip'
    assert sha(archive.read_bytes())=='aa26a9d6dde3b51ab67042e51cca7028ebea039645fc70d14bfd13cade278c9b'
    if not build:
        for k,h in read(ROOT/'SHA256.json').items():assert sha((ROOT/k).read_bytes())==h,k
    with TemporaryDirectory()as tmp:
        work=Path(tmp)
        with zipfile.ZipFile(archive)as z:
            assert z.testzip()is None
            z.extractall(work)
        subprocess.run([sys.executable,'-BS',work/'verify.py'],cwd=work,check=True)
        f=work/'frozen/decode1'
        sys.path[:0]=[str(f),str(work/'frozen/repeat90')]
        from decode_plan import pack
        from decode_score import score,forecasts
        pred=forecasts(work/'frozen/repeat90')
        assert pack(pred)==(f/'predictions.json').read_bytes()
        plan=read(f/'decode-plan.json');seal=read(f/'seal.json')
        boards=sorted(p.stem[-1]for p in ROOT.glob('observed-?.json'))
        assert boards in (['A'],['A','B'])
        modules=['TiedPrediction','RepeatFloor']
        study={}
        def derived(f,b):
            if build:f.write_bytes(b)
            else:assert f.read_bytes()==b,f
        for board in boards:
            obs=read(ROOT/f'observed-{board}.json')
            gates(board,obs,plan,seal)
            full=score(pred,obs)
            assert not full['excluded'] and full['times']['all']['n']==180
            assert pack(full)==(ROOT/f'scores-{board}.json').read_bytes()
            floors,source=certify(board,pred,obs)
            modules.append('Decode'+board)
            derived(ROOT/('Decode'+board+'.lean'),source)
            if board=='B':
                first=read(ROOT/'observed-A.json')
                assert all(all(x[k]==y[k]for k in ('key','inputs','dispatch'))for x,y in zip(first['rows'],obs['rows'],strict=True))
            study[board]=dict(start=obs['started'],times=full['times'],changes={k:{i:v for i,v in x.items()if i!='rows'}for k,x in full['changes'].items()},
                floors=floors,rows=[dict(key=r['key'],samples=r['samples'])for r in obs['rows']])
            print('Board',board,full['times']['all'])
            for k,d in floors.items():print(k,d)
        derived(ROOT/'results.json',pack(dict(seal=sha((f/'seal.json').read_bytes()),boards=study)))
        if lean:
            env=dict(os.environ,LEAN_PATH=str(work))
            for m in modules:
                src=m+'.lean'
                shutil.copyfile(ROOT/src,work/src)
                subprocess.run(['lean','-j2','-s65536','-o',m+'.olean',src],check=True,cwd=work,env=env)
if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('--lean',action='store_true',help='verify the exact hardware-dependent error floors for each board')
    verify(p.parse_args().lean)
