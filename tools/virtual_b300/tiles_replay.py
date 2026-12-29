"""Local CPU replay. Standard-library Python plus the pinned Lean release."""
import csv, hashlib, json, os, shutil, subprocess, sys, tempfile
from pathlib import Path
from tile_cross import check, dispatch, predict
from tile_score import summarize
HERE=Path(__file__).resolve().parent
def read(name):return json.loads((HERE/name).read_bytes())
def call(cmd,cwd):
    r=subprocess.run(cmd,cwd=cwd,text=True,capture_output=True,env={**os.environ,'LEAN_PATH':str(cwd)})
    if r.returncode or 'sorry' in r.stdout or 'sorry' in r.stderr:
        raise RuntimeError((cmd,r.stdout[-1200:],r.stderr[-1200:]))
    return r.stdout
def proof_join(rows):
    out=[]
    for row in rows:
        a=row['actual'];best=a.index(min(a))
        x=[[row[k][j]for k in ('resident','cold','stream')] for j in range(3)]
        for j in range(3):
            if j==best or not all(y<z for i in range(3)if i!=j for y,z in zip(x[j],x[i])):continue
            q=3-j-best
            ts=['⟨'+','.join(map(str,x[i]))+'⟩'for i in [j,best,q]]
            out.append('  ⟨'+','.join(map(str,[row['rows'],j,best,*ts,a[j],a[best],a[q]]))+'⟩')
    data='def cases : List Failure := [\n'+',\n'.join(out)+']'
    assert len(out)==5 and data in (HERE/'TileOrder.lean').read_text(encoding='utf8')
    [x]=[z for z in rows if z['rows']==304]
    assert x['actual'][:2]==[10912,7872] and x['cold'][:2]==[3494,5112]
    [s]=[z for z in read('samples.json')if z['rows']==1392]
    assert min(t[2]for t in s['rounds'])==13216 and max(t[1]for t in s['rounds'])==12992
    assert sum(100*t[2]>103*t[1]for t in s['rounds'])==40
    certificate=(HERE/'TileTraffic.lean').read_text()
    denied=[]
    for sample in read('samples.json'):
        m=sample['rows']
        code=dispatch(m)[0]
        if code not in [39,54]:continue
        height=64 if code==39 else 128
        n=(m+height-1)//height
        bound=max(z[0]for z in sample['rounds'])
        inputs=m*4096*16+2048*4096*n
        if 8000*bound<inputs:
            denied.append(m)
            assert f'8000*{bound} < input {m} {height} {n} 16' in certificate
            if m==1120:assert inputs-bound*8000==51865792
    assert denied==[480,736,912,1040,1072,1120]
    print('Six transfer counterexamples verified, 246/246 individual activities below the required time')
    print('Five order counterexamples and the 304-row inversion match the certificate')
def replay():
    # The prediction process runs before any measurement file is copied.
    with tempfile.TemporaryDirectory(prefix='fp8-')as p:
        d=Path(p)
        mods='Arbiter Blackwell Decode Control Fabric TileStep TileDispatch TileRun'.split()
        for name in ['rows.txt','lean-toolchain']+[x+'.lean'for x in mods]:
            shutil.copyfile(HERE/name,d/name)
        version=call(['lean','--version'],d)
        print(version.strip())
        assert '4.37.1' in version
        def build(name,executable=False):
            cmd=['lean','-j','2','-o',name+'.olean']
            if executable:cmd+=['-c',name+'.c']
            msg=call(cmd+[name+'.lean'],d)
            if executable:call(['leanc','-O2','-c',name+'.c','-o',name+'.o'],d)
            return msg
        for name in mods:build(name,True)
        call(['leanc','-O2',*[x+'.o'for x in mods],'-o','predict'],d)
        report=call([str(d/'predict'),'rows.txt'],d)
        assert report==(HERE/'forecast.csv').read_text()
        print('Lean reproduced 288 schedules with only row counts as variable inputs')
        for name in ['Conserve','TileProof','TileOrder','TileTraffic']:
            shutil.copyfile(HERE/(name+'.lean'),d/(name+'.lean'))
            for line in build(name).splitlines():
                if 'axiom' in line:print(line)
def main(args):
    if not __debug__:raise SystemExit('Use python3 without -O')
    if args and args[0]=='--rows':
        m=int(args[1])
        if m<80 or m>8192 or m%16:raise SystemExit('Choose a multiple of 16 in [80,8192]')
        for name,code in zip(['block','axis','MX'],dispatch(m)):
            print(name,code,{mode:predict(m,code,mode)['ns']for mode in ('resident','cold','stream')},'ns')
        return
    assert args in ([],['--lean'])
    if args:replay()
    for file,h in read('SHA256.json').items():
        assert hashlib.sha256((HERE/file).read_bytes()).hexdigest()==h,file
    check(HERE)
    batch=list(csv.DictReader((HERE/'forecast.csv').read_text().splitlines()))
    rows,scores=summarize(batch,read('samples.json'))
    assert rows==read('table.json')and scores==read('scores.json')
    proof_join(rows)
if __name__=='__main__':main(sys.argv[1:])
