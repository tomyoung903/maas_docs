"""Verify archive data, the all-capacity theorem, and the virtual kernel."""
from pathlib import Path
from hashlib import sha256
from tempfile import TemporaryDirectory
import shutil,subprocess,os,gzip,sys,json,argparse
BASE=Path(__file__).resolve().parent
os.chdir(BASE)
assert __debug__,'Use Python without optimization flags.'
def sha(data):return sha256(data).hexdigest()
def run(args,**kwargs):subprocess.run(list(map(str,args)),check=True,**kwargs)
def build(dest,modules,program=None):
    work=dest/'build'
    work.mkdir(exist_ok=True)
    env=dict(os.environ,LEAN_PATH=str(work))
    args=[]
    for m in modules.split():
        f=work/(m+'.lean')
        shutil.copyfile(BASE/'step'/f.name,f)
        opts=['lean','-j2','-o',m+'.olean']
        if program:opts+=['-c',m+'.c']
        run(opts+[f.name],cwd=work,env=env)
        if program:
            run(['leanc','-c','-O3','-o',m+'.o',m+'.c'],cwd=work,env=env)
            args.append(m+'.o')
    if program:run(['leanc','-o',dest/program,*args],cwd=work,env=env)
def verify():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--lean',action='store_true',help='compile proofs and check every capacity using Lean')
    parser.add_argument('--all',action='store_true',help='also check all intervals with C++17 and compare JavaScript')
    parser.add_argument('--kernel',action='store_true',help='rebuild the virtual kernel, its trace and Python verification')
    parser.add_argument('--reruns',action='store_true',help='same as --kernel, also verify the other full interpreter runs')
    opts=parser.parse_args()
    h=json.loads(Path('SHA256.json').read_bytes())
    for k,digest in h.items():assert sha(Path(k).read_bytes())==digest,k
    print('Checked',len(h),'files.',flush=True)
    tape=gzip.decompress(Path('packets.bin').read_bytes())
    assert sha(tape)=='69284213cf6c4df5115b5552ef756a8866b7c58879dbf334a423e76a00689b52'
    with TemporaryDirectory()as tmp:
        d=Path(tmp).resolve()
        shutil.copyfile('lean-toolchain',d/'lean-toolchain')
        raw=d/'packets.raw'
        raw.write_bytes(tape)
        node=['node','decode_check.mjs']
        if opts.all:
            out=d/'partition'
            tsv=d/'intervals.tsv'
            run([os.getenv('CXX','c++'),'-std=c++17','-Wall','-Wextra','-O3','-o',out,'decode_partition.cpp'])
            with raw.open('rb')as s,tsv.open('wb')as dst:run([out],stdin=s,stdout=dst)
            assert sha(tsv.read_bytes())=='428289c73cadb93678dd58c06b09311bd0b199222504643478657fa12101b5b7'
            matches=[]
            with tsv.open()as f:
                next(f);start=512;count=0
                for line in f:
                    lo,hi,kind,n,grant,due,finish,packets,victims,charge,drain=map(int,line.split())
                    assert lo==start and (hi==0 or lo<=hi) and kind in (0,1)
                    if not kind:
                        assert n==37601 and packets==600023 and due==finish
                        matches.append((lo,hi))
                    else:assert n<37601 and due!=finish
                    start=hi+1 if hi else None
                    count+=1
                assert start is None and count==259620
            assert matches==[(132644864,132644927),(132644928,132645119),(132645120,132645375)]
            node.append(tsv)
        run(node)
        if opts.lean:
            build(d,'Victim CacheSpan MlaGeometry MlaSectors')
            build(d,'AllCapacity DecodePartition','check')
            run([d/'check',raw])
        if opts.kernel or opts.reruns:
            import mla_boundaries,mla_victim,decode_trace
            build(d,'Blackwell Decode Arbiter Control Fabric Scalar Route Reciprocal Payload Sector ExitIf Count BlockStore Block Ring RingClock Pair Mla MlaCache MlaPacket','mla-packet')
            shutil.copyfile('sites.json',d/'sites.json')
            records=json.loads(Path('margins.json').read_bytes())
            C=mla_victim.C
            for cap in [C]+(sorted(int(k)for k in records if int(k)!=C) if opts.reruns else []):
                result=mla_boundaries.run(d,cap)
                assert json.loads(json.dumps(result))==records[str(cap)],cap
                if cap==C:
                    assert decode_trace.encode(d)[0]==tape
                    proof=mla_victim.audit(d/'16,8192,0,0.cache',d/'16,8192,0,0.txt',16,8192,0,0)
                    assert proof['low']==C and proof['exclusive']==C+64
                    assert proof['victimCounts']=='7eec282f653de32dc65ca18a0cb23ac1c8e001f782c2f98582ce255e11ff9108'
    print('All requested checks passed.')
if __name__=='__main__':verify()
