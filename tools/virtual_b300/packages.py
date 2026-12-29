"""Rebuild downloadable, deterministic public archives from a reviewed CPU kit and evidence directory."""
from pathlib import Path
import csv, hashlib, io, json, os, re, sys, zipfile
WEB=Path(__file__).resolve().parents[2]/'docs/virtual-b300'
KIT=Path(sys.argv[1])
ROOT=Path(sys.argv[2])
CPU='''README.md Run-VirtualB300.ps1 after_traffic.py check_extra.py check_kit.py
clusters.json cohort.json cohort.py design.py dispatch.py examples/rank-pairs.json extended_compile.py
extra_templates.json forecast.py forecast_examples.json hardware.json history.json history_model.py
launch_library.json machine.py memory.py memory_design.py memory_surface.json model.py policy.py
predict2.py rank_model.py rank_rates.json rates.json shape_compile.py surface_design.py
surface_forecasts.json surface_model.py test_domain.py vb300.py'''.split()
LEAN='''VirtualB300 MinimalState Cyclic Closed KernelTests ServiceLimits MeasuredService SharpService
BitBands BitEvidence RankBoundary Menus MeasuredMenus HistoryBound HistoryPairs'''.split()
TABLES='''blockstudy cpu-blockstudy contests contest-candidates bits4 bucket4 historyblind
history-contrast blind2 anchors'''.split()
def sha(x):return hashlib.sha256(x).hexdigest()
def js(x):return (json.dumps(x,sort_keys=True,indent=2)+'\n').encode()
def make(files,name):
    digests={k:sha(v)for k,v in files.items()}
    files['CHECKSUMS.json']=js(digests)
    path=WEB/name
    with zipfile.ZipFile(path,'w') as z:
        for file,data in sorted(files.items()):
            text=data.decode()
            if re.search(r'(?i)(?:/home/|/mnt/|/sandbox/|[a-z]:\\users\\|localhost|kubeconfig|bearer\s+|BEGIN [A-Z ]*PRIVATE KEY|https?://(?!github\.com/))',text):
                raise ValueError(file)
            info=zipfile.ZipInfo(file,(2026,12,29,0,0,0))
            info.external_attr=0o100644<<16
            z.writestr(info,data,compress_type=zipfile.ZIP_DEFLATED,compresslevel=9)
    print(name,len(files),path.stat().st_size,sha(path.read_bytes()))
files={k:(KIT/k).read_bytes() for k in CPU}
hw=json.loads(files['hardware.json'])
for k in ['board','source_sha256']:hw.pop(k,None)
files['hardware.json']=js(hw)
prof=json.loads(files['memory_surface.json'])
prof['source']={}
files['memory_surface.json']=(json.dumps(prof,separators=(',',':'))+'\n').encode()
files['README.md']=files['README.md'].replace(
    b'The primary operator definitions and full raw data are in the separate reproducibility archive.',
    b'The evidence archive includes evaluation tables and the Lean certificates for selected claims.')
make(files,'virtual-b300.zip')
files={k+'.lean':(ROOT/(k+'.lean')).read_bytes() for k in LEAN}
for n in TABLES:
    with (ROOT/'results'/(n+'.csv')).open(newline='') as f:
        r=csv.DictReader(f)
        buf=io.StringIO()
        w=csv.DictWriter(buf,fieldnames=[k for k in r.fieldnames if k!='key'],extrasaction='ignore',lineterminator='\n')
        w.writeheader()
        w.writerows(r)
        files['tables/'+n+'.csv']=buf.getvalue().encode()
files['tables/paired-codebook.json']=(ROOT/'results/paired-codebook.json').read_bytes()
files['lean-toolchain']=b'leanprover/lean4:v4.37.1\n'
files['verify.py']=('''"""Run with Lean 4.37.1 available on the path and Python 3.12."""
from pathlib import Path
import os,hashlib,json,subprocess,tempfile
root=Path(__file__).resolve().parent
os.chdir(root)
for file,digest in json.loads(Path('CHECKSUMS.json').read_text()).items():
    if hashlib.sha256(Path(file).read_bytes()).hexdigest()!=digest:
        raise ValueError(file)
with tempfile.TemporaryDirectory() as dest:
    env=dict(os.environ,LEAN_PATH=dest)
    for name in '''+repr(LEAN)+''':
        print(name,flush=True)
        subprocess.run(['lean','-o',str(Path(dest)/(name+'.olean')),name+'.lean'],env=env,check=True)
print('All modules checked.')
''').encode()
files['README.md']=Path(__file__).with_name('evidence.md').read_bytes()
make(files,'evidence.zip')
