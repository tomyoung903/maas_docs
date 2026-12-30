"""Rebuild two-stage CUDA graph schedules from untimed projections on CPU."""
import csv,hashlib,json,os,sys,subprocess,statistics,shutil
from pathlib import Path
from tempfile import TemporaryDirectory
from concurrent.futures import ThreadPoolExecutor
from collections import Counter
BASE=Path(__file__).resolve().parent
sys.path.insert(0,str(BASE))
from fabric_cross import launches,simulate,ceil
IDS=(40,50,51,53)
SCENARIOS=('0-2','1-2','0-1','1-3')
def need(test,reason):
    if not test:raise ValueError(reason)

def read(name):return json.loads((BASE/name).read_bytes())

def command(d,*args,bad=False):
    res=subprocess.run(args,env=dict(os.environ,LEAN_PATH=str(d)),cwd=d,stdout=subprocess.PIPE,stderr=subprocess.PIPE,timeout=3600)
    if bad:
        need(res.returncode!=0,'unexpected success')
        return res.stderr
    if res.returncode or any(token in res.stdout for token in [b'sorryAx',b'declaration uses',b'Lean.ofReduceBool']):
        raise RuntimeError(str(args)+' '+res.stdout[-1200:].decode()+' '+res.stderr[-1200:].decode())
    return res.stdout

def compile_all(d,detail):
    for p in [*BASE.glob('*.lean'),BASE/'lean-toolchain']:shutil.copy(p,d/p.name)
    need(b'4.37.1' in command(d,'lean','--version'),'Lean version')
    built=set()
    for name,chain in [('clock','Arbiter Blackwell Decode Control Fabric FabRun'),
                       ('mask','Mask MaskRun'),('flight','Scalar Route Reciprocal Payload ExitIf Count SplitRcp SplitMain'),
                       ('grid','Scalar Route Reciprocal Payload ExitIf Count SplitRcp Sector SplitGrid')]:
        if name!='clock'and not detail:continue
        modules=chain.split()
        for m in modules:
            if m in built:continue
            log=command(d,'lean','-j2','-s65536','-o',m+'.olean','-c',m+'.c',m+'.lean')
            if log:print(log.decode().strip(),flush=True)
            command(d,'leanc','-O3','-c',m+'.c','-o',m+'.o')
            built.add(m)
        command(d,'leanc','-O3',*[m+'.o'for m in modules],'-o',name)
    if detail:
        for m in ('Subtract','SplitLaw'):print(command(d,'lean','-j2','-s65536',m+'.lean').decode().strip(),flush=True)

def routes(data):
    out={}
    for row in data.decode().splitlines():
        k,*v=row.split()
        if k=='D':
            i,j,count,warps,n=map(int,v)
            need((i,j)not in out,'duplicate')
            out[i,j]=dict(n=n,warps=warps,count=count,paths=[],ids=[],groups={})
            a=out[i,j]
        elif k=='R':
            spans=[list(map(int,pair.split('-')))for pair in v[3].split(',')]
            seq=[pc for lo,hi in spans for pc in range(lo,hi)]
            need(int(v[0])==len(a['paths'])and len(seq)==int(v[2]),'interval')
            a['paths'].append(seq)
        elif k=='O':
            need(len(v)==a['warps']and not a['ids'],'warps')
            a['ids']=[(int(t),)*32 for t in v]
        elif k=='L':
            w,*lanes=map(int,v)
            need(len(lanes)==32 and len(set(lanes))>1 and lanes[0]==a['ids'][w][0],'lane mask')
            a['ids'][w]=tuple(lanes)
        else:raise ValueError(row[:100])
    for a in out.values():
        need(len(a['paths'])==a['n'] and sum(len(set(x))>1 for x in a['ids'])==a['count'],'path count')
        for lanes in a['ids']:a['groups'].setdefault(lanes,len(a['groups']))
    need(list(out)==[(i,j)for i in IDS for j in (0,1)],'launch identities')
    return out

def join(i,table):
    d=BASE/str(i);instructions=[]
    out=iter((d/'join.out').read_text().splitlines())
    for j in (0,1):
        a=table[i,j]
        tag=2*i+j
        instructions.append(['K',tag])
        for n,p in enumerate(a['paths']):instructions.append(['S',n,*p])
        a['masks']=[]
        for lanes,g in a['groups'].items():
            instructions.append(['G',g,*lanes])
            key,z,h,lead,*rest=next(out).split()
            need(key=='M' and int(z)==tag and int(h)==g and int(lead)in lanes,'lead')
            pcs=a['paths'][int(lead)];masks=list(map(int,rest))
            need(len(pcs)==len(masks)and all(0<v<2**32 for v in masks),'mask shape')
            for k,r in enumerate(lanes):
                need([pc for pc,m in zip(pcs,masks)if m>>k&1]==a['paths'][r],'scalar path')
            a['masks'].append((pcs,masks))
    need(next(out,None)is None,'trailing masks')
    need(('\n'.join(' '.join(map(str,row))for row in instructions)+'\n').encode()==(d/'join.txt').read_bytes(),'joins')

def address_shape(t,i,name):
    lines=iter((BASE/str(i)/('space-'+name+'.txt')).read_text().splitlines())
    for j in (0,1):
        d=t[i,j]
        header=next(lines).split()
        need(header[0]=='P'and int(header[1])==2*i+j and int(header[-1])==len(d['groups']),'address tag')
        prices=read(str(i)+'/price'+str(j)+'.json')
        need(list(map(int,header[3:-1]))==prices['grid']+prices['block'],'geometry')
        mem={pc for pc,pipe,*_ in prices['resource']if pipe=='memory'}
        for pcs,bits in d['masks']:
            h=next(lines).split();need(h[0]=='R','path header')
            wanted=[p for p,pc in enumerate(pcs)if pc in mem];seen=[]
            for k in range(int(h[1])):
                pos,pc,op,*_=next(lines).split()
                p=int(pos)
                need(pcs[p]==int(pc),'pc')
                base,_,suffix=op.partition(':')
                need(bits[p]==int(suffix or '4294967295'),'address path mask')
                if base in ('gl','gs','cp','sl','ss'):seen.append(p)
            need(wanted==seen,'memory slice coverage')
        z,*v=next(lines).split()
        need(z=='O'and list(map(int,v))==[d['groups'][q]for q in d['ids']],'warp order')
    need(next(lines,None)is None,'trailing addresses')
def assemble(t,i):
    out=[]
    f=iter((BASE/str(i)/'audit').read_text().splitlines())
    for j in range(2):
        a=t[i,j]
        data=read(str(i)+'/price'+str(j)+'.json')
        price={pc:rest for pc,*rest in data['resource']}
        w=4
        b=data['grid'][0]*data['grid'][1]*data['grid'][2]
        need(data['block']==[128,1,1] and b*w==a['warps'],'grid')
        cap=data['resident']*148
        h=next(f).split();need(h[:3]==['A',str(2*i+j),str(b)],'audit')
        h=next(f).split();need(h[:4]==['M',str(2*i+j),str(b*w),str(b*w)],'packet header')
        n=int(h[-1]);links=[]
        out.append('K 4 %d %d %d'%(b,n,ceil(b,cap)))
        for k in range(n):
            row=next(f).split();need(row[0]=='T','packet')
            route=int(row[1]);links.append(route)
            pcs,ms=a['masks'][route]
            items=iter(row[2:])
            out.append('P '+str(len(pcs)))
            for pc,lanes in zip(pcs,ms):
                pipe,kind,work,count,bits,pred=price[pc]
                if pipe=='memory':
                    mask,sectors,rounds=map(int,next(items).split('/'))
                    need((mask&~lanes)==0 and (pred or mask==lanes),'memory predicate')
                    if mask==0:
                        need(sectors==rounds==0,'suppressed')
                        pipe,kind,work,count='control','alu',1,0
                    else:
                        need((sectors>0)==(kind in ('copy','store','load')),'global service')
                        need((rounds>0)==(kind in ('copy','shared')),'local service')
                        work=max(work,rounds)if sectors else 1
                        count=32*sectors if sectors else 128*rounds
                out.append(' '.join(map(str,[pipe,kind,work,count,bits])))
            need(next(items,None)is None,'extra packet')
        if n==1:ids=[0]*(b*w)
        else:
            z,*v=next(f).split();need(z=='O','order')
            ids=list(map(int,v))
        need([links[k]for k in ids]==[a['groups'][v]for v in a['ids']],'packet order')
        ctas=[tuple(ids[v:v+w])for v in range(0,b*w,w)]
        for start in range(0,b,cap):
            batch=ctas[start:start+cap]
            groups=Counter(tuple(batch[k::148])for k in range(min(148,len(batch))))
            out.append('W '+str(len(groups)))
            for group,reps in groups.items():out.append('G '+str(reps)+' '+' '.join(str(v)for q in group for v in q))
    need(next(f,None)is None,'extra records')
    return out

def detail_check(d,all_modes):
    modes=SCENARIOS if all_modes else SCENARIOS[:1]
    for i in IDS:
        root=BASE/str(i)
        need(command(d,'./mask',root/'join.txt')==(root/'join.out').read_bytes(),'Lean mask verification')
        err=command(d,'./grid',root/'wrong-space-0-2.txt',root/'wrong-roles-0-2.txt',bad=True)
        need(err.decode().strip()==next(r['diagnostic']for r in read('counterexample.json')if r['case']==i),'negative test')
    def run(m):
        code=BASE/'controls'/('p-'+m+'.txt')
        out=command(d,'./flight',code,'launch','--lanes')
        need(out==(BASE/'paths.out').read_bytes(),'lane control')
        print('checked lanes',m,flush=True)
        for i in IDS:
            root=BASE/str(i)
            out=command(d,'./grid',root/('space-'+m+'.txt'),root/('roles-'+m+'.txt'))
            need(out==(root/'audit').read_bytes(),'ownership audit')
            print('checked addresses',m,i,flush=True)
    with ThreadPoolExecutor(max_workers=2)as pool:list(pool.map(run,modes))

def main():
    opts=set(sys.argv[1:])
    need(__debug__ and opts<={'--python','--detail','--all'} and not ('--python'in opts and len(opts)>1),'options')
    detail=bool(opts&{'--detail','--all'})
    for k,h in read('SHA256.json').items():
        need(hashlib.sha256((BASE/k).read_bytes()).hexdigest()==h,k)
    t=routes((BASE/'paths.out').read_bytes())
    out=['B 148 2032000 7680 3996000']
    for i in IDS:
        join(i,t)
        for m in SCENARIOS:address_shape(t,i,m)
        out+=assemble(t,i)
    need(('\n'.join(out)+'\n').encode()==(BASE/'launch.txt').read_bytes(),'assembly')
    print('reconstructed eight launch programs from masks, resources and memory requests',flush=True)
    if '--python'not in opts:
        with TemporaryDirectory(dir=BASE)as tmp:
            d=Path(tmp)
            compile_all(d,detail)
            if detail:detail_check(d,'--all'in opts)
            raw=command(d,'./clock',BASE/'launch.txt')
            need(raw==(BASE/'fabric.csv').read_bytes(),'Lean times')
    got=[simulate(p,mode)for p in launches(BASE/'launch.txt')for mode in ('local','stream')]
    want=list(csv.reader((BASE/'fabric.csv').read_text().splitlines()))[1:]
    need(len(got)==len(want)==16 and all(list(map(str,a))==b for a,b in zip(got,want)),'independent schedules')
    print('matched',sum(r[8]for r in got),'transitions',sum(r[3]for r in got),'warp issues')
    for i,ob in enumerate(read('observations.json')):
        need(ob['case']==IDS[i],'observation ID')
        for k in (0,1):
            one,two=got[4*i+k],got[4*i+2+k]
            ns=ceil((one[9]+two[9])*1000,2032)
            need(ns==read('graphs.json')[2*i+k]['ns'],'graph rounding')
            print(ob['case'],one[1],'ns',ns,'median',statistics.median(ob['samples']))
    from split_gap import make
    need(make(read('observations.json'),read('graphs.json'))==(BASE/'SplitGap.lean').read_text(),'trial proof data')
    if '--python' not in opts:
        print(command(BASE,'lean','SplitGap.lean').decode(),end='')
if __name__=='__main__':main()
