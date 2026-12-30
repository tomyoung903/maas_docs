"""Verify the FP8 archive comparison on CPU. Run in the extracted directory."""
import csv,hashlib,json,tempfile,subprocess,os,shutil,sys
from pathlib import Path
import panel_compare as score
import panel_observations as obs
import panel_capacity as ref
import packet_reuse as lru

def read(p):return json.loads(p.read_bytes())
def lines(p):return list(csv.DictReader(p.read_text().splitlines()))
def text(ls):return ''.join(' '.join(map(str,row))+'\n'for row in ls)
def proofs(d,t):
    common='Blackwell Decode Arbiter Control Fabric Placement Roster'.split()
    main='CapacityTiles CapacityRun'.split()
    aux='BudgetPanels BudgetRun'.split()
    pure='LRUStack PanelDemand PanelObserved'.split()
    shutil.copyfile(d/'lean-toolchain',t/'lean-toolchain')
    def run(*cmd,**kw):subprocess.run(cmd,cwd=t,env={**os.environ,'LEAN_PATH':str(t)},check=True,**kw)
    for k in common+main+aux+pure:
        src=k+'.lean'
        shutil.copyfile(d/src,t/src)
        options=[]if k in pure else['-c',k+'.c']
        run('lean','-j2','-s65536','-o',k+'.olean',*options,src)
        if options:run('leanc','-O3','-c',k+'.c','-o',k+'.o')
    plans=read(d/'tile-plan.json')
    launch=[[i,*p['args']]for i,p in enumerate(plans)]
    budgets=read(d/'distance.json');a=lines(d/'finite.csv')[1::3]
    probes=[[*x,e['threshold'],r['hbm'],r['ticks']]for x,e,r in zip(launch,budgets,a,strict=True)]
    (t/'vectors.txt').write_text(text(read(d/'placement.json')))
    for name,units,programs,result in [('clock',main,launch,'finite.csv'),('boundary',aux,probes,'compared.csv')]:
        run('leanc','-O3',*[k+'.o'for k in common+units],'-o',name)
        (t/'input.txt').write_text(text(programs))
        with (t/result).open('wb')as f:run('./'+name,'input.txt','vectors.txt',stdout=f)
        assert (t/result).read_bytes()==(d/result).read_bytes()
        print('Lean matched',result,flush=True)
def main():
    if not __debug__:raise SystemExit('Please enable assertions.')
    assert set(sys.argv[1:])<=set(['--lean','--cross'])
    d=Path(__file__).resolve().parent
    for k,h in read(d/'SHA256.json').items():assert hashlib.sha256((d/k).read_bytes()).hexdigest()==h,k
    a=score.check(d)
    z=score.join(a,read(d/'samples.json')['rows'])
    s=score.assess(z)
    assert z==read(d/'rows.json') and s==read(d/'scores.json')
    t=read(d/'distance.json')
    assert len(t)==546 and max(r['threshold']for r in t)==57143296
    assert sum(r['requests']for r in t)==6014857 and sum(r['hits']for r in t)==5435576
    for i,((p,c,u,f),r,b)in enumerate(zip(a,t,lines(d/'compared.csv'),strict=True)):
        assert int(b['id'])==r['i']==i
        assert int(b['minimum'])==r['threshold']<=132644864
        assert int(b['ticks'])==u['ticks']==f['ticks']
        assert int(b['hits'])==u['hits']==r['hits']==f['hits']
        assert r['witness']and r['witness']['previous']<r['witness']['index']<=r['requests']
        assert int(b['belowBytes'])>int(b['uniqueBytes'])==u['hbm']==f['hbm']
    assert obs.file(d,d/'samples.json',d/'compared.csv')==(d/'PanelObserved.lean').read_text()
    print('Verified samples, thresholds and generated proof statements.',flush=True)
    score.report(s)
    with tempfile.TemporaryDirectory()as td:
        w=Path(td)
        if '--lean'in sys.argv:proofs(d,w)
        if '--cross'in sys.argv:
            ref.make(d,w/'engine.csv')
            assert (w/'engine.csv').read_bytes()==(d/'finite.csv').read_bytes()
            lru.threshold(d,w/'reuse.json')
            assert (w/'reuse.json').read_bytes()==(d/'distance.json').read_bytes()
            print('Python reports identical projections and reuse records.')
if __name__=='__main__':main()
