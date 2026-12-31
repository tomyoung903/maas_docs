"""Rebuild every dispatch profile from relative per-block timers. Python 3.11+."""
from pathlib import Path
from zipfile import ZipFile
from collections import Counter
import os,sys,tempfile,json,hashlib,subprocess,argparse,shutil
here=Path(__file__).resolve().parent
def sha(b):return hashlib.sha256(b).hexdigest()
def read(f):return json.loads(Path(f).read_bytes())
def pack(z):return(json.dumps(z,sort_keys=True,separators=(',',':'))+'\n').encode()
def histogram(z):
    import overlap_witness as w
    groups={}
    bins=[]
    for b,k,i,j,x,m,t,e,y,v,p in z['profiles']:
        if (b,k)not in groups:
            base=Path('validation')/(k+'1'+('b'if b=='B'else''))
            o=read(base/'observed.json')
            groups[b,k]=(base,o['trace'])
        base,trace=groups[b,k]
        assert trace[j]['run']==j and trace[j]['condition']==i
        data=w.raw(base,trace[j])
        series=sorted(a[2]for a in data)
        assert len(series)>m and not series[0]and t==series[m-1]and y==series[m]
        assert t<e<=y and e==min(a[3]for a in data)
        r=Counter(series[:m])
        front=sorted(r.items())
        assert sum(r.values())==m and len(r)>0
        assert p==max((b-a for (a,_),(b,_)in zip(front,front[1:])),default=0)
        assert all(a[0]==a[1]and a[2]<a[3]and a[4]<a[5]for a in data)
        assert v==e-t
        units=Counter(a[0]for a in data if a[2]<e)
        assert sum(units.values())==m and 0<len(units)<=148
        bins.append([len(series),front,min(units.values()),max(units.values()),len(units)])
    return bins
def files(out,kit,records):
    for f in (kit,records):
        with ZipFile(f)as z:
            for n in z.namelist():
                assert not Path(n).is_absolute()and '..'not in Path(n).parts and '\\'not in n
            z.extractall(out/('validation'if f==records else 'designs'))
    for k in ('confirm','allocation'):
        d=out/'frozen'/(k+'1')
        d.mkdir(parents=True)
        name=k+'-plan.json'
        shutil.copyfile(out/'designs'/name,d/name)
    for f in (out/'designs').glob('*.lean'):shutil.copyfile(f,out/f.name)
    for f in (out/'validation').glob('Block*.lean'):shutil.copyfile(f,out/f.name)
    for f in here.glob('*.lean'):shutil.copyfile(f,out/f.name)
    for f in [here,out/'validation']:sys.path.insert(0,str(f))
def project(boards):
    import fill_certificate as c
    out={}
    for b in list(boards)+([boards]if len(boards)>1 else[]):
        z=c.gen(b)
        d=c.render(z,'Fill'+b).encode()
        out['Fill'+b+'.lean']=d
        if len(b)==1:z['starts']=histogram(z)
        out['Fill'+b+'.json']=pack(z)
    return out
def lean(boards):
    names=['B300Capacity','CapacityTests','CapacityMemory','CapacityCuts','CapacityMinimum',
           'CapacityBridge','CapacityTarget','CapacityNear','CapacityAdaptive','CapacityFour',
           'BlockOverlap','BlockCapacity','BlockLimits','Dilation','DilationChoice',
           'DispatchGap','DispatchThreshold','DispatchNoise']+['Fill'+b for b in boards]
    if len(boards)>1:names+=['Fill'+boards]
    for n in names:
        f=n+'.lean'
        count=Path(f).read_text().count('#print axioms')
        p=subprocess.run(['lean','-j1','-s131072','-o',n+'.olean',f],env=dict(os.environ,LEAN_PATH=os.getcwd()),text=True,
            stdout=subprocess.PIPE,stderr=subprocess.STDOUT)
        if p.returncode:print(p.stdout[-2200:])
        p.check_returncode()
        assert not any(k in p.stdout for k in ['warning:','error:','sorry','nativeDecide'])
        assert count>0 and count==p.stdout.count('depends on axioms')+p.stdout.count('does not depend on any axioms')
        print(n,count,'checked',flush=True)
def run():
    a=argparse.ArgumentParser(description=__doc__)
    a.add_argument('designs',type=Path);a.add_argument('records',type=Path);a.add_argument('--lean',action='store_true')
    args=a.parse_args()
    meta=read(here/'release.json')
    assert sha(args.designs.read_bytes())==meta['designs']and sha(args.records.read_bytes())==meta['records']
    for k,d in meta['hashes'].items():
        assert '..'not in Path(k).parts and not Path(k).is_absolute()
        assert sha((here/k).read_bytes())==d,k
    subprocess.run([sys.executable,'-BSu',str(here/'intervention'/'dilation_verify.py')],check=True)
    old=Path.cwd()
    with tempfile.TemporaryDirectory()as temp:
        try:
            out=Path(temp);files(out,args.designs.resolve(),args.records.resolve())
            os.chdir(out)
            for k,b in project(meta['boards']).items():assert (here/k).read_bytes()==b,k
            if args.lean:lean(meta['boards'])
        finally:os.chdir(old)
    print('Rebuilt all start histograms, per-model bounds and Lean inputs.')
if __name__=='__main__':
    assert __debug__
    run()
