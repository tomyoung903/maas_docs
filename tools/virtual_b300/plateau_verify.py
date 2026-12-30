"""Cold verification of the adaptive timing threshold."""
from pathlib import Path
import csv,sys,hashlib,json,os,subprocess,tempfile,shutil
from range_inputs import write,rows
from plateau_data import compose

def check(root):
    obs=json.loads((root/'capacity.json').read_bytes())['rows']
    with (root/'checked.csv').open()as f:
        endpoints=[{k:int(v)for k,v in r.items()}for r in csv.DictReader(f)]
    args=rows(root)
    assert len(endpoints)==128
    for x,z in zip(args,endpoints,strict=True):
        assert [x[0],*x[-5:]]==[z[k]for k in ['id','lo','hi','ticks','hits','extra']]
        assert z['requests']==obs[x[0]]['requests']
        if z['lo']>=56636416:assert z['ticks']==obs[x[0]]['ticks']
    assert sum(z['requests']for z in endpoints)==5151744
    assert sum(z['extra']for z in endpoints if z['lo']==56636416)==47308800
    assert sum(z['ticks']!=obs[z['id']]['ticks']for z in endpoints)==7
    assert compose(root/'capacity.json',root/'checked.csv')==(root/'PlateauData.lean').read_text()
    print('128 ranges, 5,151,744 paired requests. Checked the 56,636,416-byte timing boundary.',flush=True)
def full(d,t):
    def run(*cmd,**kw):
        subprocess.run(cmd,cwd=t,env={**os.environ,'LEAN_PATH':str(t)},check=True,**kw)
    for filename in ['programs.json','capacity.json','window.mjs','scan.mjs','lean-toolchain']:
        shutil.copyfile(d/filename,t/filename)
    run('node','scan.mjs')
    write(t)
    for filename in ['ranges.txt','windows.json']:
        assert (d/filename).read_bytes()==(t/filename).read_bytes()
    native='Blackwell Decode Arbiter Control Fabric Placement Roster RangePanels RangeRun'.split()
    pure='LRUStack HitWindow Plateau PlateauData'.split()
    for name in native+pure:
        k=name+'.lean';shutil.copyfile(d/k,t/k)
        extra=['-c',name+'.c']if name in native else []
        run('lean','-j2','-s65536','-o',name+'.olean',*extra,k)
        if extra:run('leanc','-O3','-c',name+'.c','-o',name+'.o')
    run('leanc','-O3',*[name+'.o'for name in native],'-o','ranger')
    q=json.loads((d/'programs.json').read_bytes())['placement']
    (t/'traces.txt').write_text(''.join(' '.join(map(str,r))+'\n'for r in q))
    with (t/'checked.csv').open('wb')as f:run('./ranger','ranges.txt','traces.txt',stdout=f)
    assert (t/'checked.csv').read_bytes()==(d/'checked.csv').read_bytes()
    print('Native endpoint reruns matched all 128 intervals byte for byte.')
def main():
    if not __debug__:raise SystemExit('Enable assertions.')
    assert set(sys.argv[1:])<={'--full'}
    d=Path(__file__).resolve().parent
    for k,h in json.loads((d/'SHA256.json').read_bytes()).items():
        assert hashlib.sha256((d/k).read_bytes()).hexdigest()==h,k
    check(d)
    if '--full'in sys.argv:
        with tempfile.TemporaryDirectory()as td:full(d,Path(td))
if __name__=='__main__':main()
