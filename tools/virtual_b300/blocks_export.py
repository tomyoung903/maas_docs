"""Package the two blockwise clock programs and their validation checks."""
from joint_export import VB,WEB,sha,dump,bundle
from pathlib import Path
import json
def load(f):return json.loads(f.read_bytes())
def export():
    src=Path(__file__).resolve().parent
    f=VB/'frozen'/'grids1'
    s=load(f/'seal.json')
    v=VB/'validation'/'grids1'
    files={}
    for name,h in s['sha256'].items():
        content=(f/name).read_bytes()
        assert sha(content)==h
        if name.startswith('step/')or name.endswith(('.txt','.cost'))or name in ('config.json','timed.json'):
            files[Path(name).name]=content
    files['GridGap.lean']=(VB/'step/GridGap.lean').read_bytes()
    files['README.md']=(src/'blocks_readme.md').read_bytes()
    files['blocks_replay.py']=(src/'blocks_replay.py').read_bytes()
    files['prediction.json']=dump({k:s[k]for k in ('primary','controls','scope','input','utc')if k in s})
    for k in ('scores','table','spatial'):files[k+'.json']=(v/(k+'.json')).read_bytes()
    trials=json.loads(files['timed.json'])['trials']
    table=json.loads(files['table.json'])
    ms=[t['rows']for t in table]
    samples=[dict(rows=r['rows'],block=[a[0]for a in r['rounds']])for r in load(VB/'validation/tiles1/samples.json')if r['rows']in ms]
    files['samples.json']=dump(samples)
    spatial=json.loads(files['spatial.json'])
    assert len(ms)==9 and len(trials)==54 and len(spatial)==2016
    assert len(files['GridGap.lean'])>300
    content=dict(table=table,samples=samples,config=json.loads(files['config.json']),trials=trials,
        positions=len(spatial),untimed=sum(t['info']['warps']for t in spatial),timed=2*sum(t['hdr'][2]for t in trials))
    (WEB/'blocks-results.json').write_bytes(dump(content))
    bundle('blocks-replay.zip',files)
if __name__=='__main__':export()
