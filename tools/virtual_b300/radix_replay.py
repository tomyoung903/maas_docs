"""Self-contained CPU replay. Only the scorer reads measured values."""
from pathlib import Path
import os,hashlib,csv,time,subprocess,sys,statistics as st,json,argparse,tempfile,shutil
from concurrent.futures import ThreadPoolExecutor
import radix_steps as r
from fabric_cross import simulate,launches
from emit_wave import emit
BASE=Path(__file__).resolve().parent
def hash_files():
    for f,h in r.read('SHA256.json').items():
        if r.sha((BASE/f).read_bytes())!=h:raise ValueError('archive mismatch '+f)

def combine():
    rows=r.read('radix-model.json')
    obs=r.read('radix-samples.json')
    assert len(rows)==len(obs)==360
    for z,y in zip(rows,obs):
        assert (z['t'],z['w'],z['bit'])==(y['t'],y['w'],y['bit'])
        series=y['series']
        assert len(series)==23 and min(series)>0
        z.update(lo=min(series),measured=st.median(series),hi=max(series),series=series)
    assert emit(rows)==(BASE/'step/WaveEvidence.lean').read_text()
    return rows

def evaluate():
    rows=combine()
    for w in r.WIDTHS:
        raw=list(csv.DictReader((BASE/f'tests/{w}.csv').read_text().splitlines()))
        data=[v for v in rows if v['w']==w]
        for z,x in zip(data,r.read(f'tests/{w}.json'),strict=True):
            assert (x['batch'],x['width'],x['bit'])==(z['t'],w,z['bit'])
            assert x['issues']==z['perCTA'] and x['bars']==z['barriers']
            for key,mode in [('','stream'),('Local','local')]:
                l=raw[x['id']*2+int(mode=='stream')]
                assert l['mode']==mode and int(l['ticks'])==z['ticks'+key]and int(l['ns'])==z['ns'+key]
                assert int(l['issues'])==z['perCTA']*z['t']
    jumps=[(x['ns']*103<y['ns']*100,x['measured']*103<y['measured']*100)for x,y in zip(rows,rows[1:])if y['bit']!=3]
    assert len(jumps)==348 and all(x==y for x,y in jumps)
    print('Compared',sum(len(v['series'])for v in rows),'activities. Correct rises above 3%',sum(x for x,_ in jumps),'of',len(jumps),'adjacent pairs. No false positives or misses.')
    print('Stream MAPE %.3f%%. Underpredicted %s of %s.'%(st.mean(100*abs(v['ns']/v['measured']-1)for v in rows),sum(v['ns']<v['measured']for v in rows),len(rows)))
    y=r.read('radix-normal.json')['samples']
    clocks=list(csv.DictReader((BASE/'primary.csv').read_text().splitlines()))
    assert clocks[1]['mode']=='stream' and max(x['release']for x in r.read('radix-tail.json'))==int(clocks[1]['ticks'])
    print('32 x 4096 synthetic normal input',clocks[1]['ns'],'ns. Historical GPU median',round(st.median(y)),'ns from',len(y),'samples. Different random words.')
def bootstrap(d,all_modes):
    shutil.copytree(BASE/'step',d/'step')
    s=d/'step'
    env=dict(os.environ,LEAN_PATH=str(s))
    def sh(*args):subprocess.run(args,check=True,cwd=s,env=env)
    def build(modules,bin):
        for k in modules.split():
            sh('lean','-j3','-o',k+'.olean','-c',k+'.c',k+'.lean')
            sh('leanc','-O3','-c',k+'.c','-o',k+'.o')
        sh('leanc','-O3',*[k+'.o'for k in modules.split()],'-o',str(d/bin))
    if all_modes:
        build('Scalar Route Reciprocal Payload ExitIf Count Sector BlockStore Block BlockCert BlockRun','block')
        build('Blackwell Arbiter Decode Control Fabric FabRun','phase')
    for module in ['WaveLaw','WaveEvidence']:sh('lean','-j3','-o',module+'.olean',module+'.lean')
    print('Scaling and additive hypotheses rejected at 3% in 180 of 180 matched pairs.',flush=True)
def run_program(d,t,w,pfx,order,log,rcp=2):
    alt=int(pfx=='alt')
    inp=d/(pfx+'.rows')
    code=d/(pfx+'.txt')
    code.write_text(r.program(t,w,alt,rcp))
    inp.write_text(r.inputs(t,w,alt))
    if rcp==2:
        r.verify(inp,inp.name)
        r.verify(code,code.name)
    out=d/log
    with out.open('wb')as f:subprocess.run([d/'block',code,inp,order,'full'],check=True,stdout=f)
    r.verify(out,order+'.log'if t==32 else log)
    if t==32:assert len(r.select(out,inp)[1])==40
    print('Validated block execution',pfx,order,flush=True)
def clock(d,which,reference,cross):
    path=d/(which+'.txt')
    actual=subprocess.check_output([d/'phase',path])
    assert actual==(BASE/reference).read_bytes()
    if cross:
        expected=list(csv.reader(actual.decode().splitlines()))[1:]
        got=[[str(x)for x in simulate(job,mode)]for job in launches(path)for mode in ('local','stream')]
        assert expected==got
    print('Replayed',which,'on both memory paths',flush=True)
def primary(d,cross,all_):
    run_program(d,32,4096,'normal','fwd','fwd.log')
    r.normal(d,'primary')
    clock(d,'primary','primary.csv',cross)
    if not all_:return
    run_program(d,32,4096,'alt','rev','rev.log')
    run_program(d,32,4096,'alt','fwd','alt-fwd.log')
    run_program(d,32,4096,'normal','rev','normal-rev.log')
    for v in (0,1,3,4):run_program(d,32,4096,'rcp'+str(v),'fwd','rcp.log',v)
    for variant in ('reverse','stackLocal'):
        r.normal(d,variant)
        clock(d,variant,variant+'.csv',cross)
def bits(d,w,cross):
    for t in r.BATCHES:
        p=f'{t}-{w}'
        run_program(d,t,w,p,'fwd',p+'.log')
    r.expanded(d,w)
    clock(d,str(w),'tests/'+str(w)+'.csv',cross)
def main():
    if not __debug__:raise RuntimeError('Run without -O to retain checks.')
    a=argparse.ArgumentParser()
    a.add_argument('--proof',action='store_true')
    a.add_argument('--normal',action='store_true')
    a.add_argument('--all',action='store_true')
    a.add_argument('--cross',action='store_true')
    a.add_argument('--width',type=int,choices=r.WIDTHS)
    a.add_argument('--jobs',type=int,default=3,choices=range(1,8))
    args=a.parse_args()
    hash_files()
    all_modes=args.normal or args.all or args.width
    if all_modes or args.proof:
        with tempfile.TemporaryDirectory()as wd:
            d=Path(wd)
            bootstrap(d,all_modes)
            tasks=[]
            if args.normal or args.all:tasks.append(lambda:primary(d,args.cross,args.all))
            for w in r.WIDTHS if args.all else [args.width]if args.width else []:
                tasks.append(lambda i=w:bits(d,i,args.cross))
            with ThreadPoolExecutor(max_workers=args.jobs)as pool:
                for _ in pool.map(lambda job:job(),tasks):pass
    evaluate()
if __name__=='__main__':main()
