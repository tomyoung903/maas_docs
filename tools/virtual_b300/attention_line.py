"""Prove a model limit, keeping the simulator independent of every time sample."""
from pathlib import Path
from statistics import median
from zipfile import ZipFile
import json,hashlib,sys,tempfile,subprocess,os,shutil
from clock_report import module
from clock_envelope import test
def digest(b):return hashlib.sha256(b).hexdigest()
def pack(v):return (json.dumps(v,sort_keys=True,separators=(',',':'))+'\n').encode()
def data(archive):
    p=Path(archive)
    assert digest(p.read_bytes())=='28f999d53e662489d99d982a0274102b057c1a6d5e6f66dfcc507e4ae47ac5a4'
    with ZipFile(p)as z:
        t=json.loads(z.read('data/times.json'))
        fb=z.read('frozen/attention255/predictions.json')
        assert digest(fb)=='6bff75e604e801b3e217444ddcbed2025f8da4d9adfb86b39e868a35377f3e97'
        f=json.loads(fb)
        shapes=json.loads(z.read('data/shapes.json'))
    records=[]
    assert set(t['rows'])==set(f)==set(shapes)
    for key,x in sorted(f.items(),key=lambda row:row[1]['case']):
        s=shapes[key];label=t['rows'][key]
        assert s['op']=='at_sdpa'and x['case']==len(records)
        assert s['d']%128==0
        nodes=s['nodes']
        first=nodes[0]
        assert len(nodes)==len(x['stage'])and len(nodes)in(1,2)
        assert len(label['samples'])%2==1
        assert all(type(v)==int and v>0 for v in label['samples'])
        row=dict(id=x['case'],run=t['sources'][label['source']],tokens=s['t'],heads=s['d']//128,
            entry=first['sig'],stages=len(nodes),samples=label['samples'])
        for k in ['stream','local']:
            q=x[k][0]
            assert q==sum(a[k]['ticks']for a in x['stage'])>0
            row[k]=q
        records.append(row)
    return records
def generate(records):
    assert len(records)==255 and sum(len(q['samples'])for q in records)==5975
    selections=dict(All=records,
        Width=[r for r in records if r['run']=='width4'and r['entry']=='9b12e177c5456834f470b661'and r['stages']==1],
        Edge=[r for r in records if r['run']=='edges4'and r['entry']=='e862025ec75c4c97176f9e07'and r['stages']==1])
    assert list(map(len,selections.values()))==[255,48,81]
    plan={};meta={}
    for group,src in selections.items():
        for field in ['stream','local']:
            for kind in ['Range','Median']:
                name=group+field.title()+kind
                rows=[]
                for r in src:
                    samples=r['samples'];v=median(samples)
                    lo,hi=(min(samples),max(samples))if kind=='Range'else(v,v)
                    rows.append([r[field],lo,hi])
                plan[name]=rows
                meta[name]=dict(group=group,field=field,kind=kind,count=len(src))
    text,info=module('AttentionLine',plan)
    allcases={}
    for key,z in info.items():
        w=meta[key]
        items=[]
        for i in z['active']:
            r=selections[w['group']][i]
            x,lo,hi=plan[key][i]
            items.append(dict(id=r['id'],x=x,lo=lo,hi=hi))
        allcases[key]=dict(**w,limit=z['worst'],pair=z['pair'],shape=z['bound'],items=items)
    return text.encode(),pack(allcases)
def verify():
    for k,h in json.loads(Path('CHECKSUMS.json').read_bytes()).items():
        assert digest(Path(k).read_bytes())==h,k
    rows=json.loads(Path('readings.json').read_bytes())
    if '--source'in sys.argv:
        original=data(sys.argv[sys.argv.index('--source')+1])
        assert original==rows
        print('Matched all individual readings and both clocks to the archived experiment.')
    text,b=generate(rows)
    assert text==Path('AttentionLine.lean').read_bytes()
    assert b==Path('bounds.json').read_bytes()
    for k,r in json.loads(b).items():
        x,y=r['limit'];m,n=r['pair']
        print(k,r['shape'],[q['id']for q in r['items']],f'{100*x/y:.6f}%',f'pairs {100*m/n:.6f}%')
    if '--test'in sys.argv:test()
    if '--lean'in sys.argv:
        with tempfile.TemporaryDirectory()as tmp:
            for k in ['ClockEnvelope','PairClock','AttentionLine']:
                src=Path(k+'.lean')
                assert all(word not in src.read_text()for word in ['sorry','unsafe','native_decide','axiom '])
                shutil.copy(src,tmp)
                q=subprocess.run(['lean','-j1','-s65536','-o',k+'.olean',src.name],env=dict(os.environ,LEAN_PATH=tmp),cwd=tmp,capture_output=True,text=True)
                print(q.stdout,q.stderr,sep='',end='',flush=True)
                assert q.returncode==0 and 'sorryAx'not in q.stdout
if __name__=='__main__':
    assert __debug__
    verify()
