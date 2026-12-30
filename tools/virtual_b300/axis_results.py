from pathlib import Path
from zipfile import ZipFile,ZipInfo,ZIP_DEFLATED
import json,os,sys,subprocess,hashlib,tempfile,shutil
def sha(b):return hashlib.sha256(b).hexdigest()
def enc(x):return (json.dumps(x,sort_keys=True,separators=(',',':'))+'\n').encode()
base=Path(os.environ['VB'])
publish=Path(sys.argv[1]).resolve()
publish.mkdir(exist_ok=True,parents=True)
web=Path('docs/virtual-b300/scheduling')
with tempfile.TemporaryDirectory()as d:
    work=Path(d)
    shutil.copyfile(Path(__file__).with_name('axis_compare.py'),work/'verify.py')
    shutil.copyfile(Path(__file__).with_name('axis_notes.md'),work/'README.md')
    shutil.copyfile(base/'step/FirstPlacement.lean',work/'FirstPlacement.lean')
    combined={}
    for name in ('axis','primer'):
        folder=work/name
        with ZipFile(web/(name+'-predictions.zip'))as z:
            z.extractall(folder)
        out=folder/'measurements';out.mkdir()
        for suffix,letter in [('', 'A'),('b','B')]:
            inp=base/'validation'/(name+'1'+suffix)
            if not (inp/'scores.json').exists():continue
            shutil.copyfile(inp/'observed.json',out/(letter+'.json'))
            shutil.copyfile(inp/'scores.json',out/(letter+'-score.json'))
        subprocess.run([sys.executable,'-BSu','verify.py',name,'--export'],cwd=work,check=True)
        combined[name]=json.loads((work/(name+'.json')).read_bytes())
    assert combined['axis']['boards'].keys()==combined['primer']['boards'].keys()
    files={str(f.relative_to(work)):f.read_bytes()for f in work.rglob('*')if f.is_file()}
    files['CHECKSUMS.json']=enc({k:sha(v)for k,v in files.items()})
    target=publish/'axis-results.zip'
    with ZipFile(target,'w')as z:
        for k,v in sorted(files.items()):z.writestr(ZipInfo(k),v,ZIP_DEFLATED,7)
    with ZipFile(target)as z,tempfile.TemporaryDirectory()as t:
        assert z.testzip()is None
        z.extractall(t)
        subprocess.run([sys.executable,'-BSu','verify.py',*sys.argv[2:]],cwd=t,check=True)
    print(target.name,len(files),target.stat().st_size,sha(target.read_bytes()))
    (publish/'axis.json').write_bytes(enc(combined))
