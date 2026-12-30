"""Emit the six untimed programs from the CPU archives. Extract trial records separately."""
from pathlib import Path
import hashlib,json,zipfile
base=Path(__file__).resolve().parents[2]/'docs'/'virtual-b300'
CHIP=[148,2032000,7680,3996000]
F=4500000000000000
def dump(x):return json.dumps(x,separators=(',',':'))+'\n'
def check(z):
    for k,h in json.loads(z.read('SHA256.json')).items():
        assert hashlib.sha256(z.read(k)).hexdigest()==h
def models(m,t,salt):
    for i,r,k,nx,ny,h,width in [
        (8,32,4096,4,1,128,64),
        (25,32,4096,1,1,16,128),
        (37,128,2048,2,1,128,128),
        (52,512,2048,2,2,256,128),
        (54,592,4096,1,1,128,128),
        (55,2432,2048,2,1,256,128)]:
        z=t if i in (8,25)else m
        fn=(f'{i}/code{salt}.txt' if z==t else f'592-{salt}.txt' if i==54 else f'{i}-{r}-{k}-{salt}.txt')
        code=z.read(fn).decode().splitlines()
        cost=z.read(f'{i}/op.cost' if z==t else f'{i}.cost').decode().splitlines()
        _,tag,num,x,y,gz,b,by,bz,l,total,*live=code[0].split()
        assert (int(tag),int(num),int(gz),int(by),int(bz))==(i,0,1,1,1)
        assert len(code)-1==len(cost)==int(l)==int(total)
        result=[]
        for pc,(line,row)in enumerate(zip(code[1:],cost)):
            pos,op,*args=line.split()
            assert int(pos)==pc and op.isalnum()
            result.append([op,*map(int,row.split()),*map(int,args)])
        count=nx*ny
        p=dict(geometry=CHIP,grid=[int(x),int(y),1],block=[int(b),1,1],cluster=[nx,ny,1],program=result)
        if count==1:
            p['params']=([32,16384,2048,0,2*128*16*32,F]if i==25 else [80,16384,16384,8192,2*128*128*32,F])
            if i==54:p['edge']=[r,h]
        else:
            p.update(salt=salt,terms=k,rows=2048 if i==8 else r,cols=r if i==8 else k//2,height=h,width=width,dense=F)
        yield p

def make():
    with zipfile.ZipFile(base/'matrix-replay.zip')as m,zipfile.ZipFile(base/'thin-replay.zip')as t:
        check(m);check(t)
        for salt in (0,1):
            path=base/('matrix-alt.json' if salt else 'matrix-code.json')
            path.write_text(dump(list(models(m,t,salt))))
        obs=sum((json.loads(z.read('observations.json'))for z in [t,m]),[])
        assert [r['case']for r in obs]==[8,25,37,52,54,55]
        assert all(r['primary'] and len(r['samples'])==21 for r in obs)
        (base/'matrix-observations.json').write_text(dump(obs))
        ref=json.loads(m.read('reference.json'))
        ref['8']={k[:-5]:r['head']for k,r in json.loads(t.read('8/checks.json')).items()if k.endswith('-test')}
        ref['25']={('resident'if r['mode']=='local'else r['mode']):r['header']for r in json.loads(t.read('25/checks.json'))if r['policy']=='test'}
        (Path(__file__).parent/'matrix-schedules.json').write_text(dump([ref[str(r['case'])]for r in obs]))
if __name__=='__main__':make()
