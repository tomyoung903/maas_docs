"""Offline verifier. Requires Python 3.10+, optional Lean 4.37.1 native toolchain."""
import os,subprocess,sys,shutil,tempfile,json,hashlib,math
from pathlib import Path
from pressure_score import *
def require(p,h):assert sha(p)==h,p
def text(lines):return ''.join(' '.join(map(str,line))+'\n' for line in lines)
def main():
    if not __debug__:raise SystemExit('Enable assertions.')
    d=Path(__file__).resolve().parent
    os.chdir(d)
    assert set(sys.argv[1:])<=set(['--lean','--cross'])
    for name,h in json.loads((d/'SHA256.json').read_bytes()).items():require(d/name,h)
    meta=json.loads((d/'seal.json').read_bytes())
    for group in ('source','code','model','content'):
        for k,h in meta[group].items():
            if k=='guard.py':continue
            require(d/('plan.json' if k=='wider-plan.json'else k),h)
    plan=json.loads((d/'plan.json').read_bytes())
    assert text([[i,*j['args']]for i,j in enumerate(plan['jobs'])])==(d/'programs.txt').read_text()
    assert text(json.loads((d/'placement.json').read_bytes()))==(d/'traces.txt').read_text()
    pred=get(d)
    assert pack(pred)==(d/'predictions.json').read_bytes()
    assert pre(pred)==meta['reference']
    assert plan['history']['maxK']==8192 and min(x['k']for x in pred)>8192
    assert sum(x['m']*x['n']for x in pred)==5272043520
    print('Checked launch plan, controls, hashes and summaries.',pre(pred),flush=True)
    with tempfile.TemporaryDirectory()as td:
        t=Path(td)
        if '--lean'in sys.argv:
            order='Blackwell Decode Arbiter Control Fabric Placement Roster CapacityTiles CapacityRun SweepTiles SweepTileRun'.split()
            for k in order:shutil.copyfile(d/(k+'.lean'),t/(k+'.lean'))
            shutil.copyfile(d/'lean-toolchain',t/'lean-toolchain')
            def run(*cmd,**kw):subprocess.run(cmd,cwd=t,env={**os.environ,'LEAN_PATH':str(t)},check=True,**kw)
            for k in order:
                run('lean','-j2','-s65536','-o',k+'.olean','-c',k+'.c',k+'.lean')
                run('leanc','-O3','-c',k+'.c','-o',k+'.o')
            for name,units,extra in [('wide',order[:9],[d/'traces.txt']),('control',order[:5]+order[-2:],[])]:
                run('leanc','-O3',*[k+'.o' for k in units],'-o',name)
                with (t/(name+'.csv')).open('wb')as f:run('./'+name,d/'programs.txt',*extra,stdout=f)
                require(t/(name+'.csv'),meta['content'][name+'.csv'])
                print('Lean matches',name,'for 189 programs.',flush=True)
        if '--cross'in sys.argv:
            from pressure_cross import cross
            cross(d,t/'cross.csv')
            print('All 567 projections match independently.')
if __name__=='__main__':main()
