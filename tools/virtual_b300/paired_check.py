"""Independently regenerate the paired forecasts or reexecute the simulator."""
from pathlib import Path
from hashlib import sha256
from tempfile import TemporaryDirectory
import shutil,subprocess,os,gzip,sys,json,argparse
BASE=Path(__file__).resolve().parent
os.chdir(BASE)
assert __debug__,'Use Python without optimization flags.'
def sha(data):return sha256(data).hexdigest()
def run(args,**kwargs):subprocess.run(list(map(str,args)),check=True,**kwargs)
def build(dest,modules,binary=None):
    work=dest/'build'
    work.mkdir(exist_ok=True)
    env=dict(os.environ,LEAN_PATH=str(work))
    args=[]
    for m in modules.split():
        f=work/(m+'.lean')
        src=next(r/'step'/f.name for r in (program,model)if (r/'step'/f.name).is_file())
        shutil.copyfile(src,f)
        opts=['lean','-j2','-o',m+'.olean']
        if binary:opts+=['-c',m+'.c']
        run(opts+[f.name],cwd=work,env=env)
        if binary:
            run(['leanc','-c','-O3','-o',m+'.o',m+'.c'],cwd=work,env=env)
            args.append(m+'.o')
    if binary:run(['leanc','-o',dest/binary,*args],cwd=work,env=env)

program=BASE/'frozen/mla1'
model=BASE/'frozen/repeat90'
test=BASE/'frozen/decode1'
sys.path[:0]=[str(model),str(test)]
def check():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('--lean',action='store_true',help='rebuild the Lean simulator and test both endpoint transcripts')
    p.add_argument('--all',action='store_true',help='rebuild and rerun every endpoint and history')
    p.add_argument('--case',nargs=2,type=int,metavar=('BATCH','TOKENS'),help='choose one pair of histories to rerun')
    args=p.parse_args()
    def read(f):return json.loads(f.read_bytes())
    h=read(BASE/'SHA256.json')
    for k,v in h.items():
        assert sha((BASE/k).read_bytes())==v,k
    meta=read(model/'manifest.json')
    s=read(test/'seal.json')
    assert s['model']==sha((model/'manifest.json').read_bytes())=='310c4feac80927d3674902f49dd0ec6622275b09831c20697b3e69839cefb734'
    assert sha((BASE/'frozen/retrospective/headers.json').read_bytes())==meta['headers']
    for path,table in ((program,meta['assets']),(model,meta['code']),(model/'rows',s['traces']),(test,s['includes'])):
        for k,v in table.items():assert sha((path/k).read_bytes())==v,k
    assert set(s['source'])-set(s['includes'])=={'guard.py'}
    for k,v in s['source'].items():
        if k!='guard.py':assert s['includes'][k]==v
    from decode_plan import design,pack
    from decode_score import forecasts
    import decode_grid,decode_sweep
    plan=design()
    assert (test/'decode-plan.json').read_bytes()==(model/'decode-plan.json').read_bytes()==pack(plan)
    assert len(meta['sites'])==30 and len(meta['inputs'])==s['n']==90 and s['arms']==2 and len(s['traces'])==180
    assert all(decode_grid.code(meta['sites'],16,48,salt)==(program/f'0-{salt}.txt').read_text()for salt in (0,1))
    pred=forecasts(model)
    assert (test/'predictions.json').read_bytes()==pack(pred)
    count=0
    for r in plan['jobs']:
        for endpoint in (0,1):
            k,b,t=r['key'],r['b'],r['t']
            trace=read(model/'rows'/f'{k}-{endpoint}-cache.json')
            src=decode_grid.code(meta['sites'],b,t,endpoint)
            assert trace['source']==sha(src.encode())
            count+=sum(y['head'][2] for y in trace['pair'])
    print('Verified',len(h),'files,',len(pred),'inputs, 180 endpoints, 360 virtual launches,',count,'warp grants.')
    print('First/repeat forecasts differ for',sum(a['ns'][0]!=a['ns'][1]for a in pred),'inputs.')
    print('Predictions SHA-256',sha(pack(pred)),flush=True)
    if not (args.lean or args.case or args.all):return
    choose=args.case or [4,127]
    tasks=[(r['key'],r['b'],r['t'])for r in plan['jobs']if args.all or choose==[r['b'],r['t']]]
    if not tasks:raise SystemExit('Requested shape not in published grid')
    with TemporaryDirectory()as tmp:
        work=Path(tmp).resolve()
        shutil.copyfile(BASE/'lean-toolchain',work/'lean-toolchain')
        shutil.copyfile(model/'manifest.json',work/'manifest.json')
        (work/'rows').mkdir()
        build(work,'MlaGeometry')
        build(work,'Blackwell Decode Arbiter Control Fabric Scalar Route Reciprocal Payload Sector ExitIf Count BlockStore Block Ring RingClock Pair Mla MlaCache MlaRepeat','mla-repeat')
        for j,task in enumerate(tasks):
            for i in (0,1):
                decode_sweep.run((work,task,i,'cache'))
                f=task[0]+f'-{i}-cache.json'
                assert (work/'rows'/f).read_bytes()==(model/'rows'/f).read_bytes(),f
            print(j+1,'of',len(tasks),'verified both paired replays',task[1:],flush=True)
if __name__=='__main__':check()
