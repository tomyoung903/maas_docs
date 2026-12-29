"""Compile and replay two scaled FP8 tile programs on CPU. No external packages."""
from pathlib import Path
import hashlib,json,sys,subprocess,tempfile,os,statistics as st,itertools,shutil,argparse
from concurrent.futures import ProcessPoolExecutor
BASE=Path(__file__).resolve().parent
sys.path.insert(0,str(BASE/'step'))
import ring_cross as independent

MODULES='Scalar Route Reciprocal Payload Sector ExitIf Count BlockStore Block Blackwell Decode Arbiter Control Fabric Ring RingClock'.split()
PROOFS='RingLaw RingBudget RingScale'.split()
def sha(b):return hashlib.sha256(b).hexdigest()
def js(p):return json.loads((BASE/p).read_bytes())
def integrity():
    files=js('SHA256.json')
    for f,h in files.items():
        if sha((BASE/f).read_bytes())!=h:raise ValueError('File changed '+f)
    print(len(files),'files checked')
def cfg(idx):return js(f'{idx}/launch.txt')
def reference(idx):
    return {(mode,policy):(tuple(h),digest,dict(audit))for i,mode,policy,h,digest,audit in js(f'{idx}/checked.json')if i==idx}
def cpu(cwd,onlyProof):
    shutil.copytree(BASE/'step',cwd,dirs_exist_ok=True)
    def run(args):
        r=subprocess.run(args,cwd=cwd,capture_output=True,text=True,env={**os.environ,'LEAN_PATH':str(cwd)})
        if r.returncode or 'sorryAx'in r.stdout or 'declaration uses 'in r.stdout:
            raise RuntimeError((args,r.stdout[-1500:],r.stderr[-1200:]))
    for m in MODULES+PROOFS+([]if onlyProof else ['RingTime','RingBill']):
        native=not onlyProof and m not in ('RingLaw','RingScale')
        run(['lean','-j3','-o',m+'.olean']+(['-c',m+'.c']if native else [])+[m+'.lean'])
        if native:run(['leanc','-O3','-c',m+'.c','-o',m+'.o'])
        if m.startswith('Ring'):print('Lean checked',m,flush=True)
    if onlyProof:return
    for m in ['RingTime','RingBill']:
        run(['leanc','-O3']+[n+'.o'for n in MODULES+(['RingBudget']if m=='RingBill'else [])+[m]]+['-o',m])
def launch(cwd,i,s,mode,q,x,y,z,inp=None,bill=False):
    p=cfg(i);d=BASE/str(i)
    program=inp or d/f'{i}-{s}.txt'
    opts=[*p['geometry'],x,y,z,*p['params']]
    cmd=[cwd/('RingBill' if bill else 'RingTime'),program,d/f'{i}.cost',mode,q,*map(str,opts)]
    return subprocess.run(cmd,capture_output=True,timeout=120)
def checkFile(i,s,mode,q,f):
    d=BASE/str(i);conf=cfg(i)
    h,rows=independent.fromfile(f)
    exp,dig,audit=reference(i)[mode,q]
    assert h==exp and len(rows)==h[2]
    assert sha(str([r[:11]for r in rows]).encode())==dig
    ops,costs=independent.parse(d/f'{i}-{s}.txt',d/f'{i}.cost')
    independent.compare(rows,ops,costs,mode,q,conf['geometry'],conf['params'],h)
    assert sum(r[9]for r in rows)==audit['issued']and sum(r[3].bit_count()for r in rows)==audit['active']
    # The descriptor stream must cover every term in each template tile.
    m,n,k,stages,ep=conf['tile']
    assert h[5]==independent.ceil(2*m*n*32*148*2032000000,4500000000000000)
    enabled=lambda op:[r for r in rows if ops[r[1]]==op and r[3]]
    assert len(enabled('Tload'))==32 and len(enabled('Tmma'))==64
    assert len(enabled('Tstore'))==2 and len(enabled('Tnext'))==1
    for j,e in enumerate(enabled('Tmma')):
        a=e[11:]
        assert a[6]==(m//16<<24)|(n//8<<17)|16
        assert a[7]==int(j%4!=0 if i==39 else j!=0)
    unknown=set()
    for e in rows:
        o=ops[e[1]]
        if o=='Tput'and e[4]:unknown.update(e[11:])
        if o=='Tget':assert not unknown.intersection(e[11:])
    assert len(unknown)==audit.get('dead',0)
    return len(rows)
def checkItem(key):
    cwd,i,s,mode,q,x,y,z,checkAll=key
    r=launch(cwd,i,s,mode,q,x,y,z,bill=(i==31))
    if r.returncode:raise RuntimeError((key,r.stderr[:400]))
    p=cfg(i);d=BASE/str(i)
    if i==31:assert b'+4700 ticks'in r.stderr
    k=(((s*p['grid'][0]+x)*p['grid'][1]+y)*p['grid'][2]+z)
    digest={(a,b):v for a,b,v in js(str(i)+'/traces.json')}[mode,q][k]
    assert sha(r.stdout)==digest,(i,s,mode,q,x,y,z)
    if k==0:assert r.stdout==(d/'ref'/f'{mode}-{q}.log').read_bytes()
    if checkAll:
        tmp=cwd/f'{i}-{s}-{mode}-{q}-{x}-{y}-{z}.log'
        tmp.write_bytes(r.stdout)
        c=checkFile(i,s,mode,q,tmp)
        tmp.unlink()
        return c
    return r.stdout.count(b'\n')-1
def mutations(cwd):
    for i,op in [(31,'Tload'),(31,'Tcommit'),(39,'TasyncBar')]:
        code=(BASE/f'{i}/{i}-0.txt').read_text().splitlines()
        j=next(j for j,r in enumerate(code)if r.split()[1]==op)
        # Disable just the first static instruction of the specified kind.
        fields=code[j].split();fields[2]='2048';code[j]=' '.join(fields)
        f=cwd/f'{op}.txt';f.write_text('\n'.join(code)+'\n')
        r=launch(cwd,i,0,'stream','fast',0,0,0,inp=f)
        assert r.returncode and any(z in r.stderr for z in (b'deadlock',b'incomplete protocol',b'bad transaction')),(i,r.stderr[:150])
        print('Rejected missing',op)
def score():
    for row in js('observations.json'):
        i=row['case']
        t=sorted(row['samples'])
        assert len(t)==21
        if i==31:
            import re
            content=(BASE/'step/RingBudget.lean').read_text()
            words=content.split('def samples : List Nat := [')[1].split(']')[0]
            assert list(map(int,re.findall('[0-9]+',words)))==t
        y=st.median(t);p=reference(i)['stream','test'][0][1]
        print(f"{row['op']} {p} ns vs {y:g} ns. Error {(p/y-1)*100:.2f}%. GPU range {min(t):g} to {max(t):g} ns.")
def main():
    if not __debug__:raise RuntimeError('Do not disable assertions')
    a=argparse.ArgumentParser()
    a.add_argument('--proof',action='store_true')
    a.add_argument('--all',action='store_true')
    a.add_argument('--example',action='store_true')
    a.add_argument('--cross',action='store_true')
    a.add_argument('--jobs',type=int,default=2)
    q=a.parse_args()
    integrity()
    count=0
    for i in (31,39):
        for m,b in reference(i):count+=checkFile(i,0,m,b,BASE/f'{i}/ref/{m}-{b}.log')
    print('Checked eight schedules and',count,'grants without using hardware observations')
    if q.proof or q.all or q.example:
        with tempfile.TemporaryDirectory(prefix='ring-')as tmp:
            wd=Path(tmp)
            cpu(wd,not(q.all or q.example))
            if q.all or q.example:
                jobs=[]
                for i in (31,39):
                    gs=cfg(i)['grid'] if q.all else [1,1,1]
                    jobs.extend(itertools.product([wd],[i],range(2 if q.all else 1),['stream','local'],['test','fast'],*[range(t)for t in gs],[q.cross]))
                with ProcessPoolExecutor(max_workers=max(1,min(8,q.jobs)))as pool:
                    total=0
                    for n,k in enumerate(pool.map(checkItem,jobs),1):
                        total+=k
                        if n%32==0:print('Confirmed',n,'of',len(jobs),flush=True)
                print('Rebuilt',len(jobs),'schedules and',total,'grants')
                mutations(wd)
    score()
if __name__=='__main__':main()
