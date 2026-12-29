"""Build the public calculator's data from an extracted CPU kit and measurement CSVs.
Invoke from the docs repository. The forecast module never reads the measured outcomes.
"""
import argparse, csv, hashlib, json, sys
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2]
WEB=ROOT/'docs/virtual-b300'
p=argparse.ArgumentParser(description=__doc__)
p.add_argument('kit',type=Path)
p.add_argument('results',type=Path)
a=p.parse_args()
sys.path.insert(0,str(a.kit.resolve()))
import design
def load(file):
    return json.loads((a.kit/(file+'.json')).read_text())
def dump(file,d):
    out=WEB/(file+'.json')
    data=json.dumps(d,separators=(',',':'),ensure_ascii=False,allow_nan=False)+'\n'
    out.write_text(data)
    print(out.name,len(data),hashlib.sha256(data.encode()).hexdigest()[:16])
def rows(name):
    with (a.results/(name+'.csv')).open() as f:
        yield from csv.DictReader(f)
def number(x):
    try:return int(x)
    except ValueError:
        try:return float(x)
        except ValueError:return x
def compact(name,cols,allow=lambda r:True):
    return [[number(r[k]) for k in cols.split()] for r in rows(name) if allow(r)]
lib=load('launch_library')
hw=load('hardware')
for k in ('board','source_sha256'):hw.pop(k,None)
for z in lib['nodes'].values():
    symbol=z.pop('symbol')
    z['sid']='.'.join([hashlib.sha256(symbol.encode()).hexdigest()[:16],*map(str,z['block']),str(z['occupancy'])])
    z['secondary']=any(q in symbol.lower() for q in ('merge','combine'))
r=load('rank_rates')
r.pop('sources')
dump('device',dict(names=design.ALL,hw=hw,cap=load('clusters')['capacity'],lib=lib,rates=load('rates'),cohort=load('cohort'),rank=r))
extra={k:v['work'] for k,v in load('extra_templates')['programs'].items()}
dump('memory',dict(extra=extra,warm=load('history')['warm'],profiles=load('memory_surface')['profiles']))
warm=compact('blockstudy','op t d observed_us predicted_us raw_us linear_us previous_us mad_us launch_count')
assert len(warm)==1116
assert all(z['descriptor_exact']=='True' for z in rows('cpu-blockstudy'))
rank=compact('bucket4','t d condition ns lo hi',lambda r:r['condition'] in {'first','last','even','p1','p2','p4'})
history=compact('history-contrast','op t mib repeat overlap unique')
contest=compact('contests','name t d original selected winner selected_ns best_ns base_ns')
candidates=compact('contest-candidates','family t operator predicted_us measured_us min_us max_us')
assert len(history)==1584 and len(rank)==360 and len(contest)==160
dump('observations',dict(warm=warm,rank=rank,history=history,contest=contest,candidates=candidates))
