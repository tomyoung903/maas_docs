"""Export untimed programs and separately identified graph intervals."""
from joint_export import VB,WEB,bundle,sha,dump
from pathlib import Path
import json,csv,statistics
HERE=Path(__file__).parent
ROOT=VB/'frozen/split1'
def make():
    assert sha((ROOT/'seal.json').read_bytes())=='b58a018e231c07addfe42fe2133f75bafa5df36bb40db065e67737d449a0d028'
    hashes=json.loads((ROOT/'seal.json').read_bytes())['sha256']
    files={}
    for k,h in sorted(hashes.items()):
        if k.startswith('programs/'):continue
        b=(ROOT/k).read_bytes()
        assert sha(b)==h,k
        if k.startswith('step/'):
            files[Path(k).name]=b
        elif k.startswith(('controls/','40/','50/','51/','53/'))or k in {'counterexample.json','graphs.json','fabric.csv','launch.txt','paths.out'}:
            files[k]=b
    files['README.md']=(HERE/'split_readme.md').read_bytes()+b'\n'+(ROOT/'split_attention.md').read_bytes()
    files['split_replay.py']=(HERE/'split_replay.py').read_bytes()
    records=json.loads((VB/'validation/split1/observations.json').read_bytes())
    scores=list(csv.DictReader((VB/'validation/split1/score.csv').read_text().splitlines()))
    assert len(records)==len(scores)==4
    for i,(r,x)in enumerate(zip(records,scores)):
        assert int(x['case'])==r['case']==[40,50,51,53][i]
        assert r['samples']==[v[-1]for v in r['trials']]
        assert all(min(v)>=0 and abs(sum(v[:3])-v[-1])<.001 for v in r['trials'])
        assert statistics.median(r['samples'])==float(x['measured_ns'])
    files['observations.json']=dump(records)
    from split_gap import make as make_proof
    files['split_gap.py']=(HERE/'split_gap.py').read_bytes()
    files['SplitGap.lean']=make_proof(records,json.loads(files['graphs.json'])).encode()
    (WEB/'SplitGap.lean').write_bytes(files['SplitGap.lean'])
    for name in ['SplitGrid.lean','SplitLaw.lean','SplitRcp.lean','Subtract.lean']:
        (WEB/name).write_bytes(files[name])
    (WEB/'chip-split.txt').write_bytes(files['launch.txt'])
    (WEB/'chip-split.json').write_bytes(files['observations.json'])
    (WEB/'split-negative.json').write_bytes(files['counterexample.json'])
    bundle('split-replay.zip',files)
if __name__=='__main__':make()
