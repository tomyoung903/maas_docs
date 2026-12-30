"""Package the original predictions unchanged, plus the separate hardware evidence."""
from pathlib import Path
from tempfile import TemporaryDirectory
import zipfile,sys,os,json,hashlib,shutil,subprocess
v=Path(os.environ['VB']).resolve()
tools=Path(__file__).resolve().parent
page=Path('docs/virtual-b300/decode').resolve()
out=page/'decode-results.zip'
boards=sys.argv[1:]
assert boards in (['A'],['A','B'])
def sha(b):return hashlib.sha256(b).hexdigest()
with TemporaryDirectory()as tmp:
    work=Path(tmp)
    def add(path,k=None):shutil.copyfile(path,work/(k or path.name))
    for f in ['TiedPrediction.lean','RepeatFloor.lean','lean-toolchain']:add(v/'step'/f)
    add(tools/'paired_results.py','score.py')
    add(tools/'paired_results.md','README.md')
    add(page/'decode-predictions.zip')
    for b in boards:
        source=v/'validation'/('decode1b'if b=='B'else'decode1')
        for k in ['observed','scores']:add(source/(k+'.json'),k+'-'+b+'.json')
    subprocess.run([sys.executable,'-BS','-c','import score;score.verify(build=True)'],cwd=work,check=True)
    (work/'SHA256.json').write_text(json.dumps({p.name:sha(p.read_bytes()) for p in work.iterdir()},sort_keys=True,indent=1)+'\n')
    with zipfile.ZipFile(out,'w')as z:
        for f in sorted(work.iterdir()):
            z.writestr(zipfile.ZipInfo(f.name),f.read_bytes(),compress_type=zipfile.ZIP_DEFLATED,compresslevel=9)
    shutil.copyfile(work/'results.json',page/'results.json')
    print('dataset',sha((work/'results.json').read_bytes()))
print(out.name,len(boards),out.stat().st_size,sha(out.read_bytes()))
with TemporaryDirectory()as tmp:
    with zipfile.ZipFile(out)as z:
        assert z.testzip()is None
        z.extractall(tmp)
    subprocess.run([sys.executable,'-BS','score.py','--lean'],cwd=tmp,check=True)
