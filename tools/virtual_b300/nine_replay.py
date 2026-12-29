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
def checks(d,lanes):
    for p in list(ROOT.glob('*.lean'))+[ROOT/'lean-toolchain']:shutil.copy(p,d/p.name)
    require('4.37.1'in check(d,'lean','--version'),'Lean version')
    native(d,'Arbiter Blackwell Decode Control Fabric FabRun'.split(),'fab')
    a=check(d,'./fab',str(ROOT/'launch.txt'))
    require(a.splitlines()==(ROOT/'fabric.csv').read_text().splitlines(),'timing program discrepancy')
    print(check(d,sys.executable,'-BS',str(ROOT/'fabric_cross.py'),str(ROOT)).strip(),flush=True)
    base='Scalar Route Reciprocal Payload'.split()
    proofs='HalfLiteral RegularLaw ExitIf Count Cohort Choice SigRouteLaw'.split()
    modules=base+proofs+('Sector Bounds RegularRun SigRouterRun SectorRun BoundsRun'.split()if lanes else[])
    for m in modules:
        r=check(d,'lean','-j2','-s65536','-o',m+'.olean',*(['-c',m+'.c']if lanes else []),m+'.lean')
        require('warning:'not in r,m)
        if lanes:check(d,'leanc','-O3','-c',m+'.c','-o',m+'.o')
        if m in ('SigRouteLaw','RegularLaw','Choice'):print(r.strip(),flush=True)
    if lanes:
        for m in ['RegularRun','SigRouterRun','SectorRun','BoundsRun']:
            deps=base+['Sector']+(['Bounds']if m in ('RegularRun','BoundsRun')else [])
            if m=='SigRouterRun':deps+=['ExitIf','Count','Cohort','Choice']
            check(d,'leanc','-O3',*[p+'.o'for p in deps+[m]],'-o',m)
        def audit(i):
            f=ROOT/str(i)
            for salt in '01':
                x=str(f/('space'+salt+'.txt'))
                def compare(m,name,*args):
                    result=check(d,'./'+m,x,*args)
                    require(result.splitlines()==(f/name).read_text().splitlines(),(i,m,salt))
                compare('SectorRun','sectors.txt','0')
                compare('BoundsRun','footprint.csv',str(f/('bounds'+salt+'.txt')))
                compare('SigRouterRun'if i>=80 else 'RegularRun','audit'+salt+'.txt',str(f/('roles'+salt+'.txt')))
            print('verified two layouts',i,flush=True)
        with ThreadPoolExecutor(max_workers=2) as pool:list(pool.map(audit,[32,44,74,56,57,58,59,80,81]))
    return list(csv.DictReader(a.splitlines()))
def main():
    require(__debug__ and sys.argv[1:] in ([],['--lanes']),'options')
    for key,h in json.loads((ROOT/'SHA256.json').read_text()).items():
        require(hashlib.sha256((ROOT/key).read_bytes()).hexdigest()==h,key)
    with TemporaryDirectory(dir=ROOT)as temp:table=checks(Path(temp),'--lanes'in sys.argv)
    observed=json.loads((ROOT/'activity.json').read_text())
    require(len(table)==18 and len(observed)==9,'records')
    for j,o in enumerate(observed):
        y=statistics.median(o['samples'])
        [r]=[v for v in table if int(v['index'])==j and v['mode']=='stream']
        require(int(r['request_bytes'])==32*o['traffic']['sectors'],'traffic')
        print(o['case'],o['op'],r['ns'],'ns vs',y,'ns observed')
    print('Verified.')
if __name__=='__main__':main()
