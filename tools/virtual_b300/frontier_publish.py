"""Use the pre-measurement archive unchanged and publish a separate results bundle."""
from pathlib import Path
from zipfile import ZipFile,ZipInfo,ZIP_DEFLATED
import sys,os,hashlib,json,subprocess,tempfile
def sha(b):return hashlib.sha256(b).hexdigest()
def pack(x):return (json.dumps(x,sort_keys=True,separators=(',',':'))+'\n').encode()
def main(v,src,web,out,boards):
    assert boards in ('A','B','AB')
    original=web/'frontier-predictions.zip'
    assert sha(original.read_bytes())=='8921d9d21cc99aed5ff24c7a1fac86c28e7edddd4aa4cbb6e13a0f1270599665'
    content={}
    with ZipFile(original)as f:
        seal=f.read('seal.json')
        content['seal.json']=seal
        for name,h in json.loads(seal)['includes'].items():
            b=f.read(name);assert sha(b)==h and b==(v/'frozen/frontier1'/name).read_bytes()
            content[name]=b
    content['results.py']=(src/'frontier_results.py').read_bytes()
    content['README.md']=(src/'frontier_results.md').read_bytes()
    content['frontier_bounds.py']=(v/'frontier_bounds.py').read_bytes()
    content['lean-toolchain']=(v/'frozen/release1/lean-toolchain').read_bytes()
    content['ClockGap.lean']=(v/'step/ClockGap.lean').read_bytes()
    for board in boards:
        base=v/'validation'/('frontier1b'if board=='B'else'frontier1')
        for k in ('observed.json','scores.json','robust.json'):
            content[board+'/'+k]=(base/k).read_bytes()
        fn='Frontier'+board+'.lean'
        content[fn]=(v/'step'/fn).read_bytes()
    key='frontier-results.json'
    with tempfile.TemporaryDirectory()as path:
        tmp=Path(path)
        for name,b in content.items():
            p=tmp/name;p.parent.mkdir(exist_ok=True,parents=True);p.write_bytes(b)
        cmd='from results import *;Path("frontier-results.json").write_bytes(dump(derive(sys.argv[1])))'
        subprocess.run([sys.executable,'-BS','-c',cmd,boards],cwd=tmp,check=True)
        content[key]=(tmp/key).read_bytes()
    content['CHECKSUMS.json']=pack({k:sha(b)for k,b in content.items()})
    out.mkdir(parents=True,exist_ok=True)
    (out/key).write_bytes(content[key])
    out=out/'frontier-results.zip'
    with ZipFile(out,'w')as f:
        for k,b in sorted(content.items()):f.writestr(ZipInfo(k),b,ZIP_DEFLATED,7)
    with ZipFile(out)as f:
        assert f.testzip()is None and all(f.read(k)==b for k,b in content.items())
    print('Packed',len(content),out.stat().st_size,sha(out.read_bytes()))
if __name__=='__main__':
    assert __debug__
    main(Path(os.environ['VB']),Path(__file__).resolve().parent,Path('docs/virtual-b300/attention'),Path(sys.argv[1]),sys.argv[2])
