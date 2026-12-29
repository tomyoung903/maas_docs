"""Build public data from sealed full-wave tables and a separate set of GPU samples."""
import csv,json,hashlib,statistics as st,zipfile,sys
from pathlib import Path
VB=Path(sys.argv[1])
sys.path[:0]=[str(VB),str(VB/'step')]
WEB=Path(__file__).resolve().parents[2]/'docs'/'virtual-b300'
import dataset as db
from grid import digest
from score_grid import TAGS,verify,collect
from grid_replay import score,freshscore
from score_prospect import results
src=VB/'frozen/grid1'
def dump(x):return (json.dumps(x,sort_keys=True,separators=(',',':'))+'\n').encode()
def observed(t,rows=None,tags=TAGS):
    if rows is None:rows=collect(t)
    lookup={}
    for j,tag in enumerate(tags):
        [file]=db.log_files(tag)
        for x in db.read_log(file):
            if x['kind']=='isolated' and x['ng']==1:
                vals=[r[2]*1000 for r in sorted(x['graph'],key=lambda u:u[1])[x['discard']:]]
                assert all(abs(x-round(x))<0.0001 for x in vals)
                lookup[file.parent.name,x['key']]=(j,list(map(round,vals)))
    out=[]
    for r in rows:
        j,vs=lookup[r['run'],r['key']]
        assert len(vs)==r['samples']and st.median(vs)==r['median']
        assert t.spec[r['program']]['sig'] and r['op']==['at_add','at_gelu','at_mul','at_tanhgelu'][r['program']]
        out.append(dict(i=r['program'],t=r['t'],d=r['d'],n=r['tiles'],run=j,samples=vs))
    return out
def build():
    table=verify(src)
    anon=[{k:v for k,v in spec.items() if k!='sig'} for spec in table.spec]
    web=dict(clock=table.clock,sm=table.sm,bus=table.width,mem=table.mclk,spec=anon,ticks=table.data)
    (WEB/'grid-ticks.json').write_bytes(dump(web))
    files={'tables/cohort.json':dump(anon)}
    for name in ['hardware.txt']+[str(i)+'.'+ext for ext in ['txt','csv']for i in range(4)]:
        files['tables/'+name]=(src/name).read_bytes()
    for name in 'Arbiter Blackwell Decode Control Fabric FabRun Conserve Scalar Route Reciprocal Payload TileBranch Slot Grid ResetLimit Prospective'.split():
        p=name+'.lean'
        files[p]=(VB/'step'/p).read_bytes()
    for p in ['lean-toolchain','grid.py','grid_replay.py','fabric_cross.py']:
        files[p]=(VB/'step'/p).read_bytes()
    for p in files:
        old=src/'src/step'/p
        if old.exists():assert files[p]==old.read_bytes()
    files['README.md']=(VB/'step/GRID.md').read_bytes()
    labels=observed(table)
    files['activity.json']=dump(labels)
    (WEB/'grid-activity.json').write_bytes(files['activity.json'])
    score(table,WEB/'grid-activity.json')
    files['predictions.json']=(VB/'frozen/prospect1/outputs.json').read_bytes()
    files['commitment.json']=(VB/'frozen/prospect1/seal.json').read_bytes()
    files['fresh.json']=dump(observed(table,results(),['prospect1']))
    (WEB/'grid-fresh.json').write_bytes(files['fresh.json'])
    freshscore(table,WEB/'grid-fresh.json',VB/'frozen/prospect1/outputs.json')
    files['SHA256.json']=dump({k:digest(v)for k,v in files.items()})
    archive=WEB/'full-grid.zip'
    with zipfile.ZipFile(archive,'w')as f:
        for name,body in files.items():
            assert not any(token in body for token in (b'kubeconfig',b'/home/',b'C:\\',b'worker-',b'GPU-',b'pod=',b'_ZN',b'fa34fcdc'))
            f.writestr(zipfile.ZipInfo(name,date_time=(2026,12,29,0,0,0)),body,compress_type=zipfile.ZIP_DEFLATED,compresslevel=9)
    print(len(files),'files',archive.stat().st_size,'bytes',digest(archive.read_bytes()))
if __name__=='__main__':build()
