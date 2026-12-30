"""Offline recheck of paired barrier readings, independent order tests and offset bounds."""
from pathlib import Path
from tempfile import TemporaryDirectory
from datetime import datetime
import verify,struct,sys,os,json,hashlib,subprocess,shutil,gzip
from gate_plan import pack,sha
from gate_score import tally
from gate_bias import analysis,theorem
ROOT=Path(__file__).resolve().parent
os.chdir(ROOT)
def offsets(s):
    return b''.join(struct.pack('<33I',f['radius'],*f['h'])for mode in ('open','close')for f in s[mode]['bySM'])
def expected(meta,d):
    lines=[]
    for g in [0,1]:
        for v in range(4):
            for t,k in enumerate(['tie','delay']):
                q=d['panels'][f'{g}/{v}/{k}']
                lines.append(' '.join(map(str,['panel',g*8+v*2+t,q['n'],q['flags']['before'],q['flags']['entirelyBefore'],q['stats']['hardRadius'][2]])))
    lines.append('radii '+' '.join(str(meta[k][v])for k in ('open','close')for v in ('unshifted','radius')))
    return '\n'.join(lines)+'\n'
def read(k):return json.loads((ROOT/k).read_bytes())
def check(mode):
    assert __debug__,'Run with assertions enabled.'
    for f,h in read('RESULTS.json').items():assert sha(f)==h,f
    cfg=verify.verify()
    boards=sorted(p.stem[-1]for p in ROOT.glob('observed-?.json'))
    assert boards in (['A'],['A','B'])
    if mode:verify.prove()
    with TemporaryDirectory()as td:
        work=Path(td)
        shutil.copyfile('step/lean-toolchain',work/'lean-toolchain')
        env=dict(os.environ,LEAN_PATH=str(work))
        def run(args,**kw):return subprocess.run(args,cwd=work,env=env,check=True,**kw)
        if mode:
            objects=[]
            for k in ['GateBound','GateBias','GateCorpus']:
                shutil.copyfile('step/'+k+'.lean',work/(k+'.lean'))
                run(['lean','-j2','-c',k+'.c','-o',k+'.olean',k+'.lean'])
                run(['leanc','-c','-O2','-o',k+'.o',k+'.c'])
                objects.append(k+'.o')
            run(['leanc','-o','gatetest',*objects])
        for board in boards:
            obs=read('observed-'+board+'.json')
            assert obs['board']==board and obs['plan']==sha('gate-plan.json') and obs['sm']==148 and obs['cc']=='10.3'
            assert obs['committed']==read('seal.json')['utc']
            assert datetime.fromisoformat(obs['committed'])<datetime.fromisoformat(obs['started'])
            assert [(e['group'],e['v'])for e in obs['entries']]==[(i,j)for i in range(2)for j in range(4)]
            assert all(e['capacity']==1 and e['attrs']==[1024,4096,0,32,103]for e in obs['entries'])
            stats=tally(cfg,obs['rows'])
            assert pack(stats)==Path('scores-'+board+'.json').read_bytes()
            print('Verified original scores from every block on board',board,flush=True)
            bias,raw=analysis(obs,cfg)
            assert pack(bias)==Path('radius-'+board+'.json').read_bytes()
            name='Bias'+board+'.lean'
            assert theorem(bias)==Path(name).read_bytes()
            for k in ('open','close'):
                print(k,'order requires at least',bias[k]['radius'],'ticks per endpoint with constant offsets,',bias[k]['unshifted'],'without.')
            if mode:
                shutil.copyfile(name,work/name)
                run(['lean','-j2',name])
                (work/'records').write_bytes(raw)
                (work/'offsets').write_bytes(offsets(bias))
                text=run(['./gatetest','records','offsets'],stdout=subprocess.PIPE,text=True).stdout
                assert text==expected(bias,stats)
                print(text.strip())
                print('All 454,656 blocks match the independent Lean order and endpoint test.')
if __name__=='__main__':check('--lean' in sys.argv)
