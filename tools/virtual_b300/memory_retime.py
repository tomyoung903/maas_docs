"""Run the counterfactual clock on the three inputs where extra reads coincided with earlier completion."""
import os,json,hashlib,tempfile,subprocess,sys
from pathlib import Path
import pressure_retime
if not __debug__:raise SystemExit('Enable assertions')
d=Path(__file__).resolve().parent
for k,h in json.loads((d/'SHA256.json').read_bytes()).items():
    assert hashlib.sha256((d/k).read_bytes()).hexdigest()==h,k
output=pressure_retime.test(d)
assert json.loads(pressure_retime.pack(output))==json.loads((d/'predicted.json').read_bytes())['order']
assert all(r['retimed']<r['ticks']<r['slots']and r['earlyHit']==0 for r in output)
print('Replayed three schedule comparisons.')
subprocess.run(['lean','-j2','-s65536','Retiming.lean'],cwd=d,check=True)
