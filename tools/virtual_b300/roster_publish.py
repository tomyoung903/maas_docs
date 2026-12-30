"""Publish the two-trace decoder, replay and sanitized first-pass records."""
import base64,hashlib,json,os,sys,struct,zipfile,zlib
from pathlib import Path
vb=Path(os.environ['VB'])
sys.path.insert(0,str(vb))
import dataset as db
from roster_input import ingest,recover
from roster_facts import build
from roster_evidence import certificate

def sha(b):return hashlib.sha256(b).hexdigest()
def fmt(p):return (json.dumps(p,sort_keys=True,separators=(',',':'))+'\n').encode()
def dataonly(r):return {k:r[k]for k in ('sha','values','i','j')}
def original():
    a,b=ingest()
    [f]=db.log_files('markers1')
    rs=db.read_log(f)
    meta=db.verify_inputs(f)
    queries=[r for r in rs if r['kind']=='placement_ask']
    parts=[]
    for k in (0,1):
        [i]=[r['i']for r in queries if r['config']==[148,1,k,k,128,184320]]
        [rec]=[r for r in rs if r['kind']=='placement'and r['i']==i and r['j']==0]
        parts.append(dataonly(rec))
    return dict(ordinary=a,explicit=b,records=parts,binary=meta['source']['layout.cubin'])
def add(src,filenames):
    for k in filenames:files[Path(k).name]=(src/k).read_bytes()
web=Path('docs/virtual-b300/scheduling')
web.mkdir(exist_ok=True)
src=Path(__file__).resolve().parent
inp=original()
files={'inputs.json':fmt(inp),'lean-toolchain':b'leanprover/lean4:v4.37.1\n'}
add(vb/'step',['Placement.lean','Roster.lean','TwoProbe.lean','RosterFacts.lean'])
add(vb,['layout.cu','frozen/partial1/partial-plan.json'])
for k in ('roster_facts','roster_evidence'):
    files[k+'.py']=((vb/(k+'.py')).read_text().split("if __name__=='__main__'")[0].rstrip()+'\n').encode()
files['replay.py']=(src/'roster_replay.py').read_bytes()
files['README.md']=(src/'roster_replay.md').read_bytes()
assert files['RosterFacts.lean']==build(inp['ordinary'],inp['explicit']).encode()
p=json.loads(files['partial-plan.json'])
assert p['groups']==recover(inp['ordinary'],inp['explicit'])
assert p['hashes']['layout.cubin']==inp['binary']
plansha=sha(files['partial-plan.json'])
payload=dict(ordinary=inp['ordinary'],explicit=inp['explicit'],plan=plansha,observations={})
for label in sys.argv[1:]:
    [f]=db.log_files(label)
    meta=db.verify_inputs(f)
    raw=db.read_log(f)
    [card]=[r['device']for r in raw if r['kind']=='device']
    board={db.BOARDS['4']:'A',db.BOARDS['5']:'B'}[card]
    assert board not in payload['observations']
    assert meta['source']['partial-plan.json']==plansha
    assert all(meta['source'][k]==p['hashes'][k]for k in p['in_pod'])
    assert not any(r['kind']=='placement_error'for r in raw)
    assert [r['sha']for r in raw if r['kind']=='placement_plan']==[plansha]
    records=[dataonly(r)for r in raw if r['kind']=='placement']
    folder='primary'if board=='A'else'pilot'
    audit=json.loads((vb/'validation/partial1'/folder/(f.parent.name+'.json')).read_bytes())
    assert len(audit['rows'])==len(records)==836
    out=[]
    for v,r in zip(audit['rows'],records,strict=True):
        assert (v['index'],v['trial'])==(r['i'],r['j'])
        n,_,k,*_=p['configs'][r['i']]
        block=zlib.decompress(base64.b64decode(r['values'],validate=True))
        assert sha(block)==r['sha']
        assert [z[0]for z in struct.iter_unpack('<6I',block)]==v['observed']
        out.append([k,n,r['j'],v['observed']])
    files['validation/'+board+'.json']=fmt(records)
    files['validation/'+board+'-labels.json']=fmt(out)
    if board=='A':
        files['validation/GridReadings.lean']=certificate(audit['rows']).encode()
        assert files['validation/GridReadings.lean']==(vb/'step/GridReadings.lean').read_bytes()
    payload['observations'][board]=out
assert 'A'in payload['observations']
from score_marker import load
from contextlib import chdir
with chdir(vb):earlier,card,_,unpack=load('markers1')
assert card=='4'
history=[]
for i,(_,_,n)in enumerate(earlier['cases']):
    for j in range(earlier['loops']):
        history.append([i,j,n,[r[0]for r in unpack(i,j)[:148]]])
files['validation/prior.json']=fmt(history)
files['validation/boards.json']=fmt(sorted(payload['observations']))
for root in ('','validation/'):
    files[root+'SHA256.json']=fmt({k:sha(v)for k,v in files.items()if (k.startswith('validation/'))==bool(root)})
name=web/'placement.zip'
with zipfile.ZipFile(name,'w',zipfile.ZIP_DEFLATED)as z:
    for k,v in sorted(files.items()):
        z.writestr(zipfile.ZipInfo(k),v,compress_type=zipfile.ZIP_DEFLATED,compresslevel=9)
with zipfile.ZipFile(name)as z:assert z.testzip()is None
(web/'grids.json').write_bytes(fmt(payload))
print(name,name.stat().st_size,len(files),sha(name.read_bytes()),sha(fmt(payload)))
