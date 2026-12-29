"""Reproduce the 49-launch public archive from frozen anonymous inputs."""
import csv,json,hashlib,statistics,zipfile,sys
from pathlib import Path
VB=Path(sys.argv[1])
WEB=Path(__file__).resolve().parents[2]/'docs'/'virtual-b300'
sys.path.insert(0,str(VB))
import dataset as db
def dump(obj):return (json.dumps(obj,sort_keys=True,separators=(',',':'))+'\n').encode()
def sha(b):return hashlib.sha256(b).hexdigest()
def samples():
    runs={}
    for name in ['foundation','width4','edges4','blind2']:
        [p]=db.log_files(name)
        keys={x['key']for x in db.parse_run(p,'4')}
        for r in db.read_log(p):
            if r['kind']!='isolated'or r['ng']!=1:continue
            assert r['key']in keys and (p.parent.name,r['key'])not in runs
            runs[p.parent.name,r['key']]=[round(x[2]*1000,5)for x in sorted(r['graph'],key=lambda x:x[1])[r['discard']:]]
    return runs
def bundle(name,files):
    files['SHA256.json']=dump({k:sha(v)for k,v in files.items()})
    with zipfile.ZipFile(WEB/name,'w')as z:
        for path,blob in sorted(files.items()):
            for bad in (b'kubeconfig',b'/home/',b'C:\\',b'/mnt/',b'worker-',b'GPU-',b'pod=',b'17047275b7aa',b'48fa9aa8d0e7',b'_ZN',b'namespace=',b'20261229-',b'http://'):
                assert bad not in blob,(path,bad)
            assert '..'not in path and not path.startswith('/')
            z.writestr(zipfile.ZipInfo(path,date_time=(2026,12,29,0,0,0)),blob,compress_type=zipfile.ZIP_DEFLATED,compresslevel=9)
    print(name,len(files),sha((WEB/name).read_bytes()))
def make():
    files={}
    observed=samples()
    for tag,label in [('joint1','joint'),('joint1-alt','alt')]:
        f=VB/'frozen'/tag
        v=VB/'validation'/tag
        h=json.loads((f/'seal.json').read_bytes())['sha256']
        for k in ['launch.txt','fabric.csv','space0.txt','space1.txt','bounds0.txt','bounds1.txt','space0.out','space1.out','mapping.json','domains.json']:
            b=(f/k).read_bytes()
            assert sha(b)==h[k]
            if not k.endswith(('.out','.json')):files[label+'/'+k]=b
        assert (f/'space0.out').read_bytes()==(f/'space1.out').read_bytes()
        files[label+'/packets.txt']=(f/'space0.out').read_bytes()
        audit=json.loads((v/'footprint-check.json').read_bytes())
        files[label+'/footprint.csv']=(v/'footprint.csv').read_bytes()
        assert sha(files[label+'/footprint.csv'])==audit['footprint.csv']
        for k,x in audit.items():
            if k.startswith('step/'):assert sha((VB/k).read_bytes())==x
        table={int(x['case']):x for x in csv.DictReader((v/'score.csv').read_text().splitlines())}
        domains=json.loads((f/'domains.json').read_bytes())
        records=[]
        for m,r in zip(json.loads((f/'mapping.json').read_bytes()),csv.DictReader((v/'footprint.csv').read_text().splitlines()),strict=True):
            i=m['case'];x=table[i]
            assert i==int(r['case'])
            values=observed[x['run'],x['key']]
            assert len(values)==int(x['samples']) and abs(statistics.median(values)-float(x['measured_ns']))<1e-4
            records.append(dict(case=i,op=x['op'],t=int(x['t']),d=int(x['d']),samples=values,primary=x['primary']=='True',
                regular='regular'in x['paths'],traffic=m['traffic'],split=m['split'],footprint={k:int(y)for k,y in r.items()},
                conditions=sorted({c[0]for c in domains.get(str(i),[])}),synthetic=bool(m.get('synthetic_read',False))))
        assert len(records)==(49 if label=='joint'else 2)
        files[label+'/activity.json']=dump(records)
        (WEB/('chip-'+label+'.txt')).write_bytes(files[label+'/launch.txt'])
        (WEB/('chip-'+label+'.json')).write_bytes(files[label+'/activity.json'])
        print(label,len(records),sum(len(x['samples'])for x in records),len({x['op']for x in records}))
    step=VB/'step'
    for m in 'Arbiter Blackwell Decode Control Fabric FabRun Conserve Falsify Scalar Route Reciprocal Payload Sector SectorRun Slot HalfLiteral Exponent Groups Bounds BoundsRun'.split():
        files[m+'.lean']=(step/(m+'.lean')).read_bytes()
    for k in ['lean-toolchain','fabric_cross.py','joint_replay.py']:files[k]=(step/k).read_bytes()
    files['README.md']=(step/'JOINT.md').read_bytes()
    bundle('joint-replay.zip',files)
if __name__=='__main__':make()
