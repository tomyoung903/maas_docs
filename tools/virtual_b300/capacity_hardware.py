"""Bundle the two frozen occupancy plans' observed inputs without operational metadata."""
import os,sys,json,hashlib,importlib.util
from pathlib import Path
from zipfile import ZipFile,ZipInfo,ZIP_DEFLATED,ZIP_STORED
root=Path(os.environ['VB'])
src=Path(__file__).resolve().parent
sys.path.insert(0,str(root))
import overlap_witness as wit
from capacity_replay import view,pack,sha,DESIGN
def build(dst,boards):
    assert boards in ('A','B','AB')
    kit=Path('docs/virtual-b300/capacity/capacity-designs.zip')
    assert sha(kit.read_bytes())==DESIGN
    d=dict(designs=DESIGN,boards={})
    files={'results.py':(src/'capacity_replay.py').read_bytes(),'README.md':(src/'capacity_results.md').read_bytes(),
           'overlap_witness.py':(root/'overlap_witness.py').read_bytes()}
    files['BothPlans.lean']=wit.joint(boards).encode()
    for tag in ['BlockOverlap','BlockCapacity','BlockLimits']:files[tag+'.lean']=(root/'step'/(tag+'.lean')).read_bytes()
    for b in boards:
        d['boards'][b]=t={}
        for protocol in ('confirm','allocation'):
            key=protocol+'1'+('b'if b=='B'else'')
            folder=root/'validation'/key
            p=wit.read(root/'frozen'/(protocol+'1')/(protocol+'-plan.json'))
            z=wit.read(folder/'scores.json');o=wit.read(folder/'observed.json')
            assert set(o)=={'board','committed','started','plan','sm','cc','driver','versions','counts','api','trace'}
            assert set(o['counts'])=={'kind','blocks','elapsed','checked'}
            assert set(o['api'])=={'kind','slots','properties'}|({'decisions'}if protocol=='confirm'else set())
            name=wit.name(protocol,b)
            records=wit.contexts(p,o,z,folder)
            proof=wit.render(name,records).encode()
            assert proof==(root/'step'/(name+'.lean')).read_bytes()
            files[name+'.lean']=proof
            t[protocol]=view(root/'validation',b,protocol,p)
            for f in ['observed.json','scores.json']+['traces/'+v['file']for v in o['trace']]:
                files[key+'/'+f]=(folder/f).read_bytes()
            print(name,'records',len(records),'matching trials',t[protocol]['matches'],'blocks',t[protocol]['blocks'])
    dst.mkdir(exist_ok=True,parents=True)
    files['samples.json']=pack(d)
    (dst/'samples.json').write_bytes(files['samples.json'])
    files['manifest.json']=pack({f:sha(x)for f,x in files.items()})
    z=dst/'capacity-results.zip'
    with ZipFile(z,'w')as out:
        for f,v in sorted(files.items()):
            assert '..'not in f and not Path(f).is_absolute()
            if not f.endswith('.z'):assert v.decode().encode()==v
            out.writestr(ZipInfo(f),v,ZIP_STORED if f.endswith('.z')else ZIP_DEFLATED,9)
    with ZipFile(z)as f:assert len(f.infolist())==len(files)and all(f.read(k)==v for k,v in files.items())
    print(z.name,len(files),z.stat().st_size,sha(z.read_bytes()))
if __name__=='__main__':build(Path(sys.argv[1]),sys.argv[2])
