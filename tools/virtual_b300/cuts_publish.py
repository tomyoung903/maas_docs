"""Build a deterministic archive of the frozen control-field Tensor Memory test."""
from pathlib import Path
import hashlib,json,os,subprocess,tempfile,sys,zipfile
sha=lambda b:hashlib.sha256(b).hexdigest()
base=Path(os.environ['VB'])/'frozen'/'cuts1'
target=Path('docs/virtual-b300/decode/cuts-predictions.zip')
seal=(base/'seal.json').read_bytes()
assert sha(seal)=='bb71380913282222d43c56d171c2b1250aea3b9168b985eac2bc8ba746a0864e'
m=json.loads(seal)
with zipfile.ZipFile(target,'w')as z:
    for k,v in sorted(dict(m['content'],**{'seal.json':sha(seal)}).items()):
        assert Path(k).name==k
        b=(base/k).read_bytes()
        assert sha(b)==v,k
        z.writestr(zipfile.ZipInfo(k),b,zipfile.ZIP_DEFLATED,compresslevel=9)
with zipfile.ZipFile(target)as z, tempfile.TemporaryDirectory()as path:
    assert z.testzip()is None
    z.extractall(path)
    subprocess.run([sys.executable,'-BSu','cuts_verify.py',*sys.argv[1:]],cwd=path,check=True)
print(target,target.stat().st_size,sha(target.read_bytes()))
pairs=[106,1,2,115,116,123,124]
rows=json.loads((base/'reference.json').read_bytes())['loops']
export={'seal':sha(seal),'archive':sha(target.read_bytes()),'items':{
  i:{'pc':rows[str(i)]['code'][0][0],'span':rows[str(i)]['span'],
      'words':[c[2]for c in rows[str(i)]['code']]}for i in pairs}}
dest=target.parent.parent/'readers'
dest.mkdir(exist_ok=True)
(dest/'control.json').write_text(json.dumps(export,sort_keys=True,separators=(',',':'))+'\n')
