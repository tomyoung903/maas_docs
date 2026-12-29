"""Lean reference, independent Python replay and separate score. CPU only."""
import csv,hashlib,json,os,sys,subprocess,statistics,shutil
from pathlib import Path
from tempfile import TemporaryDirectory
from concurrent.futures import ThreadPoolExecutor
ROOT=Path(__file__).resolve().parent
def require(ok,reason):
    if not ok:raise ValueError(reason)
def check(dest,*args):
    p=subprocess.run(args,env=dict(os.environ,LEAN_PATH=str(dest)),cwd=dest,text=True,
         stdout=subprocess.PIPE,stderr=subprocess.PIPE,timeout=1200)
    if p.returncode or any(x in p.stdout for x in ('sorryAx','declaration uses','Lean.ofReduceBool')):
        print(p.stdout[-1500:],p.stderr[-1200:])
        raise RuntimeError(str(args))
    return p.stdout
def native(dest,modules,runner):
    for m in modules:
        out=check(dest,'lean','-j2','-s65536','-o',m+'.olean','-c',m+'.c',m+'.lean')
        check(dest,'leanc','-O3','-c',m+'.c','-o',m+'.o')
        print('checked',m,flush=True)
    check(dest,'leanc','-O3',*[m+'.o'for m in modules],'-o',runner)
import io
sys.path.insert(0,str(ROOT))
from soft_cross import check as replay

def launch(d):
    for p in list(ROOT.glob('*.lean'))+[ROOT/'lean-toolchain']:shutil.copy(p,d/p.name)
    require('4.37.1'in check(d,'lean','--version'),'Lean version')
    native(d,'Arbiter Blackwell Decode Control Fabric SoftStep SoftTime'.split(),'softtime')
    print(check(d,'lean','-j2','SoftLaw.lean'))
    if '--lanes'in sys.argv:
        mods='Scalar Route Reciprocal Payload ExitIf Count Cohort Choice Sector SoftRun'.split()
        native(d,mods,'softcv')
        check(d,'lean','-j2','-o','CountMain.olean','-c','CountMain.c','CountMain.lean')
        check(d,'leanc','-O3','-c','CountMain.c','-o','CountMain.o')
        check(d,'leanc','-O3',*[m+'.o'for m in mods[:6]],'CountMain.o','-o','flight')
        def project(args):
            name,salt=args
            f=ROOT/name
            for h in ('0','1'):
                path=f/f'control-{salt}-{h}.txt'
                require(check(d,'./flight',str(path),'launch','--lanes')==path.with_suffix('.out').read_text()==(f/'control-0-0.out').read_text(),'route')
            out=check(d,'./softcv',str(f/f'space{salt}.txt'),str(f/f'roles{salt}.txt'))
            require(out==(f/f'visit{salt}.txt').read_text()==(f/'visit0.txt').read_text(),'addresses')
            print('checked branches and addresses',name,salt,out.splitlines()[-1],flush=True)
        with ThreadPoolExecutor(max_workers=2) as pool:list(pool.map(project,[(i,n)for i in ('21','45')for n in (0,1)]))
    results={}
    for i in ('21','45'):
        f=ROOT/i
        require((f/'cluster0.txt').read_bytes()==(f/'cluster1.txt').read_bytes(),'layout disagreement')
        launch=f/'cluster0.txt'
        for mode in ('stream','local'):
            for lag in ((0,1,8,64,512,4096)if '--sweep'in sys.argv else(0,)):
                text=check(d,'./softtime',str(launch),mode,'trace',str(lag))
                rec,summary=replay(launch,mode=='stream',lag,io.StringIO(text))
                results[i,mode,lag]=dict(result=rec,stats=summary,trace=hashlib.sha256(text.encode()).hexdigest(),lag=lag,mode=mode)
                print(i,mode,lag,'ticks',rec[0],'ns',rec[1],'misses',rec[10],flush=True)
    return results

def main():
    require(__debug__ and set(sys.argv[1:])<={'--lanes','--sweep'},'arguments')
    for k,h in json.loads((ROOT/'SHA256.json').read_bytes()).items():
        require(hashlib.sha256((ROOT/k).read_bytes()).hexdigest()==h,k)
    with TemporaryDirectory(dir=ROOT)as tmp:r=launch(Path(tmp))
    for (i,mode,lag),record in r.items():
        require(record in json.loads((ROOT/i/'trial.json').read_bytes()),'trace mismatch')
    for o in json.loads((ROOT/'observations.json').read_bytes()):
        print(o['case'],r[str(o['case']),'stream',0]['result'][1],'ns vs',statistics.median(o['samples']),'ns')
    print('Verified',len(r),'schedules.')
if __name__=='__main__':main()
