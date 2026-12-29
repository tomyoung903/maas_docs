"""Package the validation-only state proof from the already published trials."""
from pathlib import Path
import json,sys
from joint_export import VB,WEB,sha,bundle
sys.path.insert(0,str(VB/'step'))
import state_replay as verify, state_emit

def export():
    src=VB/'validation/schedule1/repeats.json'
    raw=src.read_bytes()
    assert sha(raw)=='c629bcedc11cfcda34c2ade639d4b6f58292e83cf12025f5b50ba9e8d3a73a26'
    assert json.loads((WEB/'schedule-results.json').read_bytes())['samples']==json.loads(raw)
    files={'repeats.json':raw,'state-limits.csv':verify.tables(src).encode(),
           'README.md':Path(__file__).with_name('state_readme.md').read_bytes()}
    for name in ('StackLaw.lean','Warm.lean','MemoryData.lean','MemoryLimit.lean','StackLimit.lean',
            'state_replay.py','state_emit.py','census.py','lean-toolchain'):
        files[name]=(VB/'step'/name).read_bytes()
    assert files['MemoryData.lean']==state_emit.encode(src).encode()
    for f in ('StackLaw.lean','Warm.lean','MemoryLimit.lean','StackLimit.lean','state-limits.csv'):
        (WEB/f).write_bytes(files[f])
    bundle('state-replay.zip',files)

if __name__=='__main__':export()
