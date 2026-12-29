"""Bundle anonymous lowered operations, the Lean machine, checks and separate readings."""
from joint_export import VB,WEB,bundle,sha,dump,samples
from pathlib import Path
import csv,json,statistics
p=VB/'frozen'/'thin1'
src=Path(__file__).parent
def make():
    assert sha((p/'seal.json').read_bytes())=='614793bff85cb515c945ee0e8217624c7f1b0dbaeb5068e891763c0ecc598970'
    spec=json.loads((p/'seal.json').read_bytes())['sha256']
    def get(key):
        b=(p/key).read_bytes()
        assert sha(b)==spec[key]
        return b
    files={}
    for key in spec:
        if key.startswith('step/')and not key.endswith('CoopRun.lean'):
            files[Path(key).name]=get(key)
        if key.startswith(('8/','25/','thin8','thin25','thin_ring_cross','thin_witness'))or key in ('witness.json','launch.txt'):
            files[key]=get(key)
    files['thin8.py']=files['thin8.py'].split(b'    for i in [25,8]:')[0]+b'    with ThreadPoolExecutor'+files['thin8.py'].split(b'    with ThreadPoolExecutor')[1]
    files['thin_bind.py']=b"""from pathlib import Path
import subprocess,sys
from coop_ledger import base as location
D=Path(__file__).resolve().parent
E=D
"""
    files['seal_many.py']=b"""from pathlib import Path
import hashlib,json
def sha(f):return hashlib.sha256(f.read_bytes()).hexdigest()
def save(f,b):
    if f.exists():raise ValueError(f)
    f.write_bytes(b)
def encode(v):return (json.dumps(v,sort_keys=True,separators=(',',':'))+'\\n').encode()
"""
    files['ShufflePorts.lean']=(VB/'step/ShufflePorts.lean').read_bytes()
    (WEB/'ShufflePorts.lean').write_bytes(files['ShufflePorts.lean'])
    files['thin_replay.py']=(src/'thin_replay.py').read_bytes()
    files['README.md']=(src/'thin_readme.md').read_bytes()
    raw=samples()
    rows=[]
    table={int(x['case']):x for x in csv.DictReader((VB/'validation/thin1/score.csv').read_text().splitlines())}
    for m in json.loads(get('mapping.json')):
        i=m['case'];x=table[i];data=raw[x['run'],x['key']]
        assert len(data)==21 and statistics.median(data)==float(x['measured_ns'])
        rows.append(dict(case=i,op=x['op'],primary=x['primary']=='True',t=int(x['t']),d=int(x['d']),samples=data))
    assert len(rows)==2
    files['observations.json']=dump(rows)
    (WEB/'Receive.lean').write_bytes(files['Receive.lean'])
    (WEB/'thin-ports.json').write_bytes(dump(json.loads(files['witness.json'])['ports']))
    bundle('thin-replay.zip',files)
if __name__=='__main__':make()
