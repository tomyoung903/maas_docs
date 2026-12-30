"""Check and replay the ten held-out attention clocks. Run inside the extracted archive."""
from pathlib import Path
from datetime import datetime
import sys,json,os,lzma,subprocess,zlib,tempfile,argparse,shutil,math
from frontier_plan import load,dump,sha,design,ARMS
from frontier_score import check_predictions
from slots_prepare import labels
from slots_check import confirm
import flash_seal as proof
F=Path('frozen')
DATA=Path('data')
def digest(p):return sha(p.read_bytes())
def readfile(f,h):
    b=f.read_bytes()
    assert sha(b)==h,f
    return b
def verify():
    for k,h in load('CHECKSUMS.json').items():readfile(Path(k),h)
    seal=load('seal.json')
    for k,h in seal['includes'].items():readfile(Path(k),h)
    for k,h in seal['source'].items():
        if k!='guard.py':assert seal['includes'][k]==h
    model=load('model.json')
    for k,h in model['sources'].items():
        if k!='programs/map1/static.z':readfile(Path(k),h)
    for name,h in model['prior'].items():readfile(F/name/'manifest.json',h)
    assert datetime.fromisoformat(model['utc'])<datetime.fromisoformat(seal['utc'])
    p=load('frontier-plan.json')
    assert design()==p
    assert seal['plan']==model['plan']==sha(dump(p))
    assert sha(dump(model))==seal['model']
    r=load('predictions.json')
    assert check_predictions(p,r,seal['model'])==seal['issues']
    assert p['primary']==seal['criterion']and p['secondary']==seal['alternatives']
    assert len(p['jobs'])*len(ARMS)==seal['predictionCount']==1080
    print('Locked',seal['utc'],digest(Path('seal.json')))
    print('108 cases,',len(set(j['heads']for j in p['jobs'])),'new head counts,',seal['issues'],'issues per model')
    return p,r,seal['model']
def unpack(d,selected):
    info=load(DATA/'records.json')
    for x in info:
        f=DATA/x['name']
        readfile(f,x['digest'])
        folder=d/x['location']
        folder.mkdir(parents=True,exist_ok=True)
        with lzma.open(f,'rb')as z:
            for tag,n,h in x['data']:
                plain=z.read(n);assert sha(plain)==h
                if selected and int(tag.split('-')[0]) not in selected:continue
                kind=x['kind'];path=folder/(tag+'.'+kind)
                path.write_bytes(zlib.compress(plain,5 if x['location']=='slots/traces'else 1)if kind=='z'else plain)
            assert not z.read(1)

def check(d,j,ref,sig):
    i=j['id'];key=j['key']
    assert set(ref['logs'])=={f'{group}/records/{i}-{m}.json'for m in (0,1)for group in ['routes','bus']}|{f'slots/{sub}/{i}.{ext}'for sub,ext in [('positions','txt'),('timing','csv'),('traces','z')]}
    for k,h in ref['logs'].items():
        if not k.endswith('.z'):readfile(d/k,h)
        else:
            # Output bytes from the C compressor can differ between zlib versions.
            # Always check the complete uncompressed record against its digest.
            raw=zlib.decompress((d/k).read_bytes())
            assert sha(raw)==load(DATA/'trace-contents.json')[str(i)]
    job=dict(id=i,tokens=j['tokens'],heads=j['heads'],grid=[j['launch']['grid']],stage=[j['launch']['sig']],key=key)
    for m in (0,1):
        r,h=proof.one(d,job,dict(nodes=[j['launch']]),sig,sig,m,{})
        assert r==ref['control']and all(ref['logs'][k]==v for k,v in h.items())
    wire=(d/'bus/wire'/f'{i}-0.in').read_bytes()
    pos=(d/'slots/positions'/f'{i}.txt').read_bytes()
    assert pos==labels(wire,F/'order1')
    table=(d/'slots/timing'/f'{i}.csv').read_bytes()
    trace=zlib.decompress((d/'slots/traces'/f'{i}.z').read_bytes())
    baseline=(d/'bus/proof'/f'{i}-0.csv').read_bytes()
    rows=confirm(i,wire,pos,table,trace,baseline,ARMS[:8])
    assert all(ref['ticks'][row['test']]==row['ticks']for row in rows)
def build(d,lean):
    def cmd(*args,**kwargs):subprocess.run(args,check=True,**kwargs)
    for src,name in [(Path('step/flash_scene.cpp'),'scene'),(Path('step/flash_cycle.cpp'),'cycle'),(Path('step/attention_slots.cpp'),'slots-exe')]:
        cmd(os.environ.get('CXX','c++'),'-std=c++20','-O3',src,'-o',d/name)
    if not lean:return
    for name,base,modules in [('control','flash255','Scalar Route Reciprocal Payload ExitIf Count SplitRcp FlashControl'),('clock','flashbus','Blackwell Decode Arbiter Control Fabric FabRun')]:
        work=d/(name+'-build');work.mkdir()
        shutil.copyfile(Path('step/lean-toolchain'),work/'lean-toolchain')
        env=dict(os.environ,LEAN_PATH=str(work))
        objs=[]
        for m in modules.split():
            shutil.copyfile(Path('step')/(m+'.lean'),work/(m+'.lean'))
            cmd('lean','-j1','-s65536','-c',m+'.c','-o',m+'.olean',m+'.lean',cwd=work,env=env)
            cmd('leanc','-c','-O3',m+'.c','-o',m+'.o',cwd=work,env=env)
            objs.append(m+'.o')
        cmd('leanc','-o',d/name,*objs,cwd=work,env=env)
def execute(d,tag,lean):
    code=d/'routes/codes'/(tag+'.txt')
    plan=d/'bus/wire'/(tag+'.in')
    csv=(d/'bus/proof'/(tag+'.csv')).read_bytes()
    raw=zlib.decompress((d/'bus/proof'/(tag+'.z')).read_bytes())
    result=subprocess.check_output([d/'scene',plan,d/'trial'])
    assert raw==(d/'trial.audit').read_bytes()
    assert csv==(d/'trial.csv').read_bytes()
    assert [s.split()[:10]for s in result.splitlines()]==[s.split()[:10]for s in (d/'bus/notes'/(tag+'.txt')).read_bytes().splitlines()[1:]]
    op=d/'path.ops'
    second=subprocess.check_output([d/'cycle',plan,d/'trial.audit',*([op]if lean else [])])
    assert second==csv
    if lean:
        assert subprocess.check_output([d/'control',code,'launch','--lanes'])==zlib.decompress((d/'routes/outputs'/(tag+'.z')).read_bytes())
        assert subprocess.check_output([d/'clock',op])==csv
    print(tag,'verified',len(raw),'audit bytes',('C++ and Lean'if lean else 'C++'),flush=True)

def slots(d,i):
    trace=d/'run.csv'
    data=d/'slots'
    log=d/'trial.audit'
    plan=d/'bus/wire'/f'{i}-0.in'
    csv=subprocess.check_output([d/'slots-exe',plan,log,data/'positions'/f'{i}.txt',trace,' '.join(ARMS[:8])])
    assert csv==(data/'timing'/f'{i}.csv').read_bytes()
    assert trace.read_bytes()==zlib.decompress((data/'traces'/f'{i}.z').read_bytes())
    print(i,'verified eight block schedules and all slot traces',flush=True)
def main():
    if not __debug__:raise ValueError('Enable Python assertions')
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--run',type=int,nargs='+',help='rerun one or more case IDs with all clocks')
    parser.add_argument('--all',action='store_true',help='rerun all 108 inputs')
    parser.add_argument('--variants',action='store_true',help='repeat the grouped clocks on the second layout')
    parser.add_argument('--lean',action='store_true',help='rebuild the Lean lane and grouped clock interpreters')
    parser.add_argument('--manifest',action='store_true',help='check only digests, plan and predictions')
    a=parser.parse_args()
    p,r,sig=verify()
    if a.manifest:return
    cases=set(range(300,408))if a.all else set(a.run or ([300]if a.lean else []))
    if any(j not in range(300,408)for j in cases):parser.error('Case IDs are 300 through 407')
    with tempfile.TemporaryDirectory()as path:
        d=Path(path).resolve()
        unpack(d,cases)
        checked=0
        for j in p['jobs']:
            if cases and j['id']not in cases:continue
            check(d,j,r[j['key']],sig)
            checked+=1
        assert checked==(len(cases)or 108)
        print('Verified both layouts and placement traces on',checked,'cases',flush=True)
        if cases:
            build(d,a.lean)
            for i in sorted(cases):
                execute(d,str(i)+'-0',a.lean)
                slots(d,i)
                if a.variants:execute(d,str(i)+'-1',a.lean)
if __name__=='__main__':main()
