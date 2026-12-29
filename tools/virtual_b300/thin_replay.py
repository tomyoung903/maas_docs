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
def run(d):
    for f in ROOT.iterdir():
        if f.is_file()and f.suffix in ('.py','.lean')or f.name=='lean-toolchain':
            shutil.copy(f,d/f.name)
    for i in ('8','25'):
        (d/i).mkdir()
        for name in ('code0.txt','code1.txt','op.cost'):
            shutil.copy(ROOT/i/name,d/i/name)
    require('4.37.1'in check(d,'lean','--version'),'Lean version')
    print(check(d,'lean','-j2','-o','Receive.olean','Receive.lean'))
    print(check(d,'lean','-j2','-s65536','ShufflePorts.lean'))
    common='Blackwell Decode Arbiter Control Fabric Scalar Route Reciprocal Payload ExitIf Count Sector BlockStore Block Ring RingClock'.split()
    extra='Pair PairMany Coop CoopClock CoopFront CoopGrid CoopTime'.split()
    native(d,common+['RingTime'],'thin25')
    for m in extra:
        check(d,'lean','-j2','-s65536','-o',m+'.olean','-c',m+'.c',m+'.lean')
        check(d,'leanc','-O3','-c',m+'.c','-o',m+'.o')
        print('checked',m,flush=True)
    check(d,'leanc','-O3',*[m+'.o'for m in common+extra],'-o','thinclock')
    for args in (['thin8.py'],['thin8_verify.py','8'],['thin25_verify.py'],['thin_witness.py','.']):
        print('running',*args,flush=True)
        print(check(d,sys.executable,'-BSu',*args)[-560:],flush=True)
    for name in ('8/checks.json','25/checks.json','witness.json'):
        require((d/name).read_bytes()==(ROOT/name).read_bytes(),name)
    dense=json.loads((d/'8/checks.json').read_bytes())
    block=json.loads((d/'25/checks.json').read_bytes())
    def get(mode):
        rows=[r for r in block if r['mode']==mode and r['policy']=='test']
        require(len(rows)==64 and len({r['header'][1]for r in rows})==1,'shared block duration')
        return rows[0]['header'][1]
    return {8:[dense[mode+'-test']['head'][2]for mode in ('stream','resident','cold')],25:[get(m) for m in ('stream','local')]}
def main():
    require(__debug__ and len(sys.argv)==1,'use default arguments and enable asserts')
    for k,h in json.loads((ROOT/'SHA256.json').read_bytes()).items():
        require(hashlib.sha256((ROOT/k).read_bytes()).hexdigest()==h,k)
    with TemporaryDirectory(dir=ROOT)as tmp:r=run(Path(tmp))
    print('checked 12 whole grids and 256 individual blocks')
    for row in json.loads((ROOT/'observations.json').read_bytes()):
        i=row['case']
        print('case',i,'simulated ns',r[i],'median B300 ns',statistics.median(row['samples']))
if __name__=='__main__':main()
