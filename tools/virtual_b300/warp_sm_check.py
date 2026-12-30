"""Rebuild the single-SM test and certificates from anonymous outer clocks."""
from pathlib import Path
from itertools import permutations,combinations
from collections import Counter
import os,json,hashlib,sys,shutil,subprocess,argparse,tempfile
from warp_individual import study,pack
from label_certify import emit as print_case,compile_one,run as all_checks
from warp_resilient import arguments,emit as print_count

basic='BitCount WarpLimits WarpMinimum MaskDemand WarpEvidence WarpRobust LabelTree LabelCheck'.split()
extra='WarpMass WarpSplit WarpJoin WarpCharge WarpBalance WarpExchange WarpSwap'.split()
def digest(data):return hashlib.sha256(data).hexdigest()
def source(name,m,x):return ('\n'.join(print_case(name,m,x))+'\n').encode()
def rename(v):
    # Choose display names that minimize the number of moved IDs.
    return min(([p[x]for x in v]for p in permutations(range(4))),key=lambda t:(sum(i%4!=x for i,x in enumerate(t)),t))
def compressed(m,pair):
    item=dict(gap=[m[i][j]for i,j in combinations(range(32),2)])
    for k in ('free','balanced'):
        p=pair[k];alt=rename(p['witness'])
        assert 0<sum(q!=j%4 for j,q in enumerate(alt))
        item[k]=dict(radius=p['radius'],nodes=p['nodes'],witness=alt)
    return item
def histogram(plan,doc):
    from clock_graph import clocks
    rows=[dict(seq=j,spec=k,values=b,sha=h)for j,(k,(h,b)) in enumerate(zip(plan['order'],doc['readings'],strict=True))]
    pairs={}
    for n,ids,rec in clocks(rows,plan,True):
        spans=Counter(max(u,v)for _,a,u,b,v in rec)
        assert sum(spans.values())==148
        pairs.setdefault(tuple(ids),[]).append(dict(size=n,hist=sorted(spans.items())))
    assert set(pairs)==set(combinations(range(32),2))
    return [dict(a=a,b=b,rows=v)for (a,b),v in sorted(pairs.items())]
def rebuild(base,work):
    plan=json.loads((base/'mask-all.json').read_bytes())
    assert digest(pack(plan))=='a36a94e9a69506d296dbd6ea96a6d74f4a6c22d4215d92f3259f6d7a5fb231a2'
    answers={}
    for b in ['A','B']:
        doc=json.loads((base/(b+'-pairs.json')).read_bytes())
        assert doc['board']==b and doc['processorCount']==148 and doc['cc']=='10.3'
        assert len(doc['readings'])==len(plan['order'])==6691
        for job,z in zip(plan['order'],doc['readings']):
            assert (len(job[2])==2)==(z!=['',''])
        ms,result=study(plan,doc)
        assert len(ms)==len(result)==148
        records=[]
        for j,(m,r)in enumerate(zip(ms,result)):
            name='Device'+b+str(j)
            body=source(name,m,r)
            (work/(name+'.lean')).write_bytes(body)
            item=compressed(m,r)
            item['proof']=digest(body)
            records.append(item)
        for typ in ('free','balanced'):
            radii=[t[typ]['radius']for t in records]
            print('Board',b,typ,'min',min(radii),'at SM',radii.index(min(radii)),'max',max(radii),flush=True)
        pairs=histogram(plan,doc)
        cuts=[]
        for e in (0,160):
            info=arguments(b,pairs,e)
            s='\n'.join(print_count(info))+'\n'
            name='Outliers'+b+str(e)+'.lean'
            (work/name).write_text(s)
            cuts.append(dict(e=e,free=info['single'],balanced=info['swap'],proof=digest(s.encode())))
            print('Board',b,'endpoint radius',e,'deletions',info['single'],info['swap'],flush=True)
        answers[b]=dict(labels=records,cuts=cuts)
    return answers
def compile_module(w,name):
    s=subprocess.check_output(['lean','-j1','-s65536','-o',name+'.olean',name+'.lean'],cwd=w,stderr=subprocess.STDOUT).decode()
    assert 'sorry'not in s and 'error:'not in s
    for line in s.splitlines():
        if 'depends on axioms:'in line:assert set(line.split('[')[-1].split(']')[0].split(', '))<={'propext','Classical.choice','Quot.sound'}
    print(name,'verified',flush=True)
def main():
    if not __debug__:raise SystemExit('Enable assertions')
    ap=argparse.ArgumentParser()
    ap.add_argument('--lean',action='store_true')
    ap.add_argument('--one',nargs=2,metavar=('BOARD','SM'))
    ap.add_argument('--threads',type=int,default=1)
    ap.add_argument('--deletions',action='store_true')
    ap.add_argument('--export')
    a=ap.parse_args()
    d=Path(__file__).resolve().parent
    idx=json.loads((d/'SHA256.json').read_bytes())
    for k,h in idx.items():assert digest((d/k).read_bytes())==h,k
    with tempfile.TemporaryDirectory()as tmp:
        w=Path(tmp)
        result=rebuild(d,w)
        assert pack(result)==(d/'labels.json').read_bytes()
        print('Checked 440,448 pair windows, 296 labels and 592 thresholds.',flush=True)
        if a.export:shutil.copytree(w,a.export)
        if not (a.lean or a.one or a.deletions):return
        os.environ['LEAN_PATH']=str(w)
        shutil.copy(d/'lean-toolchain',w)
        assert 'version 4.37.1'in subprocess.check_output(['lean','--version'],cwd=w).decode()
        for k in basic+(extra if a.deletions else []):
            shutil.copy(d/(k+'.lean'),w)
            compile_module(w,k)
        if a.one:
            b,j=a.one
            assert b in ('A','B')and 0<=int(j)<148
            f,t=compile_one(w/('Device'+b+str(int(j))+'.lean'))
            print(f.name,'verified',t,'seconds')
        if a.lean:
            assert a.threads>0
            all_checks(w,a.threads)
        if a.deletions:
            for b in ('A','B'):
                for e in (0,160):compile_module(w,'Outliers'+b+str(e))
if __name__=='__main__':main()
