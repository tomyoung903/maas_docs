"""Bind complete reference evidence to the prior four-kernel proof archive."""
from pathlib import Path
import json,os,zipfile,sys,tempfile,hashlib
from io import BytesIO
src=Path(__file__).resolve().parent
vb=Path(os.environ['VB'])
sys.path.insert(0,str(vb/'step'))
from individual_complete import sha,digest,collect,blocks,FIELDS,certify
root=Path('docs/virtual-b300')
orig=(root/'delay-replay.zip').read_bytes()
assert sha(orig)=='61175256193e02b161ae8319cb016cc88918c1a4f41c400ae80a794c3fbf78cf'
directory=Path(sys.argv[1]);directory.mkdir(exist_ok=False)
base=Path('/tmp/vb300-state/lag');d=base/'independent1'
result=(d/'all.json').read_bytes()
groups=['base','exceptions','single']
assert json.loads(result)==certify(d,groups)
data={}
modules='Arbiter Blackwell Decode Control Fabric Flow ReturnPath Individual IndividualRun IndividualRows'.split()
with zipfile.ZipFile(BytesIO(orig))as z:
    parts=json.loads(z.read('SHA256.json'))
    for k in ['stage.txt','split_return.cpp','return_cross.cpp','lean-toolchain','individual_check.py','tick_rows.py']+[m+'.lean'for m in modules]+[k for k in parts if k.startswith('independent1/')and k.split('/')[-1].startswith(('extra','single','part'))]:
        data[k]=z.read(k)
        assert sha(data[k])==parts[k]
        if (base/k).is_file():assert data[k]==(base/k).read_bytes()
        elif (vb/'step'/k).is_file():assert data[k]==(vb/'step'/k).read_bytes()
        else:assert k=='lean-toolchain',k
data['individual_complete.py']=(vb/'step/individual_complete.py').read_bytes()
assert data['individual_complete.py']==(base/'individual_complete.py').read_bytes()
data['report.json']=result
data['verify.py']=(src/'rms_full_check.py').read_bytes()
data['README.md']=(src/'rms_full.md').read_bytes()
for k in groups:
    files=[x[-1]for x in blocks(d)if x[0]==k]
    s=collect(files)
    b=(','.join(FIELDS)+'\n'+''.join(','.join(map(str,s[i]))+'\n'for i in sorted(s))).encode()
    assert sha(b)==digest(s)
    data['native-'+k+'.csv']=b
data['manifest.json']=(json.dumps({k:sha(v)for k,v in data.items()},sort_keys=True,indent=1)+'\n').encode()
out=root/'rms-complete.zip'
with zipfile.ZipFile(out,'w')as z:
    for k,v in sorted(data.items()):z.writestr(zipfile.ZipInfo(k),v,zipfile.ZIP_DEFLATED,compresslevel=9)
with zipfile.ZipFile(out)as z:
    assert z.testzip()is None
    z.extractall(directory)
print(out,len(data),out.stat().st_size,sha(out.read_bytes()),flush=True)
