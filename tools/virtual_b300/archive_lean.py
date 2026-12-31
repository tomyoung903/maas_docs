"""Check every duration and both clocks in Lean using ordinary kernel reduction."""
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
import os,sys,subprocess,shutil,tempfile
def check(src,n):
    assert 1<=n<=8
    with tempfile.TemporaryDirectory()as w:
        w=Path(w);env=dict(os.environ,LEAN_PATH=str(w))
        if (src/'lean-toolchain').is_file():shutil.copyfile(src/'lean-toolchain',w/'lean-toolchain')
        def run(name):
            f=name+'.lean'
            shutil.copyfile(src/f,w/f)
            cmd=['lean','-j1','-s131072','-o',name+'.olean',f]
            r=subprocess.run(cmd,cwd=w,env=env,stdout=subprocess.PIPE,stderr=subprocess.STDOUT,text=True)
            if r.returncode:print(name,r.stdout[:1200],flush=True)
            r.check_returncode()
            expected=(10 if name=='PrivateReplay'else 3 if name=='ArchiveTiming'else 2 if name in ('ProgramGap','GapNumbers')else 9 if name=='ArchiveCombined'else 1)
            assert r.stdout.count('depends on axioms:')+r.stdout.count('does not depend on any axioms')==expected
            assert not any(v in r.stdout for v in ('sorry','nativeDecide','admit','warning:'))
            return r.stdout
        print(run('ArchiveTiming'))
        names=sorted(p.stem for p in src.glob('ArchiveA*.lean'))
        assert len(names)==67
        with ThreadPoolExecutor(max_workers=n)as pool:
            for k,out in enumerate(pool.map(run,names),1):
                if k%5==0 or k==len(names):print(k,'of',len(names),flush=True)
        print(run('ArchiveCombined'),flush=True)
        print(run('PrivateReplay'),flush=True)
        print(run('ProgramGap'),flush=True)
        print(run('GapNumbers'),flush=True)
if __name__=='__main__':
    if not __debug__:raise RuntimeError('Enable assertions')
    check(Path(sys.argv[1]),int(sys.argv[2]))
