"""Export placement decisions and untimed templates separately from past observations."""
from pathlib import Path
import json,hashlib
def read(p):return json.loads(p.read_bytes())
def export(root,d):
    def checked(p,h):
        assert hashlib.sha256(p.read_bytes()).hexdigest()==h,p
        return read(p)
    old=checked(root/'frozen/allfp1/forecast.json','c616ed03459de27dab5b859c92f3a9377ab94b5b84105e362771f5b965e9c921')
    new=checked(root/'frozen/packed1/projection.json','ab535cfd03ae175ed673ebb88698a8eb5202a6f2f1f1dd9fc52ab4819d92e0a9')
    schedules={}
    for group,limit in [('coop1',37),('packed1',33)]:
        p=root/'frozen'/group
        data=checked(p/'forecast.json',read(p/'seal.json')['sha256']['forecast.json'])
        for x in data:
            if x['tag']!=52:continue
            n,t=x['workers'],x['tiles']
            assert n==min(t,limit) and t==(x['m']+255)//256*8
            claims=x['submitted']
            assert [j for j,k,u in claims]==list(range(n,t))
            assert [u for j,k,u in claims]==sorted(u for j,k,u in claims)
            a=[[k,u]for j,k,u in claims]
            assert [1+sum(i==j for j,u in a)for i in range(n)]==[z[12]for z in x['summary']]
            schedules[limit,x['m'],x['mode']]=dict(ticks=x['ticks'],ns=x['ns'],claims=a)
    cases={}
    for i,(a,b)in enumerate(zip(old,new)):
        m=a['rows'];mode=a['mode'];j=(i//3)%3
        assert a['code']==b['code'] and m==b['rows']and mode==b['mode']
        row=cases.setdefault(m,{}).setdefault(mode,dict(code=[],ns=[],ticks=[]))
        assert len(row['code'])==j
        row['code'].append(a['code']);row['ns'].append(a['ns']);row['ticks'].append(a['ticks'])
        if a['code']==52:
            q=schedules[37,m,mode]
            assert (a['ns'],a['ticks'])==(q['ns'],q['ticks'])
            v=schedules[33,m,mode]
            assert (b['ns'],b['ticks'])==(v['ns'],v['ticks'])
            row.update(base=q['claims'],packed=v['claims'],limited=v['ns'],limitedTicks=v['ticks'])
        else:assert a==b
    assert len(cases)==32 and len(schedules)==186
    for k in ('resident','cold','stream'):
        for slots in [33,37]:
            def decision(m):
                row=cases[m][k];a=row['ns'].copy()
                if slots==33 and 'limited'in row:a[1]=row['limited']
                return a.index(min(a))
            print(k,slots,''.join('BAM'[decision(m)]for m in sorted(cases)))
    use=root/'frozen/shape1/model'
    inputs={k:[(use/f'{k}.program').read_text(),(use/f'{k}.control').read_text()]for k in (24,37,39,52,54,55)}
    for f,chunk in [('packing-code',inputs),('packing-schedules',cases)]:
        path=d/(f+'.json')
        path.write_text(json.dumps(chunk,separators=(',',':'))+'\n')
        print(f,len(path.read_bytes()),hashlib.sha256(path.read_bytes()).hexdigest())
if __name__=='__main__':
    import sys
    export(Path(sys.argv[1]),Path(sys.argv[2]))
