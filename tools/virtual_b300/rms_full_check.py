"""Compare every published individual-return record. No duration data."""
from pathlib import Path
import argparse,sys,hashlib,subprocess,os,time,json,tempfile,shutil
from concurrent.futures import ThreadPoolExecutor
from individual_check import collect,rows,FIELDS,calculate
from individual_complete import dataset,sha,digest,blocks,prepare,run,certify
from tick_rows import encode
core='Arbiter Blackwell Decode Control Fabric Flow ReturnPath Individual IndividualRun'.split()
home=Path(__file__).resolve().parent
def build():
    os.environ['LEAN_PATH']='.'
    assert b'version 4.37.1' in subprocess.check_output(['lean','--version'])
    for n in core:
        out=subprocess.check_output(['lean','-j2','-s65536','-o',n+'.olean','-c',n+'.c',n+'.lean'])
        assert b'sorryAx'not in out and b'error:'not in out
        subprocess.run(['leanc','-O3','-DNDEBUG','-c',n+'.c','-o',n+'.o'],check=True)
    subprocess.run(['leanc','-O3','-o','individual',*[n+'.o'for n in core]],check=True)
    return Path('individual').resolve()
def compare(inputs):
    d=Path('independent1')
    want=json.loads(Path('report.json').read_bytes())
    cpp=dataset(d);allrows={}
    for group,count in [('base',24576),('exceptions',640),('single',406)]:
        calc=collect(inputs[group])
        assert calc==cpp[group],group
        for k,v in calc.items():assert allrows.setdefault(k,v)==v
        assert len(calc)==count and want[group]==dict(count=count,grants=sum(x[6]for x in calc.values()),digest=digest(calc))
        print(group,'matches',count)
    assert len(allrows)==25612 and want['unique']==dict(count=25612,fields=18*25612,grants=sum(r[6]for r in allrows.values()),digest=digest(allrows))
    assert digest(allrows)==want['unique']['digest']
    _,bounds=calculate(d)
    assert len(bounds)==8192 and encode(bounds,'Distinct')==Path('IndividualRows.lean').read_text()
    print('All 18 fields match',len(allrows),'distinct inputs and the 8,192 four-column bounds repack byte for byte.')
def cppjobs(jobs,small=False):
    Path('return_parser.hpp').write_bytes(Path('return_cross.cpp').read_bytes().split(b'int main(')[0])
    subprocess.run(['g++','-std=c++17','-O3','split_return.cpp','-o','clock'],check=True)
    pending=[('base',i,8192,jobs,'base')for i in range(jobs)]
    pending.extend(('exceptions',i,i+1,1,'small')for i in (3,4,6,36,37))
    pending.extend([('single',1108,1129,1,'single'),('single',1674,1682,1,'single')])
    if small:pending=[('base',878,879,1,'base'),('exceptions',3,4,1,'small'),('single',1115,1116,1,'single')]
    def work(x):
        label,a,b,step,k=x
        name=Path(f'cpp-{a}-{k}.csv')
        with name.open('wb')as dst:
            subprocess.run(['./clock','stage.txt',str(a),str(b),str(step),'split',k],check=True,stdout=dst)
        return label,name
    result={'base':[],'exceptions':[],'single':[]}
    with ThreadPoolExecutor(jobs)as tp:
        for label,name in tp.map(work,pending):result[label].append(name)
    if small:
        saved=dataset(Path('independent1'))
        for label,names in result.items():
            z=collect(names)
            assert len(z)==dict(base=3,exceptions=128,single=14)[label]
            assert all(saved[label][k]==x for k,x in z.items())
        print('145 C++ checks')
    else:compare(result)
def leanjobs(workers,small=False):
    exe=build();d=Path('independent1')
    if small:
        src=prepare(Path('stage.txt'),d)
        saved=dataset(d)
        for label,k,mask in [('base',878,[]),('exceptions',3,[3,43,125]),('single',1115,[1])]:
            args=[exe,src if label=='exceptions'else 'stage.txt',str(k),str(k+1),'1',*map(str,mask)]
            with Path('trial.csv').open('wb')as dst:subprocess.run(args,stdout=dst,check=True)
            data=collect([Path('trial.csv')])
            assert len(data)==(2 if label=='single'else 3)
            assert all(saved[label][k]==x for k,x in data.items())
        print('8 native Lean checks')
    else:
        labels=['base','exceptions','single']
        run(exe,d,labels,workers)
        assert certify(d,labels)==json.loads(Path('report.json').read_bytes())
        compare({l:[v[-1]for v in blocks(d)if v[0]==l]for l in labels})
def main():
    if not __debug__:raise SystemExit('Enable assertions')
    a=argparse.ArgumentParser()
    a.add_argument('--jobs',type=int,choices=range(1,17),default=2)
    for k in ['smoke','cpp','lean']:a.add_argument('--'+k,action='store_true')
    p=a.parse_args()
    with tempfile.TemporaryDirectory()as td:
        try:
            os.chdir(td)
            for k,h in json.loads((home/'manifest.json').read_bytes()).items():
                assert not Path(k).is_absolute()and '..'not in Path(k).parts
                b=(home/k).read_bytes()
                assert sha(b)==h,k
                Path(k).parent.mkdir(parents=True,exist_ok=True);Path(k).write_bytes(b)
            assert sha(Path('stage.txt').read_bytes())=='22d46f17cb16371775af41e98c9fe829a65427663bd370f31cfa0c181e6fe77b'
            compare({k:[Path('native-'+k+'.csv')]for k in ('base','exceptions','single')})
            if p.smoke or p.cpp:cppjobs(p.jobs,not p.cpp)
            if p.smoke or p.lean:leanjobs(p.jobs,not p.lean)
        finally:os.chdir(home)
if __name__=='__main__':main()
