"""Replay archived scaled dot product attention predictions and score them against B300 trials."""
import argparse,os,lzma,json,hashlib,subprocess,sys,zlib,statistics,tempfile,shutil
from pathlib import Path
from statistics import median
from collections import Counter,defaultdict
import flash_seal as proof
import attention_order as rank
from flash_seal import load,sha,enc
from flash_score import assess
F=Path('frozen')
DATA=Path('data')
SEAL='d26dea9d8373735145e00a39e74deb2d2d6222c4c48494669f7d0ee5185cca99'
def readfile(f,h):
    b=f.read_bytes()
    assert sha(b)==h,f
    return b
def verify():
    for k,h in load(Path('CHECKSUMS.json')).items():readfile(Path(k),h)
    seal=json.loads(readfile(F/'attention255/seal.json',SEAL))
    data=json.loads(readfile(F/'attention255/predictions.json',seal['forecasts']))
    readfile(Path('flash_seal.py'),seal['checker'])
    meta=[]
    for folder,k in [('flash255','routes'),('flashbus','bus')]:
        root=F/folder
        m=json.loads(readfile(root/'manifest.json',seal[k]))
        for f,h in m['source'].items():readfile(root/f,h)
        meta.append(m)
    rows=meta[0]['inputs'];assert len(rows)==255 and meta[1]['controls']==seal['routes']
    assert set(data)=={r['key']for r in rows}
    assert len(seal['records'])==1156
    return seal,rows,data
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
                if selected and tag not in selected:continue
                kind=x['kind'];path=folder/(tag+'.'+kind)
                path.write_bytes(zlib.compress(plain,1)if kind=='z'else plain)
            assert not z.read(1)
    folder=d/'bus/notes';folder.mkdir()
    for tag,q in load(DATA/'notes.json').items():
        if not selected or tag in selected:(folder/(tag+'.txt')).write_text(q)
def checkRecords(d,seal,rows,data,selected):
    master=load(DATA/'shapes.json')
    known=proof.reference()
    second=load(DATA/'cycle.json')
    assert second['grants']==seal['totals']['issues']and second['events']==seal['totals']['compressedEvents']
    count=0
    for r in rows:
        key=r['key'];ref=data[key]
        i=r['id']
        assert ref['case']==i
        for m in range(2*len(r['stage'])):
            tag=f'{i}-{m}'
            if selected and tag not in selected:continue
            record,items=proof.one(d,r,master[key],seal['routes'],seal['bus'],m,known)
            assert all(ref[k]==v for k,v in record.items())
            for k,h in items.items():assert seal['records'][k]==h
            for mode in ('local','stream'):
                ticks=sum(stage[mode]['ticks']for stage in record['stage'])
                assert ref[mode]==[ticks,-(-ticks*1000//2032)]
            if m==0:
                x=second['cases'][str(i)]
                archived=load(d/'bus/records'/(tag+'.json'))
                assert x['words']==archived['audit']and x['wire']==archived['wire']and x['tape']==archived['tape']
                readfile(d/'bus/proof'/(tag+'.csv'),x['table'])
                readfile(Path('step/flash_cycle.cpp'),x['code']['flash_cycle.cpp'])
            count+=1
            if count%100==0:print('records',count,flush=True)
    assert count==(len(selected)if selected else 578)
    print('Checked',count,'layout records against the fixed rules and stored inputs',flush=True)
def scores(data):
    record=load(DATA/'times.json')
    ref=load(Path('validation/attention255/results.json'))
    cases=record['rows']
    allrows=rank.rows(data,ref)
    assert rank.source(allrows)==(Path('step')/'AttentionOrder.lean').read_text()
    for metric,items,a,b,e,d,count in rank.worst(allrows):
        print(metric,count,'conflicts. Witness',a,b,'bound',e,'/',d,flush=True)
    times=record['stages']['split'];assert set(cases)==set(data)==set(ref['rows'])
    q=defaultdict(list)
    shapes=load(DATA/'shapes.json')
    for key,fc in data.items():
        t=cases[key]['samples'];obs=median(t);short=min(t)
        n=len(fc['stage']);assert n==1+(key in times)
        assert obs==ref['rows'][key]['median']and short==ref['rows'][key]['fastest']and max(t)==ref['rows'][key]['slowest']
        act=fc['stream'][1]
        r=ref['rows'][key]
        s=shapes[key]
        assert r['ns']==act and r['local']==fc['local'][1]and r['count']==len(t) and r['stages']==n
        assert r['tokens']==s['t'] and r['heads']*128==s['d']
        assert r['id']==fc['case']
        group=record['sources'][cases[key]['source']]
        assert group==r['source']
        for name in ['all','stage'+str(n),'group-'+group]:q[name].append((act,obs))
        q['fastest'].append((act,short));q['local'].append((fc['local'][1],obs))
        if n==2:
            x=times[key]
            assert [r[0]for r in x]==t and all(span==a+g+b and a>0 and b>0 and g>=0 for span,a,g,b in x)
            for i,k,j in [(0,'first',1),(1,'second',3)]:q[k].append((fc['stage'][i]['stream']['ns'],median(v[j]for v in x)))
            assert list(map(lambda k:r[k],['first','gap','second']))==[median(row[j]for row in x)for j in [1,2,3]]
            assert [r['firstHat'],r['secondHat']]==[v['stream']['ns']for v in fc['stage']]
            assert r['active']==median(v[1]+v[3]for v in x)
            q['active'].append((act,median(v[1]+v[3]for v in x)))
    groups={k:assess(v)for k,v in q.items()}
    assert groups==ref['groups'] and len(groups)>6
    print('Historical trials',sum(len(r['samples'])for r in cases.values()))
    for k in ['all','local','stage1','stage2','first','second','active']:
        s=groups[k]
        print('%-8s n=%3d  MAPE %7.3f%%  below median %3d  within 10%% %3d'%(k,s['n'],s['mape']*100,s['lower'],s['within10']))

def build(d,lean):
    def cmd(*args,**kwargs):subprocess.run(args,check=True,**kwargs)
    for src,name in [(F/'flashbus/step/flash_scene.cpp','scene'),(Path('step/flash_cycle.cpp'),'cycle')]:
        cmd(os.environ.get('CXX','c++'),'-std=c++20','-O3',src,'-o',d/name)
    if not lean:return
    for name,base,modules in [('control','flash255','Scalar Route Reciprocal Payload ExitIf Count SplitRcp FlashControl'),('clock','flashbus','Blackwell Decode Arbiter Control Fabric FabRun')]:
        work=d/(name+'-build');work.mkdir()
        shutil.copyfile(F/'flash255/step/lean-toolchain',work/'lean-toolchain')
        env=dict(os.environ,LEAN_PATH=str(work))
        objs=[]
        for m in modules.split():
            shutil.copyfile(F/base/'step'/(m+'.lean'),work/(m+'.lean'))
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
def checkTheorems():
    with tempfile.TemporaryDirectory()as path:
        d=Path(path).resolve()
        shutil.copyfile(F/'flash255/step/lean-toolchain',d/'lean-toolchain')
        env=dict(os.environ,LEAN_PATH=str(d))
        for m in ['ClockOrder','AttentionOrder']:
            shutil.copyfile(Path('step')/(m+'.lean'),d/(m+'.lean'))
            subprocess.run(['lean','-j1','-s65536','-o',m+'.olean',m+'.lean'],check=True,cwd=d,env=env)
def main():
    if not __debug__:raise ValueError('Enable assertions')
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--run',type=int,nargs='+',help='rerun one or more case IDs with both C++ clocks')
    parser.add_argument('--all',action='store_true',help='rerun all 255 inputs')
    parser.add_argument('--variants',action='store_true',help='include alternate layouts and split reciprocals in selected runs')
    parser.add_argument('--lean',action='store_true',help='also rebuild the Lean control and clock interpreters')
    parser.add_argument('--scores',action='store_true',help='check the seal, times and arithmetic only')
    parser.add_argument('--order',action='store_true',help='use Lean to prove the limits on order-preserving maps')
    a=parser.parse_args()
    s,rows,data=verify()
    cases=list(range(255))if a.all else a.run or ([0,21]if a.lean else [])
    if cases and a.scores:parser.error('Use --scores separately from the interpreter')
    if any(i<0 or i>=255 for i in cases):parser.error('Case IDs range from 0 through 254')
    pick={f'{i}-{m}'for i in cases for m in range(2*len(rows[i]['stage'])if a.variants else 1)}
    if not a.scores:
        with tempfile.TemporaryDirectory()as path:
            d=Path(path).resolve()
            unpack(d,pick)
            checkRecords(d,s,rows,data,pick)
            if cases:
                build(d,a.lean)
                for tag in sorted(pick,key=lambda s:tuple(map(int,s.split('-')))):execute(d,tag,a.lean)
    scores(data)
    if a.order or a.lean:checkTheorems()
if __name__=='__main__':main()
