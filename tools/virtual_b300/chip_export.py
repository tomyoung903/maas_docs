"""Public abstract launch programs. No cluster logs, machine IDs, raw code or symbols."""
import csv,json,hashlib,statistics,zipfile,sys,shutil
from pathlib import Path
from collections import Counter
VB=Path(sys.argv[1])
WEB=Path(__file__).resolve().parents[2]/'docs'/'virtual-b300'
sys.path.insert(0,str(VB))
import dataset as db
from program_ir import static
z1=VB/'frozen/fabric1'
z2=VB/'frozen/fabric2'
def dump(obj):return (json.dumps(obj,separators=(',',':'),sort_keys=True)+'\n').encode()
def labels():
    main=json.loads((z2/'mapping.json').read_text())
    previous=json.loads((z1/'mapping.json').read_text())
    with (VB/'validation/fabric2/score.csv').open()as file:
        scores={int(x['case']):x for x in csv.DictReader(file)}
    samples={}
    for label in ('foundation','width4','edges4','blind2'):
        [p]=db.log_files(label)
        committed=db.parse_run(p,'4')
        good={x['key']for x in committed}
        for x in db.read_log(p):
            if x['kind']=='isolated'and x['ng']==1:
                assert x['key'] in good
                samples[p.parent.name,x['key']]=[round(r[2]*1000,5)for r in sorted(x['graph'],key=lambda t:t[1])[x['discard']:]]
    data=[]
    nodes=static()['cases']
    assert nodes[60]['nodes'][0]['sig']==nodes[61]['nodes'][0]['sig']
    for m,o in zip(main,previous,strict=True):
        k=m['case']
        assert k==o['case']
        x=scores[k]
        values=samples[x['run'],x['key']]
        assert len(values)==int(x['samples'])
        assert abs(statistics.median(values)-float(x['measured_ns']))<1e-4
        data.append(dict(op=x['op'],t=int(x['t']),d=int(x['d']),regular='regular'in x['paths'],
            primary=x['primary']=='True',traffic=m['traffic'],samples=values))
    assert len(data)==30
    return data
def make():
    files={}
    for d,src in [('flat',z1),('sector',z2)]:
        for p in ['launch.txt','fabric.csv']:
            files[d+'/'+p]=(src/p).read_bytes()
            if p=='launch.txt':(WEB/('chip-'+d+'.txt')).write_bytes(files[d+'/'+p])
    for p in ['space0.txt','space1.txt']:
        files[p]=(z2/p).read_bytes()
    assert (z2/'space0.out').read_bytes()==(z2/'space1.out').read_bytes()
    files['packets.txt']=(z2/'space0.out').read_bytes()
    data=labels()
    files['activity.json']=dump(data)
    (WEB/'chip-activity.json').write_bytes(files['activity.json'])
    print('samples',sum(len(x['samples'])for x in data),'ops',len({x['op']for x in data}))
    for m in 'Arbiter Blackwell Decode Control Fabric FabRun Conserve Falsify Scalar Route Reciprocal Sector SectorRun'.split():
        files[m+'.lean']=(VB/'step'/(m+'.lean')).read_bytes()
    for p in ['lean-toolchain','fabric_cross.py','chip_replay.py']:
        files[p]=(VB/'step'/p).read_bytes()
    files['README.md']=(VB/'step'/'CHIP.md').read_bytes()
    files['SHA256.json']=dump({k:hashlib.sha256(v).hexdigest()for k,v in files.items()})
    with zipfile.ZipFile(WEB/'whole-chip.zip','w')as f:
        for p,v in files.items():
            assert not any(w in v for w in (b'kubeconfig',b'/home/',b'C:\\',b'worker-',b'GPU-',b'pod='))
            f.writestr(zipfile.ZipInfo(p,date_time=(2026,12,29,0,0,0)),v,compress_type=zipfile.ZIP_DEFLATED,compresslevel=9)
    print('pack',len(files),hashlib.sha256((WEB/'whole-chip.zip').read_bytes()).hexdigest())
if __name__=='__main__':make()
