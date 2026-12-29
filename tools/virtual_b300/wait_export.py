"""Publish the instruction projection and anonymized address replay for eight launches."""
from joint_export import VB, WEB, sha, bundle,dump
from pathlib import Path
import json,os,sys,csv,math
def select(data,keys):
    chunks=data.decode().split('P ')[1:]
    chunks=[c for c in chunks if int(c.split()[0])in keys]
    assert len(chunks)==len(keys)
    return ''.join('P '+c for c in chunks).encode()
def make():
    os.chdir(VB)
    from visibility import ids,signals
    f=VB/'frozen/own1'
    v=VB/'validation/own1'
    cases=json.loads((f/'cases.json').read_text())
    files={}
    for k,h in json.loads((f/'seal.json').read_text())['sha256'].items():
        if k=='visibility.py':continue
        assert sha((f/k).read_bytes())==h
        files[k]=(f/k).read_bytes()
    step=VB/'step'
    for n in 'Scalar Route Reciprocal Payload Sector OwnLaw FlowRun'.split():
        files[n+'.lean']=(step/(n+'.lean')).read_bytes()
    for k in ('lean-toolchain','check_waits.py'):files[k]=(step/k).read_bytes()
    files['README.md']=(step/'WAITS.md').read_bytes()
    files['own.csv']=(v/'run.csv').read_bytes()
    files['block.csv']=(v/'block.csv').read_bytes()
    for layout in ['0','1']:
        result=b''
        for k,part in [('joint1',ids[:6]),('attn1',ids[6:])]:
            src=VB/'frozen'/k
            data=(src/('space'+layout+'.txt')).read_bytes()
            sig=json.loads((src/'seal.json').read_text())['sha256']
            assert sha(data)==sig['space'+layout+'.txt']
            result+=select(data,part)
        files['space'+layout+'.txt']=result
    plans={}
    for q in ids:
        n,path,bars,cuts,src=signals(q)
        marks=[dict(pos=j,pc=k,op=src[k][1],args=src[k][2])for j,k in enumerate(path) if src[k][1].split('.')[0]in ('LDGDEPBAR','DEPBAR','BAR')]
        assert all(not src[path[x['pos']]][0] for x in marks)
        plans[q]={'block':n['block'],'grid':math.prod(n['grid']),'pc':path,'sync':marks,'cuts':cuts,'bars':bars}
    files['plan.json']=dump(plans)
    raw=(f/'visibility.py').read_text()
    checker='''import json
from pathlib import Path
from collections import defaultdict,Counter
from itertools import groupby
from bisect import bisect_right
def audit(file):
 plans={int(q):(plan,plan['pc'],plan['bars'],{int(j):pair for j,pair in plan['cuts'].items()},None)for q,plan in json.loads(Path("plan.json").read_text()).items()}
'''
    funcs=raw[raw.index('def lines('):raw.index('def audit(')]
    checker+=raw[raw.index(' counts=defaultdict'):raw.index('if __name__')]
    files['word_check.py']=(checker+'\n'+funcs).encode()
    bundle('wait-replay.zip',files)
if __name__=='__main__':make()
