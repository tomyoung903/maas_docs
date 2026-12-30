"""Extract the exact readings for all 496 pairs and issue a checked proof pack."""
from pathlib import Path
from tempfile import TemporaryDirectory
import zipfile,hashlib,json,shutil,sys,os,subprocess
web=Path('docs/virtual-b300/warps').resolve()
v=Path(os.environ['VB'])
tools=Path(__file__).resolve().parent
def sha(x):return hashlib.sha256(x).hexdigest()
def pack(x):return (json.dumps(x,sort_keys=True,separators=(',',':'))+'\n').encode()
def build(d):
    def put(item,b):(d/item).write_bytes(b)
    archive=web.parent/'scheduling/warp-replay.zip'
    assert sha(archive.read_bytes())=='98de033ed50d80f883032af1f84060aaf8f73a38335dd735e3c978f4049f5662'
    with zipfile.ZipFile(archive)as z:
        for name in ['allpairs_plan.py','exclusions.py','mask-all.json','clock_graph.py']:
            put(name,z.read(name))
        plan=json.loads(z.read('mask-all.json'))
        for b in ['A','B']:
            raw=json.loads(z.read(b+'-clocks.json'))
            assert len(raw['readings'])==len(plan['order'])
            for j,row in enumerate(plan['order']):
                if len(row[2])!=2:raw['readings'][j]=['','']
            put(b+'-pairs.json',pack(raw))
    for f in ['warp_individual.py','warp_trees.py','warp_resilient.py','label_certify.py']:
        put(f,(v/f).read_bytes())
    for m in 'BitCount WarpLimits WarpMinimum MaskDemand WarpEvidence WarpRobust LabelTree LabelCheck WarpMass WarpSplit WarpJoin WarpCharge WarpBalance WarpExchange WarpSwap'.split():
        put(m+'.lean',(v/'step'/(m+'.lean')).read_bytes())
    put('lean-toolchain',(v/'step/lean-toolchain').read_bytes())
    put('sm.py',(tools/'warp_sm_check.py').read_bytes())
    put('README.md',(tools/'warp_sm_notes.md').read_bytes())
    cases=d/'certs';cases.mkdir()
    subprocess.run([sys.executable,'-BSu','-c',"from sm import *;Path('labels.json').write_bytes(pack(rebuild(Path('.'),Path('certs'))))"],cwd=d,check=True)
    assert len(list(cases.glob('*.lean')))==300
    for f in cases.glob('*.lean'):
        if f.name.startswith('Device'):
            g=Path(os.environ['LABELS'])/f.name
            report=g.with_suffix('.report').read_text()
            assert g.read_bytes()==f.read_bytes()and report.startswith(sha(f.read_bytes())+'\n')
            assert 'sorry'not in report and 'checked\' does not depend on any axioms'in report and 'identified\' depends on axioms' in report
        else:
            assert f.read_bytes()==(v/'step'/f.name).read_bytes()
            p=Path(os.environ['PROOFS'])
            assert (p/f.name).read_bytes()==f.read_bytes()
            assert (p/(f.stem+'.olean')).stat().st_size>0
    shutil.copyfile(d/'labels.json',web/'labels.json')
    files={f.name:f.read_bytes()for f in d.iterdir()if f.is_file()}
    files['SHA256.json']=pack({k:sha(b)for k,b in files.items()})
    out=web/'warp-labels.zip'
    with zipfile.ZipFile(out,'w')as z:
        for k,b in sorted(files.items()):z.writestr(zipfile.ZipInfo(k),b,compress_type=zipfile.ZIP_DEFLATED,compresslevel=9)
    print('Proof archive',len(files),out.stat().st_size,sha(out.read_bytes()),flush=True)
    print('Data',len(files['labels.json']),sha(files['labels.json']),flush=True)
    with zipfile.ZipFile(out)as z:
        assert z.testzip()is None
        z.extractall(d/'test')
    subprocess.run([sys.executable,'-BSu','sm.py','--one','B','68'],cwd=d/'test',check=True)
if __name__=='__main__':
    assert __debug__
    with TemporaryDirectory()as tmp:build(Path(tmp))
