"""Run the four B300 matrix programs on an ordinary CPU."""
from pathlib import Path
import argparse, concurrent.futures as futures, os, sys, subprocess, shutil
import hashlib, json, tempfile, statistics, gzip, time
BASE=Path(__file__).resolve().parent
CHIP=(148,2032000,7680,3996000)
DENSE=4500000000000000
MODES=('stream','resident','cold')
SHAPES={37:128,52:512,54:592,55:2432}

def invoke(d,*cmd):
    p=subprocess.run(cmd,env=dict(os.environ,LEAN_PATH=str(d)),cwd=d,capture_output=True,text=True)
    if p.returncode or any(z in p.stdout for z in ['sorryAx','Lean.ofReduceBool','declaration uses','error:']):
        raise RuntimeError((cmd,p.stdout[-1100:],p.stderr[-1100:]))
    return p.stdout

def compile_all(d,solo=False):
    for f in list(BASE.glob('*.lean'))+[BASE/'lean-toolchain']:shutil.copyfile(f,d/f.name)
    print(invoke(d,'lean','--version').strip(),flush=True)
    base='Arbiter Blackwell Decode Control Fabric Scalar Route Reciprocal Payload ExitIf Count Sector BlockStore Block Ring RingClock'.split()
    extra='Pair PairMany Coop CoopClock CoopFront CoopGrid'.split()
    for name in base+['RingGrid','RingGridRun']+extra+['CoopTime']:
        log=invoke(d,'lean','-j2','-s65536','-o',name+'.olean','-c',name+'.c',name+'.lean')
        if log:print(log.strip(),flush=True)
        invoke(d,'leanc','-O3','-c',name+'.c','-o',name+'.o')
    for name in 'Conserve PairManyLaw CoopLaw CoopFrontLaw CoopGridLaw'.split():
        print(invoke(d,'lean','-j2','-s65536','-o',name+'.olean',name+'.lean').strip(),flush=True)
    for name,modules in [('single',base+['RingGrid','RingGridRun']),('coop',base+extra+['CoopTime'])]:
        invoke(d,'leanc','-O3',*[x+'.o'for x in modules],'-o',name)
    print('Checked both programs and five proof modules.',flush=True)

def job(task):
    d,tag,mode,salt,trace=task
    before=time.monotonic()
    m=SHAPES[tag]
    cost=BASE/f'{tag}.cost'
    if tag==54:
        import grid_cross,ring_cross
        x,y=(4,15)if salt else(0,0)
        layout=(80,16384,16384,8192,1048576,DENSE)
        code=BASE/f'{m}-{salt}.txt'
        f=d/f'{tag}-{mode}-{salt}.log'
        cmd=[d/'single',code,cost,mode,'test',*map(str,(*CHIP,x,y,0,*layout,m))]
        with f.open('wb')as out:subprocess.run(cmd,stdout=out,check=True,cwd=d)
        hdr,rows=ring_cross.fromfile(f)
        ops,fields=ring_cross.parse(code,cost)
        grid_cross.cross(hdr,rows,ops,fields,mode,'test',CHIP,layout,m,128,128,5,16)
        f.unlink()
        ticks,ns=hdr[:2];count=len(rows)*layout[0]
        assert len(rows)==hdr[2]
        record=list(hdr)
    else:
        code=BASE/f'{tag}-{m}-2048-{salt}.txt'
        options=(*CHIP,DENSE,m,4 if tag==52 else 2,128 if tag==37 else 256,0,salt,2048)
        cmd=[d/'coop',code,cost,mode,'test','trace'if trace else 'brief',*map(str,options)]
        if trace:
            import coop_stream
            f=d/f'{tag}-{m}-{mode}-{salt}-0-test.gz'
            with subprocess.Popen(cmd,cwd=d,stdout=subprocess.PIPE)as p:
                with gzip.open(f,'wb',compresslevel=1)as out:shutil.copyfileobj(p.stdout,out,1048576)
                if p.wait()!=0:raise RuntimeError(tag)
            check=coop_stream.validate(BASE,f)
            f.unlink()
            assert check['ledger']['coverage']==m*1024
            record=[check[k]for k in ('workers','ticks','ns','grants','logical','external','joins','pending','credit','count','tiles')]
            workers=check['summary']
        else:
            *lines,end=invoke(d,*cmd).splitlines()
            assert end.startswith('S ')and all(x.startswith('W ')for x in lines)
            record=list(map(int,end.split()[1:]))
            workers=[]
            for j,line in enumerate(lines):
                k,*fields=map(int,line.split()[1:])
                assert k==j
                workers.append(fields)
        n,ticks,ns,count,logical,external,joins,pending,credit,mma,tiles=record
        assert n==len(workers)>0 and max(x[0]for x in workers)==ticks
        assert count==sum(x[2]for x in workers) and logical==sum(x[3]for x in workers)
        assert mma==sum(x[11]for x in workers) and tiles==sum(x[12]for x in workers)
        assert 0<=external<=logical and external*CHIP[1]<=credit<=ticks*2*CHIP[3]*(CHIP[2]//8)
    assert ns==-(-ticks*1000000//CHIP[1])
    print(tag,mode,'layout',salt,'ticks',ticks,'ns',ns,'warp instructions',count,'CPU seconds',round(time.monotonic()-before,2),flush=True)
    return tag,mode,salt,ticks,ns,record

def main():
    ap=argparse.ArgumentParser(description=__doc__)
    ap.add_argument('--case',type=int,choices=SHAPES)
    ap.add_argument('--all',action='store_true',help='also run the other two memory rules and the other layout')
    ap.add_argument('--cross',action='store_true',help='independent verification of the full cooperative traces')
    ap.add_argument('--jobs',type=int,default=1)
    args=ap.parse_args()
    if not __debug__ or not 1<=args.jobs<=8:ap.error('assertions required and jobs must be between 1 and 8')
    for k,h in json.loads((BASE/'SHA256.json').read_bytes()).items():
        assert hashlib.sha256((BASE/k).read_bytes()).hexdigest()==h,k
    with tempfile.TemporaryDirectory(dir=BASE)as tmp:
        d=Path(tmp); compile_all(d)
        tasks=[(d,i,mode,salt,args.cross)for mode in (MODES if args.all else MODES[:1])for salt in range(2 if args.all else 1)
               for i in (55,52,54,37)if not args.case or args.case==i]
        with futures.ProcessPoolExecutor(max_workers=args.jobs)as pool:
            rows=list(pool.map(job,tasks))
    # The simulation is now over. Only this step uses the recorded results.
    expected=json.loads((BASE/'reference.json').read_bytes())
    observations={x['case']:statistics.median(x['samples'])for x in json.loads((BASE/'observations.json').read_bytes())}
    for i,mode,salt,ticks,ns,record in rows:
        assert expected[str(i)][mode]==record,(i,mode,salt,'mismatch')
        if mode=='stream'and salt==0:print(i,ns,'predicted ns',observations[i],'measured ns')
    print('Verified',len(rows),'schedules.')
if __name__=='__main__':main()
