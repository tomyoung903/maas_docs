"""Package the typed interpreter separately from the older timing study."""
from pathlib import Path
import csv,itertools,statistics,sys,zipfile,json,hashlib
WWW=Path(__file__).resolve().parents[2]/'docs'/'virtual-b300'
modules='Warp Tile LoadBound Sharing Shortest Emit Demo Blackwell Decode Audit Compare Timing PrintEight Eight CheckEight Threshold VerifiedEight Joint JointCheck JointThreshold JointWeb Web Reject Arbiter Legal Control Weave Envelope PackCtrl EightSlots Winner OrderCheck Weaken Prefix Stitch Starters SharpPort Rebind Scalar Route TileBranch PortWeb FlightMain'.split()
names=[n+'.lean'for n in modules]+['README.md','replay.py','lean-toolchain','geometry.ptx','probe.ptx','division.ptx','evidence/add.control']+['evidence/'+n for n in ['warp.ptx','warp.sass','audit.csv','delays.csv','samples.csv']]
def pack(root):
    files={n:(root/n).read_bytes()for n in names}
    obj={name:hashlib.sha256(b).hexdigest()for name,b in files.items()}
    files['SHA256.json']=json.dumps(obj,sort_keys=True,indent=1).encode()+b'\n'
    with zipfile.ZipFile(WWW/'lean-b300.zip','w')as z:
        for n,b in files.items():
            if any(t in b for t in [b'/home/',b'C:\\',b'kubeconfig',b'/sandbox',b'pod=']):raise ValueError(n)
            z.writestr(zipfile.ZipInfo(n,date_time=(2026,12,29,0,0,0)),b,compress_type=zipfile.ZIP_DEFLATED,compresslevel=9)
    print('pack',len(files),hashlib.sha256((WWW/'lean-b300.zip').read_bytes()).hexdigest())
def export(src):
    import re
    ports={}
    for line in (src/'ports.txt').read_text().splitlines():
        parts=line.split('|')
        if parts[0] in ('H','P'):
            assert parts[1]not in ports
            ports[parts[1]]=list(map(int,parts[2].split(',')))
    assert set(ports)=={'4','5','6','reuse','reload'}
    (WWW/'ports.json').write_text(json.dumps(ports,separators=(',',':'))+'\n')
    oracle=src/'web.txt'
    body=(src/'warp.sass').read_text()
    units=re.split(r'Function :\s+(\w+)',body)
    defs={}
    for name,code in zip(units[1::2],units[2::2]):
        ins=[v.strip()for v in re.findall(r'/\*[a-f0-9]+\*/ *(.+?) *;',code)]
        defs[name]={'isa':[],'sass':ins[:ins.index('EXIT')+1]}
    for line in oracle.read_text().splitlines():
        kind,name,*a=line.split('|')
        if kind=='I':defs[name]['isa'].append(a[0])
        else:assert kind=='S'
    assert len(defs)==18 and sum(len(v['isa'])+len(v['sass'])for v in defs.values())==4408
    (WWW/'instructions.json').write_text(json.dumps(defs,separators=(',',':'),sort_keys=True)+'\n')
    with (src/'samples.csv').open()as f:samples=list(csv.DictReader(f))
    table={}
    for x in samples:
        key=tuple(int(x[k])for k in ['k','tiles','threads'])
        table.setdefault(key,[]).append(x)
    rows=[]
    for key,s in sorted(table.items()):
        assert len(s)==24
        rows.append([*key,*[round(statistics.median(float(x[k])for x in s),6)for k in ['reload','reuse','one']]])
    assert len(rows)==60 and sum(1 for x in rows if x[3]>1.03*x[4])==48
    (WWW/'comparisons.json').write_text(json.dumps(rows,separators=(',',':'))+'\n')
if __name__=='__main__':
    if sys.argv[1]=='pack':pack(Path(sys.argv[2]))
    elif sys.argv[1]=='export':export(Path(sys.argv[2]))
    else:raise SystemExit("use pack LEAN-DIRECTORY or export VERIFIED-DIRECTORY")
