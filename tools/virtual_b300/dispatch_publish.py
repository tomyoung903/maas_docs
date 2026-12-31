"""Collect the locked launch records, formal claims and second experiment design."""
from pathlib import Path
from zipfile import ZipFile,ZIP_DEFLATED,ZipInfo
import os,sys,tempfile
import dispatch_audit as a
from dispatch_audit import sha,read,pack
root=Path(os.environ['VB'])
src=Path(__file__).resolve().parent
def main(out,boards,kit,readings):
    assert boards in ('A','B','AB')
    assert kit.name=='capacity-designs.zip'and readings.name=='capacity-results.zip'
    fl={'audit.py':(src/'dispatch_audit.py').read_bytes(),'README.md':(src/'dispatch_notes.md').read_bytes()}
    names=('Dilation','DilationChoice','BlockLimits','DispatchGap','DispatchThreshold','DispatchNoise')
    for f in names:fl[f+'.lean']=(root/'step'/(f+'.lean')).read_bytes()
    for n in ['inspect_fill','fill_three','fill_certificate']:fl[n+'.py']=(root/(n+'.py')).read_bytes()
    sub=root/'frozen/dilation1';seal=read(sub/'seal.json')
    assert sha((sub/'seal.json').read_bytes())=='dac57680d35c518bd292f5dfc4f0ea16fd0751bb21f625e9b3a1bfbe726b0e5a'
    for name,h in seal['content'].items():
        v=(sub/name).read_bytes()
        assert sha(v)==h and (not name.endswith('.lean')or name.startswith(('Dispatch','Block','Dilation')))
        fl['intervention/'+name]=v
    fl['intervention/seal.json']=(sub/'seal.json').read_bytes()
    old=Path.cwd()
    with tempfile.TemporaryDirectory()as temp:
        try:
            work=Path(temp);a.files(work,kit,readings)
            sys.path.insert(0,str(root));os.chdir(work)
            fl.update(a.project(boards))
        finally:os.chdir(old)
    hashes={k:sha(b)for k,b in fl.items()}
    fl['release.json']=pack(dict(boards=boards,designs=sha(kit.read_bytes()),records=sha(readings.read_bytes()),hashes=hashes))
    out.mkdir(exist_ok=True,parents=True)
    dst=out/'dispatch.zip'
    with ZipFile(dst,'w')as z:
        for name,d in sorted(fl.items()):
            assert d.decode().encode()==d
            z.writestr(ZipInfo(name),d,ZIP_DEFLATED,9)
            if name.startswith('Fill')and name.endswith('.json'):
                (out/name).write_bytes(d);print(name,len(d),sha(d))
    with ZipFile(dst)as z:
        assert len(z.infolist())==len(fl)
        for name,b in fl.items():assert z.read(name)==b
    print(dst.name,len(fl),dst.stat().st_size,sha(dst.read_bytes()))
if __name__=='__main__':main(Path(sys.argv[1]).resolve(),sys.argv[2],Path(sys.argv[3]).resolve(),Path(sys.argv[4]).resolve())
