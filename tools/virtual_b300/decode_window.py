"""Reproduce the cache-window calculation without a GPU or network access."""
import argparse,hashlib,os,json,sys,lzma,zlib,subprocess,tempfile,shutil,statistics
from pathlib import Path
from collections import Counter
from statistics import median,mean
import mla_grid as grid, mla_cache_sweep as sweep, mla_combine as combine
import mla_region,mla_collect,mla_decision_edges,mla_deadlines,mla_window
import atlas_data,check_atlas
RUN=Path('frozen/mla202')
DB=Path('validation/mlaRegion')
RAW=Path('validation/visibility')
LOCK='657b16d54c600a8595a6b41d25a1cc13f752b098775d392df1c194e39bfcca64'
def read(p):return json.loads(p.read_bytes())
def sha(b):return hashlib.sha256(b).hexdigest()
def file(p,sig):
    b=Path(p).read_bytes()
    assert sha(b)==sig,str(p)
    return b
def predictions():
    seal=json.loads(file(RUN/'seal.json',LOCK))
    assert seal['sources']==combine.ids
    file('mla_combine.py',seal['checker'])
    data=json.loads(file(RUN/'predictions.json',seal['forecast']))
    programs={};rows={};modes=Counter()
    for name,sig in combine.ids.items():
        m=json.loads(file(Path('frozen')/name/'manifest.json',sig))
        for k,h in m['code'].items():file(k,h)
        for k,h in m['assets'].items():file(grid.F/k,h)
        for key,(b,t) in m['inputs'].items():
            assert (b,t)==(data[key]['b'],data[key]['t'])
            for mode in m['modes']:
                for e in (0,1):
                    f=f'{name}/rows/{key}-{e}-{mode}.json'
                    r=json.loads(file(RUN/f,seal['rows'][f]))
                    assert programs.setdefault((b,t,e),r['source'])==r['source']
                    base=combine.audit(r,key,b,t,mode,e,sig)
                    for item in ('key','b','t','mode','manifest'):del base[item]
                    assert base==data[key]['results'][mode]
                    rows[f]=seal['rows'][f];modes[mode]+=1
    assert len(data)==202 and len(programs)==404 and rows==seal['rows']and len(rows)==1212
    for (b,t,e),h in programs.items():assert sha(grid.code(m['sites'],b,t,e).encode())==h
    return data
def scan(data):
    cases=mla_window.alljobs(DB)
    assert set(data)=={x['key']for x in cases}
    metadata=read(DB/'report.json')
    for r in cases:
        assert sha(mla_region.pack(metadata[r['key']]))==r['ledger']
        file('step/mla_envelope.cpp',r['program'])
        a=r['low']
        for l,h in r['cover']:
            assert a==l<=h
            a=h+1
        assert a==r['high']+1 and r['low']<=132644864<=r['high']
    a=max(r['low']for r in cases);h=min(r['high']for r in cases)
    assert (a,h)==(132401920,133126111)
    print(len(data),'programs, 1212 records,',sum(len(r['cover'])for r in cases),'pieces')
    print('Shared interval',a,h,h-a+1,'byte settings')
    for edge,expected in [(a,1538),(h,239)]:
        [p]=(DB/'edges').glob(f'*-{edge}.json')
        e=read(p);d=read(DB/'decisions'/p.name)
        assert d['inside']['issue']['count']==0 and d['outside']['issue']['count']==expected
        assert e['default'][:2]==e['inside']['head'][:2]==e['outside']['head'][:2]
        print(e['b'],e['t'],'changed issue slots',expected,'ticks',e['default'][0])
    check_atlas.table()
def observed(data):
    samples=read(Path('validation/retrospective/samples.json'))['rows']
    assert set(data)<=set(samples)
    print(sum(len(samples[k]['samples'])for k in data),'archived B300 measurements')
    for mode in ('stream','local','cache','flush'):
        points=[]
        for k,v in data.items():
            r=v['results'];times=samples[k]['samples']
            sim=r['cache']['cache'][12] if mode=='flush' else r[mode]['head'][1]
            points.append((sim,median(times),min(times)))
        print(mode,'MAPE %.5f%%'%(100*mean(abs(x/y-1)for x,y,_ in points)),
              'earlier than every trial on',sum(x<z for x,y,z in points),'shapes')
    t=samples[atlas_data.KEY]['samples']
    assert min(t)-217615==64466 and len(t)==21
    print('16 x 8192 best possible residual across all capacities',min(t)-217615,'ns')
def unpack(d):
    root=d/'ledgers';root.mkdir()
    for glob in ('*.json','*.full','*.tsv'):
        for p in RAW.glob(glob):shutil.copyfile(p,root/p.name)
    for suffix,table in read(RAW/'sizes.json').items():
        blob=lzma.decompress((RAW/('groups'+suffix+'.xz')).read_bytes())
        pos=0
        for tag in sorted(table,key=lambda x:(x.startswith('refusal'),x)):
            size=table[tag];s=blob[pos:pos+size];pos+=size
            assert len(s)==size and sha(s)==read(root/(tag+'.json'))[suffix]
            (root/(tag+suffix+'.z')).write_bytes(zlib.compress(s,1))
        assert pos==len(blob)
    return root
def command(cmd,**kw):
    subprocess.run(cmd,check=True,**kw)
def native(d,proofs=False,refuse=False):
    d.mkdir(exist_ok=True)
    home=d/'lean';home.mkdir()
    shutil.copyfile(grid.F/'step/lean-toolchain',home/'lean-toolchain')
    env=dict(os.environ,LEAN_PATH=str(home))
    def run(*args):command(list(args),cwd=home,env=env)
    def add(name,base,c=False):
        src=base/(name+'.lean')
        if src.parent!=home:shutil.copyfile(src,home/src.name)
        opts=['lean','-s65536','-j1','-o',name+'.olean']
        if c:opts+=['-c',name+'.c']
        run(*opts,src.name)
        if c:run('leanc','-O3','-c',name+'.c','-o',name+'.o')
    src=Path('step')
    if proofs:
        for name in 'LRUStack DecodeEnvelope DirtyStack DirtyAllowance DirtyGroup StoreGuard VisibleGates FillBound DecodeWindow Atlas'.split():
            add(name,src)
        mla_window.emit(DB,home/'DecodeWindowData.lean')
        (home/'AtlasData.lean').write_text(atlas_data.generated())
        for name in ['DecodeWindowData','AtlasData']:add(name,home)
        return
    objects=[]
    for name in sweep.modules+['MlaCache']:
        add(name,grid.F/'step' if name in sweep.modules else src,True)
        objects.append(name+'.o')
    for name,out in [('MlaPacket','mla-packet')]+([('MlaRefusal','prefix-seed')] if refuse else []):
        add(name,src,True)
        run('leanc','-o',d/out,*objects,name+'.o')
def cxx(source,path):
    command([os.environ.get('CXX','c++'),'-O3','-std=c++17','step/'+source,'-o',path])
def rerun(d,which,allcases,derive):
    exe=d/'cache202';native(exe,refuse=derive)
    m=read(Path('frozen/cache202/manifest.json'));seal=read(RUN/'seal.json')
    if which or allcases:
        cxx('mla_envelope.cpp',d/'engine');cxx('write_guard.cpp',d/'guard')
        dest=d/'output';dest.mkdir()
        specs=read(DB/'intervals.json');guards=read(DB/'safe202.json');infos=read(DB/'report.json')
        count=0
        for key,(b,t)in sorted(m['inputs'].items(),key=lambda z:z[1]):
            if not allcases and [b,t]not in which:continue
            expected=seal['rows']['cache202/rows/'+key+'-0-cache.json']
            folder=d/f'{b}-{t}'
            a=mla_collect.collect((d,exe/'mla-packet',m,expected,key))
            # Compression format can vary with the local zlib version.
            bdy=lambda x:{k:v for k,v in x.items()if k!='compressed'}
            assert bdy(a)==bdy(infos[key])
            packet=zlib.decompress((folder/'view.bin.z').read_bytes())
            assert guards[key]==list(map(int,subprocess.check_output([d/'guard',str(b)],input=packet).split()))
            ref=specs[key]
            verified=mla_region.run((folder,dest,d/'engine',ref['program'],*ref['limits'],seal['rows']))
            assert {k:v for k,v in verified.items()if k!='ledger'}=={k:v for k,v in ref.items()if k!='ledger'}
            for edge in (DB/'edges').glob(f'{b}-{t}-*.json'):
                got=mla_decision_edges.direct((d,edge,m))
                assert got==read(DB/'decisions'/edge.name)
            count+=1
            print('Checked',count,b,t,len(ref['cover']),'pieces',flush=True)
        assert count==(202 if allcases else len({tuple(p)for p in which}))
    if derive:
        src=d/'program';src.write_text(grid.code(m['sites'],16,8192,0))
        for p in sorted(RAW.glob('*.json')):
            if p.stem=='sizes':continue
            r=read(p);prefix=p.stem.startswith('refusal')
            f=exe/('prefix-seed' if prefix else 'mla-packet')
            cmd=[f,src,grid.F/'0.cost','cache','test','trace',str(r['cap']),*map(str,(*grid.PROFILE,0,0,0,*grid.shape(16,8192,0)))]
            tape=d/'trace'
            with tape.open('wb')as out:command(cmd,stdout=out)
            file(tape,r['trace'])
            info=mla_deadlines.build(src,tape,d/'derived',16,8192,shadow=prefix)
            assert info['packetHash']==r['.bin']and info['deadlineHash']==r['.txt']
            print('Verified from source',p.stem,flush=True)
def main():
    if not __debug__:raise ValueError('Assertions required')
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--atlas',action='store_true',help='recheck 2596 intervals numerically')
    parser.add_argument('--proofs',action='store_true',help='compile generic Lean proofs and literal certificates')
    parser.add_argument('--run',type=int,nargs=2,action='append',metavar=('BATCH','TOKENS'),help='derive logs and interval certificates for one archived shape')
    parser.add_argument('--all',action='store_true',help='derive the logs and intervals of all 202 shapes')
    parser.add_argument('--derive',action='store_true',help='derive every 16 x 8192 atlas seed from the instruction program')
    parser.add_argument('--jobs',type=int,default=1,choices=range(1,9),help='parallel atlas seeds')
    args=parser.parse_args()
    for f,h in read(Path('CHECKSUMS.json')).items():file(f,h)
    forecasts=predictions()
    scan(forecasts)
    with tempfile.TemporaryDirectory()as temp:
        d=Path(temp).resolve()
        if args.proofs:native(d,proofs=True)
        if args.atlas or args.derive:
            check_atlas.ROOT=unpack(d)
            check_atlas.checks(d,args.jobs)
        if args.run or args.all or args.derive:rerun(d,args.run,args.all,args.derive)
    observed(forecasts)
if __name__=='__main__':main()
