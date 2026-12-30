"""Package the public replay, measurements and interval data."""
import hashlib,json,sys,zipfile,statistics as stat,os
from pathlib import Path
def sha(b):return hashlib.sha256(b).hexdigest()
def read(p):return json.loads(p.read_bytes())
def dump(v):return (json.dumps(v,sort_keys=True,separators=(',',':'))+'\n').encode()
def main():
    src=Path(sys.argv[1]).resolve()
    out=Path(sys.argv[2]).resolve()
    home=Path(__file__).resolve().parent
    files={}
    def include(p,path=None):
        key=path or str(p.relative_to(src))
        body=p.read_bytes()
        assert key not in files or files[key]==body
        files[key]=body
    def tree(path):
        for p in sorted((src/path).rglob('*.json')):include(p)
    for k in ('cache202','paired202'):
        p=src/'frozen'/k/'manifest.json'
        include(p)
        m=read(p)
        for key in m['assets']:include(src/'frozen/mla1'/key)
        for key in m['code']:include(src/key)
    for folder in ('frozen/mla202','validation/mlaRegion'):tree(folder)
    for name in 'LRUStack DecodeEnvelope DirtyStack DirtyAllowance DirtyGroup StoreGuard VisibleGates FillBound DecodeWindow Atlas MlaRefusal'.split():
        include(src/'step'/(name+'.lean'))
    for name in 'mla_collect mla_deadlines mla_window atlas_data atlas_bundle mla_combine mla_region mla_decision_edges mla_edge check_atlas'.split():
        include(src/(name+'.py'))
    for key in 'mla_envelope.cpp write_guard.cpp decode_prefix.cpp confirm_pieces.inc'.split():include(src/'step'/key)
    seed=src/'validation/visibility'
    for pattern in ('*.tsv','*.full','*.json'):
        for f in seed.glob(pattern):include(f)
    for f in ('sizes.json','groups.bin.xz','groups.txt.xz'):include(seed/'export'/f,'validation/visibility/'+f)
    include(home/'decode_window.py','verify.py')
    include(home/'decode_window.md','README.md')
    body=src/'validation/retrospective/samples.json'
    assert sha(body.read_bytes())=='6ce6118e6c76fb920e6435f7beaf5c2a0416ac210dfee49f29d36618c76d8577'
    measured=read(body)
    data=read(src/'frozen/mla202/predictions.json')
    assert len(data)==202
    records={k:measured['rows'][k]for k in data}
    files['validation/retrospective/samples.json']=dump(dict(rows=records,archive=sha(body.read_bytes())))
    checks={p:sha(b)for p,b in files.items()}
    files['CHECKSUMS.json']=dump(checks)
    out.mkdir(parents=True,exist_ok=True)
    target=out/'capacity-replay.zip'
    with zipfile.ZipFile(target,'w',compression=zipfile.ZIP_DEFLATED,compresslevel=7)as z:
        for name,blob in sorted(files.items()):
            info=zipfile.ZipInfo(name,date_time=(2026,12,30,0,0,0))
            info.external_attr=0o644<<16
            z.writestr(info,blob,zipfile.ZIP_DEFLATED,7)
    with zipfile.ZipFile(target)as z:
        assert z.testzip()is None and all(z.read(f)==b for f,b in files.items())
    print(len(files),target.name,target.stat().st_size,sha(target.read_bytes()),flush=True)
    rows=[]
    info=read(src/'validation/mlaRegion/intervals.json')
    for key,q in data.items():
        b,t=q['b'],q['t']
        z=q['results'];head=z['cache']['head'];a=z['cache']['cache'];u=info[key]
        vals=records[key]['samples']
        rows.append([b,t,u['low'],u['high'],head[0],head[1],z['local']['head'][1],z['stream']['head'][1],a[12],
          min(vals),stat.median(vals),max(vals),len(vals),a[9],len(u['cover']),a[3],a[4],a[10]])
    assert len(set(tuple(r[:2])for r in rows))==len(rows)and all(r[5]<r[9]for r in rows)
    small=dict(rows=sorted(rows),fields='batch length low high ticks ns local stream flush min median max samples evictions pieces fetch evictedDirty retainedDirty'.split())
    (out/'window.json').write_bytes(dump(small))
    print('cases',len(rows),'trials',sum(r[12]for r in rows),'bounds',max(r[2]for r in rows),min(r[3]for r in rows))
if __name__=='__main__':main()
