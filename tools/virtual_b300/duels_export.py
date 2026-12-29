"""Pack the matched library runs and clocks from anonymous compiler inputs."""
from joint_export import VB,WEB,dump,sha,bundle
from pathlib import Path
import csv,json,sys,io,contextlib
sys.path.insert(0,str(VB/'step'))
from duel_separate import regenerate,readcsv,load
from duel_bounds import make
from duel_samples import encode

def compact(x):
    return {k:int(x[k]) for k in ['waves','ctas','reuses','first_end','initial_end','next_issue','last_open','ticks','issues','bytes']}

def export():
    f=VB/'frozen/duel1'
    s=load(f/'seal.json')
    v=VB/'validation/duel2'
    files={}
    for k,h in s['sha256'].items():
        if '/' not in k and not k.endswith('.py'):
            files[k]=(f/k).read_bytes()
            assert sha(files[k])==h
    here=Path(__file__).resolve().parent
    for k in ('duels.c','build_duels.sh'):
        files[k]=(here/k).read_bytes()
    for k in ('four.mjs','duels-machine.mjs','chip.mjs','duels.wasm'):files[k]=(WEB/k).read_bytes()
    (WEB/'duels-paths.txt').write_bytes(files['launch.txt'])
    files['study.json']=dump({k:s[k]for k in ['primary','score','status','utc']})
    for k in ('lean-toolchain FlowLaw.lean Refill.lean DuelLaw.lean DuelSamples.lean duel_samples.py duel_score.py duel_bounds.py duel_separate.py duel_replay.py').split():
        files[k]=(VB/'step'/k).read_bytes()
    for k in 'samples.json waves.csv flow.csv split.csv pred.json pairs.json scores.json'.split():
        files[k]=(v/k).read_bytes()
    files['check_four.mjs']=Path(__file__).with_name('check_four.mjs').read_bytes().replace(b'../../docs/virtual-b300/four.mjs',b'./four.mjs')
    files['README.md']=Path(__file__).with_name('duels_readme.md').read_bytes()
    with contextlib.redirect_stdout(io.StringIO()):
        pred,pairs,scores=regenerate(v)
    for k,x in [('pred',pred),('pairs',pairs),('scores',scores)]:assert load(v/(k+'.json'))==x
    assert (v/'cases.json').read_bytes()==files['cases.json']
    assert (v/'order.json').read_bytes()==files['order.json']
    obs=load(v/'samples.json')
    assert make(obs).encode() in files['DuelLaw.lean']
    assert encode(obs).encode() in files['DuelSamples.lean']
    a=readcsv(v/'flow.csv')
    stream,local=a[1::2],a[::2]
    assert len(stream)==len(local)==190
    assert sum(int(x['issues'])for x in stream)==2146639104
    assert sum(int(x['bytes'])for x in stream)==17652080640
    for i,(p,o) in enumerate(zip(pairs,obs,strict=True)):
        p['samples']={k:o[k]for k in ('A','B','first')}
        p['events']={m:[compact(z)for z in rows[2*i:2*i+2]]for m,rows in [('stream',stream),('local',local)]}
    (WEB/'duels-results.json').write_bytes(dump(dict(pairs=pairs,scores=scores)))
    (WEB/'Refill.lean').write_bytes(files['Refill.lean'])
    bundle('duels-replay.zip',files)

if __name__=='__main__':export()
