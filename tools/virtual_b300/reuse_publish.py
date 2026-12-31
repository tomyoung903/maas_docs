"""Publish the verified repeat-time bounds and self-contained proof replay."""
from pathlib import Path
import hashlib,io,json,os,sys,zipfile
def seal(b):return hashlib.sha256(b).hexdigest()
def build(d,src):
    d=Path(d).resolve();src=Path(src).resolve()
    sys.path.insert(0,str(src))
    from check import compute
    d.mkdir(exist_ok=True,parents=True)
    source=src/'decode-results.zip'
    assert source.read_bytes()==(d.parent/'decode/decode-results.zip').read_bytes()
    data=compute(source)
    dump=lambda z:(json.dumps(z,sort_keys=True,separators=(',',':'))+'\n').encode()
    files={f:(src/f).read_bytes()for f in ('README.md','check.py','reuse_cut.py','reuse_cut_claims.py','decode-results.zip',
      'ReuseCut.lean','ReuseNet.lean','ReuseVerify.lean','ReuseARange.lean','ReuseAMedian.lean','ReuseBRange.lean','ReuseBMedian.lean')}
    files['reuse.json']=dump(data)
    files['lean-toolchain']=b'leanprover/lean4:v4.37.1\n'
    files['SHA256.json']=dump({f:seal(data)for f,data in files.items()})
    buf=io.BytesIO()
    with zipfile.ZipFile(buf,'w')as a:
        for fn,b in sorted(files.items()):
            f=zipfile.ZipInfo(fn,date_time=(2026,12,31,0,0,0));f.external_attr=0o100644<<16
            a.writestr(f,b,compress_type=zipfile.ZIP_DEFLATED,compresslevel=9)
    for f,b in [('reuse.json',files['reuse.json']),('reuse-proof.zip',buf.getvalue())]:
        (d/f).write_bytes(b)
        print(f,len(b),seal(b))
if __name__=='__main__':build(*sys.argv[1:])
