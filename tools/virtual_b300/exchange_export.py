"""Release numeric cluster programs and separate single-board readings."""
from joint_export import VB,WEB,bundle,sha,dump,samples
from pathlib import Path
import csv,json,statistics
p=VB/'frozen'/'exchange1'
src=Path(__file__).parent
def make():
    assert sha((p/'seal.json').read_bytes())=='d5ccef82bbad313c61b0274c0cd61646f493bfef657e87784afd21660b96217b'
    spec=json.loads((p/'seal.json').read_bytes())['sha256']
    def get(key):
        b=(p/key).read_bytes()
        assert sha(b)==spec[key]
        return b
    files={}
    for key in spec:
        if key.startswith('step/')and not key.endswith('soft_trial.py'):
            files[Path(key).name]=get(key)
        if key.startswith(('21/','45/')):files[key]=get(key)
    files['lean-toolchain']=(VB/'step/lean-toolchain').read_bytes()
    files['exchange_replay.py']=(src/'exchange_replay.py').read_bytes()
    files['README.md']=(src/'exchange_readme.md').read_bytes()
    raw=samples()
    rows=[]
    table={int(x['case']):x for x in csv.DictReader((VB/'validation/exchange1/score.csv').read_text().splitlines())}
    for m in json.loads(get('mapping.json')):
        i=m['case'];x=table[i]
        data=raw[x['run'],x['key']]
        assert len(data)==21 and statistics.median(data)==float(x['measured_ns'])
        assert get(f'{i}/cluster0.txt')==get(f'{i}/cluster1.txt')and get(f'{i}/visit0.txt')==get(f'{i}/visit1.txt')
        _,case,w,read,write,send=map(str,get(f'{i}/visit0.txt').decode().splitlines()[-1].split())
        assert int(case)==i and read==write and int(w)==m['warps']
        rows.append(dict(case=i,op=x['op'],primary=x['primary']=='True',t=int(x['t']),d=int(x['d']),
            samples=data,traffic=dict(sectors=int(read)//16),conditions=['cluster-exchange']))
    assert len(rows)==2
    files['observations.json']=dump(rows)
    files['launch.txt']=get('launch.txt')
    (WEB/'chip-exchange.txt').write_bytes(files['launch.txt'])
    (WEB/'chip-exchange.json').write_bytes(files['observations.json'])
    for name in ('SoftLaw.lean','SoftStep.lean','SoftRun.lean'):
        (WEB/name).write_bytes(files[name])
    bundle('exchange-replay.zip',files)
if __name__=='__main__':make()
