"""Combine the unchanged forecast files with a separate, reproducible analysis."""
from pathlib import Path
from zipfile import ZipFile,ZipInfo,ZIP_DEFLATED
import sys,os,hashlib,json,subprocess,tempfile
def sha(b):return hashlib.sha256(b).hexdigest()
def pack(x):return (json.dumps(x,sort_keys=True,separators=(',',':'),allow_nan=False)+'\n').encode()
def collect(v,w,web,src,boards,out):
    assert boards in ('A','B','AB')
    original=web/'rank-predictions.zip'
    assert sha(original.read_bytes())=='0ee3bd03bc0843c76871cc8bc00c5ba146b8e34121fbd1fd1fa938f0ab294d4d'
    with ZipFile(original)as f:
        content={name:f.read(name)for name in f.namelist()}
    initial=set(content)
    for k in ['radix-plan.json','predictions.json','seal.json','solutions.json']:
        assert content[k]==(v/'frozen/rank1'/k).read_bytes()
    content['results.py']=(src/'rank_results.py').read_bytes()
    content['RESULTS.md']=(src/'rank_results.md').read_bytes()
    for k in ['rank_bounds.py','rank_delta.py','radix_diff.py','radix_slack.py','step/radix_slack.cpp',
        'step/ClockDelta.lean','step/ClockGap.lean','step/ClockKink.lean','step/CreditBand.lean']:
        content[k]=(v/k).read_bytes()
    for name,count in [('differences',36),('intervals',418)]:
        records={f.relative_to(w/name).as_posix():json.loads(f.read_bytes())for f in(w/name).glob('*/*.json')}
        assert len(records)==count
        content[name+'.json']=pack(records)
    for board in boards:
        base=v/'validation'/('rank1b'if board=='B'else'rank1')
        for k in ('observed.json','scores.json','robust.json','delta.json'):
            content[board+'/'+k]=(base/k).read_bytes()
        for prefix in ('Rank','RankDelta'):
            fn='step/'+prefix+board+'.lean'
            content[fn]=(v/fn).read_bytes()
    key='rank-results.json'
    with tempfile.TemporaryDirectory()as path:
        tmp=Path(path)
        for name,b in content.items():
            p=tmp/name;p.parent.mkdir(exist_ok=True,parents=True);p.write_bytes(b)
        cmd='from results import *;Path("rank-results.json").write_bytes(dump(derive(sys.argv[1])))'
        subprocess.run([sys.executable,'-BS','-c',cmd,boards],cwd=tmp,check=True)
        content[key]=(tmp/key).read_bytes()
    content['RESULTS.json']=pack({k:sha(b)for k,b in content.items()if k not in initial or k=='CHECKSUMS.json'})
    out.mkdir(parents=True,exist_ok=True)
    (out/key).write_bytes(content[key])
    out=out/'rank-results.zip'
    with ZipFile(out,'w')as f:
        for k,b in sorted(content.items()):f.writestr(ZipInfo(k),b,ZIP_DEFLATED,7)
    with ZipFile(out)as f:
        assert f.testzip()is None and all(f.read(k)==b for k,b in content.items())
    print('Packed',len(content),out.stat().st_size,sha(out.read_bytes()))
if __name__=='__main__':
    assert __debug__
    collect(Path(os.environ['VB']),Path(sys.argv[1]),Path('docs/virtual-b300/rank'),Path(__file__).resolve().parent,
        sys.argv[2],Path(sys.argv[3]))
