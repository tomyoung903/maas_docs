from joint_export import VB, WEB, sha, bundle, dump
import json,csv
def make():
    f=VB/'frozen/flow1'
    v=VB/'validation/flow1'
    s=json.loads((f/'seal.json').read_bytes())
    files={'seal.json':(f/'seal.json').read_bytes()}
    for k,h in s['sha256'].items():
        b=(f/k).read_bytes()
        assert sha(b)==h
        files[k]=b
    step=VB/'step'
    for k in ('FlowLaw.lean','FlowTrial.lean','FlowSample.lean','lean-toolchain','flow_cross.cpp','check_flow.py'):
        files[k]=(step/k).read_bytes()
    files['README.md']=(step/'FLOW.md').read_bytes()
    files['flow_sample.py']=(VB/'flow_sample.py').read_text().split('def project():')[0].encode()
    files['samples.json']=(v/'samples.json').read_bytes()
    files['reference.csv']=(v/'run.csv').read_bytes()
    parse=lambda b:list(csv.DictReader(b.decode().splitlines()))
    assert parse(files['reference.csv'])==parse((v/'check.csv').read_bytes())
    for k,h in json.loads((v/'audit.json').read_bytes()).items():
        path=next(d/k for d in (step,v,VB)if(d/k).exists())
        assert sha(path.read_bytes())==h
    bundle('flow-replay.zip',files)
    observations=json.loads(files['samples.json'])
    data=[]
    for i,(x,old,new)in enumerate(zip(json.loads(files['cases.json']),parse(files['prior.csv'])[1::2],parse(files['reference.csv'])[1::2],strict=True)):
        assert x['case']==observations[i]['case']and int(new['index'])==i
        record={k:int(y)for k,y in new.items()if k not in ('loads','mode')}
        assert new['mode']==old['mode']=='stream'
        data.append(dict(**record,loads=list(map(int,new['loads'].split())),cohort=int(old['ns']),observed=observations[i]))
    (WEB/'flow-results.json').write_bytes(dump(data))
    # The browser runs the seven multi-wave cases only.
    first,*runs=files['launch.txt'].decode().split('\nK ')
    target=[(i,line)for i,line in enumerate(runs) if data[i]['waves']>1]
    assert len(runs)==len(data)==57 and len(target)==7
    (WEB/'flow-paths.txt').write_text(first+'\n'+''.join('K '+line.rstrip()+'\n' for i,line in target))
    print('single',len(runs)-len(target),'multiple',len(target))
if __name__=='__main__':make()
