"""Export the FP8 validation package with a separate prediction process."""
from joint_export import VB,WEB,sha,bundle,dump
import csv,json
from pathlib import Path
def make():
    src=Path(__file__).resolve().parent
    f=VB/'frozen/tiles1'
    v=VB/'validation/tiles1'
    seal=json.loads((f/'seal.json').read_bytes())
    files={}
    for name,h in seal['sha256'].items():
        data=(f/name).read_bytes()
        assert sha(data)==h
        if name not in ['metadata.json','seal_tiles.py']:files[name]=data
    for name in 'Conserve.lean TileProof.lean TileOrder.lean TileTraffic.lean tile_score.py tile_cross.py'.split():
        files[name]=(VB/'step'/name).read_bytes()
    files['README.md']=(src/'tiles_readme.md').read_bytes()
    files['tiles_replay.py']=(src/'tiles_replay.py').read_bytes()
    for name in ['samples','scores','table']:files[name+'.json']=(v/(name+'.json')).read_bytes()
    files['prediction.json']=dump({**{k:seal[k]for k in ('main','utc','metric','situation')},
        'sha256':{k:h for k,h in seal['sha256'].items() if k in files}})
    samples=json.loads(files['samples.json'])
    table=json.loads(files['table.json'])
    scores=json.loads(files['scores.json'])
    assert len(table)==32 and scores['stream']['exact']==13
    assert sha(files['forecast.csv'])=='97cc7ef252cfe019638d8198cd5823b6c8b1fb275b6563d33d8788f56962f8fe'
    (WEB/'tiles-results.json').write_bytes(dump(dict(table=table,samples=samples,scores=scores)))
    (WEB/'tiles-forecast.csv').write_bytes(files['forecast.csv'])
    bundle('tiles-replay.zip',files)
if __name__=='__main__':make()
