"""Build a compact replay starting from the published attention archive."""
from pathlib import Path
from zipfile import ZipFile,ZipInfo,ZIP_DEFLATED
import sys,tempfile,shutil
def write(v,out):
    sys.path.insert(1,str(v.resolve()))
    from attention_line import data,generate,digest,pack
    home=Path(__file__).resolve().parent
    rows=data(out/'attention-replay.zip')
    source,info=generate(rows)
    previous=v/'step/AttentionLine.lean'
    assert previous.read_bytes()==source
    files={'verify.py':(home/'attention_line.py').read_bytes(),'README.md':(home/'attention_line.md').read_bytes(),
        'AttentionLine.lean':source,'readings.json':pack(rows),'bounds.json':info}
    for name in ['clock_envelope.py','clock_report.py','step/ClockEnvelope.lean','step/PairClock.lean']:
        files[Path(name).name]=(v/name).read_bytes()
    files['CHECKSUMS.json']=pack({k:digest(b)for k,b in files.items()})
    (out/'bounds.json').write_bytes(info)
    path=out/'clock-bounds.zip'
    with ZipFile(path,'w')as f:
        for k,b in sorted(files.items()):f.writestr(ZipInfo(k),b,ZIP_DEFLATED,7)
    with ZipFile(path)as f:
        assert f.testzip()is None
        assert all(f.read(k)==b for k,b in files.items())
    print(len(files),path.stat().st_size,digest(path.read_bytes()))
if __name__=='__main__':
    assert __debug__
    write(*map(Path,sys.argv[1:3]))
