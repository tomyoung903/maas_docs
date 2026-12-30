"""Rebuild and execute the six-module Lean simulator from this directory."""
from pathlib import Path
import tempfile,os,json,sys,shutil,subprocess,hashlib
import hold_sim
root=Path(__file__).resolve().parent
def read(p):return (root/p).read_bytes()
def sha(p):return hashlib.sha256(read(p)).hexdigest()
def verify():
    d=json.loads(read('seal.json'))
    assert sha('seal.json')=='8a8fd6bd3174bdb90ca6cfd2bd7e3e9246939f9b7728bd48275843f35147e98a'
    for name,expected in d['content'].items():assert sha(name)==expected,name
    for name,expected in d['code'].items():
        if name.endswith('.lean')or name=='hold_sim.py':assert sha(Path(name).name)==expected
    rows=json.loads(read('forecasts.json'))
    program=json.loads(read('programs.json'))
    prior=set(json.loads(read('prior.json')))
    assert len(prior)==73 and not prior.intersection(v['sig'] for v in rows)
    tasks=json.loads(read('hold-plan.json'))['tasks']
    idx={v['key']:v for v in rows}
    assert len(tasks)==len(set(x['key']for x in tasks))==len(idx)==len(rows)==560
    for t in tasks:
        r=idx[t['key']]
        assert all(t[k]==r[k]for k in t)
        q=program['ok'][r['op']]
        assert r['sig']==q['sig']and r['path']==hold_sim.digest(hold_sim.canon(q['instructions']))
        n=r['tiles']
        assert n*1024==r['t']*r['d']and r['issues']==4*n*q['length']
        assert r['request_bytes']==(q['arity']+1)*n*2048
        for mode in ['local','stream']:
            assert (r[mode]['ticks']*1000000+2031999)//2032000==r[mode]['ns']
    assert len({v['op']for v in rows})==len(program['ok'])==35
    assert len({v['path']for v in rows})==30 and len(program['unsupported'])==28
    print('Checked split, provenance hashes, geometry and accounting for',len(rows),'forecasts.',flush=True)
def call(d,*args):
    z=subprocess.run(args,cwd=d,env=dict(os.environ,LEAN_PATH=str(d)),text=True,stdout=subprocess.PIPE,stderr=subprocess.STDOUT)
    assert z.returncode==0 and not any(t in z.stdout for t in ['sorryAx','declaration uses','Lean.ofReduceBool']),z.stdout[-2000:]
    return z.stdout
def build(d):
    mods='Blackwell Decode Arbiter Control Fabric FabRun'.split()
    for p in [root/'lean-toolchain',*root.glob('*.lean')]:shutil.copy(p,d/p.name)
    assert '4.37.1'in call(d,'lean','--version')
    for name in mods:
        call(d,'lean','-j2','-s65536','-o',name+'.olean','-c',name+'.c',name+'.lean')
        call(d,'leanc','-O3','-c',name+'.c','-o',name+'.o')
    call(d,'leanc','-O3',*[x+'.o'for x in mods],'-o','fab')
    return d/'fab'
if __name__=='__main__':
    if not __debug__:raise RuntimeError('Run with assertions enabled')
    verify()
    if '--check-only'in sys.argv:sys.exit()
    with tempfile.TemporaryDirectory()as td:
        d=Path(td);exe=build(d)
        for compact in ([True,False]if '--full'in sys.argv else [True]):
            hold_sim.run(root/'programs.json',exe,d,compact=compact)
            assert (d/'forecasts.json').read_bytes()==read('forecasts.json')
            print('Byte-identical forecasts. Compact mode',compact,flush=True)
