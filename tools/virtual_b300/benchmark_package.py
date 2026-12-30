from pathlib import Path
from zipfile import ZipFile,ZIP_DEFLATED,ZipInfo
import sys,hashlib,json
root,site=map(Path,sys.argv[1:])
tool=Path(__file__).resolve().parent
target=site/'benchmarks'
target.mkdir(exist_ok=True)
f=root/'frozen/operator1'
files={k:(f/k).read_bytes()for k in ['forecasts.json','hold-plan.json','seal.json','prior.json','programs.json']}
for k in ['seal.json','forecasts.json']:(target/k).write_bytes(files[k])
for k in ['Blackwell.lean','Decode.lean','Arbiter.lean','Control.lean','Fabric.lean','FabRun.lean','lean-toolchain']:
    files[k]=(root/'step'/k).read_bytes()
files['hold_sim.py']=(root/'hold_sim.py').read_bytes()
files['check.py']=(tool/'benchmark_check.py').read_bytes()
files['README.md']=(tool/'benchmark_readme.md').read_bytes()
name=target/'predictions.zip'
with ZipFile(name,'w')as z:
    for k,b in sorted(files.items()):
        z.writestr(ZipInfo(k,date_time=(2026,12,30,9,38,8)),b,compress_type=ZIP_DEFLATED)
with ZipFile(name)as z:assert z.testzip()is None
print(name,len(files),len(name.read_bytes()),hashlib.sha256(name.read_bytes()).hexdigest())
