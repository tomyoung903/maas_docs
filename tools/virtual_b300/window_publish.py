"""Build a deterministic results bundle from a published forecast and anonymized evidence."""
import sys,os,hashlib,json,tempfile,subprocess,zipfile
from pathlib import Path
def sha(b):return hashlib.sha256(b).hexdigest()
def pack(x):return (json.dumps(x,sort_keys=True,separators=(',',':'),allow_nan=False)+'\n').encode()
def main(home,out,trial,boards):
    assert trial in ('tmem','release','stride','triple')and boards in ('A','B','AB')
    web=Path('docs/virtual-b300')/('scheduling'if trial=='release'else'decode')
    src=Path(__file__).resolve().parent
    base=home/'frozen'/(trial+'1')
    original=web/(trial+'-predictions.zip')
    storage={}
    def add(k,b):
        assert not k.startswith('/')and '..'not in Path(k).parts
        assert storage.setdefault(k,b)==b
    with zipfile.ZipFile(original)as data:
        assert data.testzip()is None
        seal=json.loads(data.read('seal.json'))
        assert set(data.namelist())==set(seal['content'])|{'seal.json'}
        for k in data.namelist():
            b=data.read(k)
            assert b==(base/k).read_bytes()
            if k!='seal.json':assert sha(b)==seal['content'][k]
            add(k,b)
    def file(k,p):add(k,p.read_bytes())
    file('results.py',src/(trial+'_results.py'))
    file('RESULTS.md',src/(trial+'_results.md'))
    extra={
      'tmem':'TrafficWindow RegisterGrouping GroupCount CollisionTree RareColumn FixedCollision',
      'release':'RefillEvidence',
      'stride':'TrafficTable LoopPeriod',
      'triple':'TrafficTable TwelveError AffineWindows'
    }
    for k in extra[trial].split():
        f=k+'.lean';file(f,home/'step'/f)
    if trial=='triple':
        seal=web/'triple-designs.zip'
        assert sha(seal.read_bytes())=='22b1e92ceaa9d4330da50a05d6c6864531d2cb230332a08cf712d156b9149fcc'
        with zipfile.ZipFile(seal)as z:
            for k in z.namelist():
                add(k,z.read(k))
                if k.endswith('.lean'):assert (home/'step'/k).read_bytes()==storage[k]
        for k in ['triple_volume.py','triple_ranges.py','triple_affine.py','triple_error.py']:
            file(k,home/k)
    if trial=='stride':
        r=home/'frozen/strideReplication'
        file('replication.json',r/'commit.json')
        for k,h in json.loads(storage['replication.json'])['content'].items():
            assert sha((r/k).read_bytes())==h
            if k!='period.json':file(k,r/k)
        assert 'B' in boards
    if trial=='release':file('refill_literals.py',home/'refill_literals.py')
    if trial=='tmem':
        for f in ('group_literals.py','tmem_tree.py','tmem_groups.py'):file(f,home/f)
    for b in boards:
        folder=home/'validation'/(trial+('1'if b=='A'else'1b'))
        for k in ('observed.json','scores.json'):
            file(f'{b}/{k}',folder/k)
        if trial=='stride':file(f'{b}/period.json',folder/'period.json')
        for proof in {'tmem':['GroupCard','CapacityCard'],'release':['RefillCard'],'stride':['Stride','Period'],'triple':['TripleTraffic','TripleError','TripleAffine']}[trial]:
            k=proof+b+'.lean';file(k,home/'step'/k)
    with tempfile.TemporaryDirectory()as path:
        tmp=Path(path)
        for name,data in storage.items():
            p=tmp/name;p.parent.mkdir(exist_ok=True,parents=True)
            p.write_bytes(data)
        builder="""from results import build
import sys
build(sys.argv[1],sys.argv[2])"""
        subprocess.run([sys.executable,'-BSu','-c',builder,boards,sha(original.read_bytes())],cwd=tmp,check=True)
        key=trial+'-results.json'
        file(key,tmp/key)
        add('CHECKSUMS.json',pack({k:sha(b)for k,b in storage.items()}))
    out.mkdir(parents=True,exist_ok=True)
    (out/key).write_bytes(storage[key])
    archive=out/(trial+'-results.zip')
    with zipfile.ZipFile(archive,'w')as z:
        for k,b in sorted(storage.items()):z.writestr(zipfile.ZipInfo(k),b,zipfile.ZIP_DEFLATED,7)
    with zipfile.ZipFile(archive)as z:
        assert z.testzip()is None
        assert all(z.read(k)==v for k,v in storage.items())
    print(archive.name,len(storage),archive.stat().st_size,sha(archive.read_bytes()))
if __name__=='__main__':
    assert __debug__
    main(Path(os.environ['VB']),Path(sys.argv[1]),*sys.argv[2:])
