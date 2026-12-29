"""Make the public memory-history experiment. No device or operator IDs."""
from pathlib import Path
import os,json,sys,statistics,csv,zipfile
from collections import defaultdict
from joint_export import bundle,WEB,VB,dump
sys.path.insert(0,str(VB/'step'))
from grid import Tables
from history_replay import summary
from score_recency import read as read_sweep
def records(files,tag,rows,raw,keys):
    scores={(tuple(r[k]for k in keys)):r for r in rows}
    indexed=defaultdict(list)
    for r in raw:indexed[tuple(r[k]for k in keys)].append(r)
    assert scores.keys()==indexed.keys()
    data=[]
    for k,c in sorted(indexed.items()):
        c.sort(key=lambda r:r['rep'])
        assert len(c)==33 and [r['rep']for r in c]==list(range(33))
        labels=['duration','elapsed','idle','prime','position']
        if tag=='twins':labels+=['sweep']
        rec={name:[r[name]for r in c]for name in labels}
        assert statistics.median(rec['duration'])==scores[k]['median']
        data.append(dict(**dict(zip(keys,k)),**rec))
    (WEB/(tag+'-activity.json')).write_bytes(dump(data))
    name='recency1'if tag=='sweep'else'twins2'
    z=VB/'frozen'/name
    for path in ['forecast.json','seal.json']+(['launch.txt','fabric.csv']if tag=='twins'else []):
        files[tag+'/'+path]=(z/path).read_bytes()
    if tag=='twins':(WEB/'twins-launch.txt').write_bytes(files[tag+'/launch.txt'])
    ref=VB/'validation'/name/'targets.csv'
    assert list(csv.DictReader(ref.read_text().splitlines()))==[{k:str(v)for k,v in r.items()}for r in raw]
    files[tag+'/targets.csv']=ref.read_bytes()
    print(name,len(data),len(raw))
def main(twins):
    os.chdir(VB)
    files={}
    with zipfile.ZipFile(WEB/'full-grid.zip')as base:
        for f in base.namelist():
            if f.startswith('tables/')or f.endswith(('.lean','.py'))or f=='lean-toolchain':
                files[f]=base.read(f)
    step=VB/'step'
    for name in ['Recency.lean','History.lean','history_replay.py']+(['Twins.lean']if twins else []):
        files[name]=(step/name).read_bytes()
    files['README.md']=(step/'HISTORY.md').read_bytes()
    a,b=read_sweep('recency1')
    records(files,'sweep',a,b,['program','mib','tiles','u'])
    if twins:
        from score_twins2 import read as read_twins
        files['README.md']+=b'\n'+(step/'TWINS.md').read_bytes()
        a,b=read_twins('twins2')
        records(files,'twins',a,b,['program','mib','tiles','twin','mask'])
    bundle('history.zip',files)
if __name__=='__main__':main('--twins'in sys.argv)
