"""Export only original timings and predictions from the two hashed CPU archives."""
from pathlib import Path
from zipfile import ZipFile
from hashlib import sha256
import json
def pack(x):return (json.dumps(x,sort_keys=True,separators=(',',':'))+'\n').encode()
def get(z,key):return json.loads(z.read(key))
def verify(path,signature):
    assert sha256(path.read_bytes()).hexdigest()==signature
    z=ZipFile(path)
    assert z.testzip()is None and len(z.namelist())==len(set(z.namelist()))
    items=get(z,'SHA256.json')
    assert set(items)==set(z.namelist())-{'SHA256.json'}
    for k,h in items.items():assert sha256(z.read(k)).hexdigest()==h,k
    return z
def main():
    folder=Path(__file__).resolve().parents[2]/'docs/virtual-b300/transfer'
    z=verify(folder/'transfer.zip','b30db6dc119c692e63db83c18a15b242126f68e1abe50ceafd6029f2457c6030')
    w=verify(folder/'length-plan.zip','459c5b4c2c4d7298d7b8337f4b1c0e7b83959db6a7d3bafb8708a976970c95ce')
    s=get(z,'scores/transfer.json')
    f=get(w,'summary.json');trial=get(w,'length-plan.json')
    old=get(z,'forecasts.json')
    assert len(s['rows'])==90 and len(s['rules'])==20 and len(f['rows'])==60
    rules=s['rules'];rows=[]
    for r in s['rows']:
        x={k:r[k] for k in ('b','t','id','A','B','tile','boundary')}
        x['times']=[r['ns'][k][0]for k in rules]
        assert all(r['ns'][k]==[old['rows'][r['id']]['forecasts'][k]['head'][1]]*2 for k in rules)
        for board in 'AB':
            for v in x[board]:assert len(v)==3 and v==sorted(v)
        rows.append(x)
    plans=[]
    for v in trial['jobs']:
        b=v['b']
        cells=[f['rows'][f'{b}-{t}']for t in trial['lengths']]
        assert all((x['complete']==y['complete'])==((i<4)==(j<4))
              for i,x in enumerate(cells)for j,y in enumerate(cells))
        plans.append(dict(b=b,ns=[cells[0]['ns'],cells[-1]['ns']],digest=cells[-1]['complete']))
    assert all(len(v['times'])==20 for v in rows)
    data=dict(rules=rules,rows=rows,primary=s['primary'],reference=s['control'],plans=plans,tests=trial['tests'],
              sampleCount=21,seal=get(w,'seal.json')['utc'])
    path=folder/'clocks.json'
    path.write_bytes(pack(data))
    print(len(pack(data)),'bytes',sha256(pack(data)).hexdigest())
if __name__=='__main__':main()
