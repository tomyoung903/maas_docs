"""Export the anonymous schedule run and its separate validation records."""
from joint_export import VB,WEB,dump,sha,bundle
import csv,json,sys,io,struct
from math import ceil
from pathlib import Path
HERE=Path(__file__).resolve().parent

def export():
    src=VB/'frozen/schedule1'
    assert sha((src/'seal.json').read_bytes())=='42638921eb6501b07e07982e3b43c34e92dee6b494726eb5beef988b102a4a25'
    files={}
    for name,h in json.loads((src/'seal.json').read_bytes())['sha256'].items():
        files[name]=(src/name).read_bytes()
        assert sha(files[name])==h
    assert files['launch.txt']==(WEB/'duels-paths.txt').read_bytes()
    for f in ('SenseData.lean','Sense.lean','sense_emit.py'):files[f]=(VB/'step'/f).read_bytes()
    files['repeats.json']=(VB/'validation/schedule1/repeats.json').read_bytes()
    assert sha(files['repeats.json'])=='c629bcedc11cfcda34c2ade639d4b6f58292e83cf12025f5b50ba9e8d3a73a26'
    sys.path.insert(0,str(VB/'step'))
    from swiglu_link import emit
    files['swiglu_link.py']=(VB/'step/swiglu_link.py').read_bytes()
    files['SwSuite.lean']=emit(sorted(int(p.stem)for p in (src/'witness').glob('[0-9]*.txt'))).encode()
    files['README.md']=(HERE/'schedule_readme.md').read_bytes()
    files['replay.py']=(VB/'step/schedule_replay.py').read_bytes()
    bundle('schedule-replay.zip',files)
    # One byte for most instruction deltas. The escape carries a little-endian u16.
    program=json.loads(files['cases.json'])
    clocks=list(csv.DictReader(io.StringIO(files['flow.csv'].decode())))[1::2]
    perf=json.loads((WEB/'duels-results.json').read_bytes())['pairs']
    proof={};entries={};blob=bytearray()
    for row in files['lean.csv'].decode().splitlines():
        t,begin,finish,amount,issues,reuse=map(int,row.split())
        assert begin==103 and finish==103+(32512*t+4994)//4995
        proof[t]=[finish,reuse]
        start=len(blob)
        lines=files[f'witness/{t}.txt'].decode().splitlines()
        assert len(lines)==8*ceil(t/148)
        for line in lines:
            times=list(map(int,line.split()))
            assert len(times)==213
            prev=0
            for z in times:
                diff=z-prev
                if diff<255:blob.append(diff)
                else:blob.extend(struct.pack('<BH',255,diff))
                prev=z
        entries[t]=[start,len(blob)]
    assert len(entries)==31
    pipes='fp sfu exchange integer conversion uniform control memory'.split()
    code=[]
    for line in files['witness/path.txt'].decode().splitlines():
        p,k,d,b,f=line.split()
        code.append([pipes.index(p),k,int(d),int(b),int(f)])
    grid=[]
    for j,(a,b)in enumerate(zip(program[::2],program[1::2],strict=True)):
        op=a['op'];t=a['t']
        assert a['t']==b['t']==perf[j]['t'] and op==perf[j]['opA']
        lane={'v_rope':2300,'v_rms':1084 if a['node']['block'][0]==512 else 758,'v_swiglu':988}[op]
        ports=lane*ceil(t/148)
        hbm=ceil(a['sectors']*32*2032/7672320)
        fifo=int(clocks[2*j+1]['ticks'])
        best=proof[t][0]if op=='v_swiglu'else fifo
        assert max(ports,hbm)-best>=46
        grid.append([a['family'],t,ports,hbm,fifo,best,max(ports,hbm)-best])
    assert len(grid)==95 and sum(max(p,m)>f for _,_,p,m,f,_,_ in grid)==81
    assert min(x[-1]for x in grid)==46
    o=io.StringIO()
    w=csv.writer(o,lineterminator='\n')
    w.writerow(['family','rows','vLLM_local_floor_ticks','vLLM_link_floor_ticks','FlashInfer_age_ticks','FlashInfer_witness_ticks','minimum_lead_ticks'])
    w.writerows(grid)
    (WEB/'schedule-95.csv').write_text(o.getvalue())
    samples=json.loads(files['repeats.json'])
    for s in samples:
        [v]=[p for p in perf if p['family']=='swiglu' and p['t']==s['t']]
        assert s['order']==v['samples']['first']
        for k in ('A','B'):assert v['samples'][k]==[r[5]for r in s[k]]
    (WEB/'schedule-table.bin').write_bytes(blob)
    (WEB/'schedule-program.json').write_bytes(dump(dict(entries=entries,code=code)))
    (WEB/'schedule-results.json').write_bytes(dump(dict(grid=grid,proof=proof,samples=samples)))
    for name in ['Sense.lean','SwLaw.lean','SwWitness.lean','Budget.lean','SwSuite.lean']:(WEB/name).write_bytes(files[name]if name in files else (VB/'step'/name).read_bytes())
    print('schedules',len(entries),'encoded bytes',len(blob),'evaluated pairs',len(grid))

if __name__=='__main__':export()
