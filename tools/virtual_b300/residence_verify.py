"""No GPU required. Verify all frozen label vectors and the shortest-query result."""
from pathlib import Path
from itertools import combinations
import os,tempfile,sys,json,subprocess,shutil
from residence import *
from residence_data import body
from residence_plan import configs,agenda
from residence_score import forecast,readout

def main():
    if not __debug__:raise SystemExit('Enable assertions.')
    assert set(sys.argv[1:])<={'--lean'}
    d=Path(__file__).resolve().parent
    def get(k):return json.loads((d/k).read_bytes())
    for src in get('SHA256.json'),get('seal.json')['content']:
        for name,h in src.items():assert digest((d/name).read_bytes())==h,name
    seal=get('seal.json');plan=get('residence-plan.json')
    for k,h in seal['source'].items():
        if k in ('guard.py','marker.cubin'):
            assert plan['inputs'][k]==h
        else:assert digest((d/k).read_bytes())==h
    assert plan['order']==agenda()and plan['configs']==configs and plan['depth']==768
    assert len(agenda())==1558 and sum(n for _,n,k in agenda())==393235
    assert sum(n*configs[i][0]for i,n,_ in agenda())==75708672
    assert all(i in range(10)and 1<=n<=148*configs[i][2]for i,n,k in agenda())
    q=get('placement.json')
    predictions=forecast(plan,q)
    records=[[c,n,[digest(k[t][n])for t in names]]for c,k in sorted(predictions.items())for n in sorted(k[names[0]])]
    two=predictions[2]
    proj=dict(names=names,declarations=records,first=[list(two[k][155])for k in names])
    assert pack(proj)==(d/'projection.json').read_bytes()
    assert seal['projections']==16*len(records)==8080
    assert all(len(set(r))==n for n,r in predictions[1]['group/sm'].items())
    assert all(two['wave/group'][n]==two['wave/pair'][n]for n in range(1,155))
    assert all(len({m[n]for m in two.values()})<16 for n in range(1,155))
    assert len({readout(m[155])for m in two.values()})==16
    assert max(len({r[n][j]for r in two.values()})for n in range(1,297)for j in range(n))==12
    assert min(sum(x!=y for x,y in zip(u[155],v[155],strict=True))for u,v in combinations(two.values(),2))==7
    assert body(recover(q))==(d/'ResidenceChecks.lean').read_text()
    print('8,080 projected vectors, 1,558 launches, 155-block test, 2 labels, 16 distinct readings.',flush=True)
    if '--lean'in sys.argv:
        with tempfile.TemporaryDirectory()as td:
            temp=Path(td)
            shutil.copyfile(d/'lean-toolchain',temp/'lean-toolchain')
            for m in ['Residence','ResidenceChecks']:
                src=m+'.lean'
                shutil.copyfile(d/src,temp/src)
                subprocess.run(['lean','-j2','-s65536','-o',m+'.olean',src],cwd=temp,env={**os.environ,'LEAN_PATH':str(temp)},check=True)
if __name__=='__main__':main()
