"""Extend the immutable original 49 with checked paths. Preserve the prior release."""
from joint_export import VB,WEB,sha,dump,samples,bundle
from pathlib import Path
import csv,io,json,statistics,zipfile,re
pinned='27571d7921e89e250a740718b4fe0f7d99a596805e242421e14ed88cd91bcc05'
def make():
    src=WEB/'joint-replay.zip'
    assert sha(src.read_bytes())==pinned
    files={}
    with zipfile.ZipFile(src)as z:
        hashes=json.loads(z.read('SHA256.json'))
        for k,h in hashes.items():
            b=z.read(k)
            assert sha(b)==h
            if k.startswith(('joint/','alt/')):files[k.replace('joint/','full/')]=b
    labels=json.loads(files.pop('full/activity.json'))
    assert len(labels)==49
    def add(k,b,same=False):
        dest='full/'+k
        if same:
            lines=b.splitlines()
            assert lines[0]==files[dest].splitlines()[0]
            b=b'\n'.join(lines[1:])+b'\n'
        assert files[dest].endswith(b'\n')
        files[dest]+=b
    observed=samples()
    def rows(blob):return list(csv.DictReader(blob.decode().splitlines()))
    for tag,folder in [('gather1','gather'),('reduce1','reduce'),('norm1','norm'),('route1','router'),('attn1','attention')]:
        f=VB/'frozen'/tag
        v=VB/'validation'/tag
        hashes=json.loads((f/'seal.json').read_bytes())['sha256']
        def read(k):
            b=(f/k).read_bytes()
            assert sha(b)==hashes[k],k
            return b
        def op(k,b):files['operators/'+folder+'/'+k]=b
        add('launch.txt',read('launch.txt'),True)
        lines=read('fabric.csv').splitlines()
        # The source seal numbers launches locally. Renumber the checks only.
        cat=[lines[0]]+[str(int(k.split(b',')[0])+len(labels)).encode()+b','+k.split(b',',1)[1]for k in lines[1:]]
        add('fabric.csv',b'\n'.join(cat)+b'\n',True)
        extra='one/' if tag=='route1'else ''
        if folder=='gather':
            for j in ['0','1']:
                prefix=j+'/'
                sp=read(prefix+'space.txt').rsplit(b'\nP 8 ',1)[1]
                add('space'+j+'.txt',b'P 18 '+sp)
                b=read(prefix+'bounds.txt').splitlines()
                add('bounds'+j+'.txt',b''.join(b'18 '+l[2:]+b'\n'for l in b if l.startswith(b'8 ')))
                op('control'+j+'.txt',read(prefix+'control.txt'))
                if j=='1':assert read(prefix+'routes.txt')==read('0/routes.txt')
            op('routes.txt',read('0/routes.txt'))
            for key in ['packets.txt','bounds.csv']:assert read('0/'+key)==read('1/'+key)
            packets=b'M 18 '+read('0/packets.txt').rsplit(b'\nM 8 ',1)[1]
            hr=read('0/bounds.csv').splitlines()
            foot=hr[0]+b'\n18,'+hr[-1].split(b',',1)[1]+b'\n'
            domains={'18':['valid-indices']}
        else:
            for j in ['0','1']:
                for name in ['space','bounds']:
                    k=name+j+'.txt'
                    data=read(extra+k)
                    add(k,data)
                    if name=='space':op(k,data)
                op('roles'+j+'.txt',read('roles'+j+'.txt'))
                op(j+'.txt',read(j+'.txt'))
            for name in ['bounds{}.csv','coverage{}.out','space{}.out']:
                assert read(extra+name.format(0))==read(extra+name.format(1))
            op('coverage.out',read(extra+'coverage0.out'))
            packets=read(extra+'space0.out')
            foot=read(extra+'bounds0.csv')
            domains=json.loads(read('domains.json'))
            if folder=='router':
                for name in ['checks.sha256','orders.txt']:op(name,read(name))
            else:
                for name in ['join.txt','join.out']:op(name,read(name))
                assert read('0.log')==read('1.log')
                op('trace.log',read('0.log'))
            if folder=='norm':
                for j in ['0','1']:
                    for i in [0,1,3,4]:
                        k=f'{j}v{i}.txt'
                        op(k,read(k))
            if folder=='attention':
                for k in ['0big.txt','1big.txt','0u.txt']:op(k,read(k))
                op('unknown.log',read('0u.log'))
                for p in [1,5,9,18]:
                    for name in ['launch.txt','fabric.csv']:
                        file=f'period{p}/'+name
                        op(file,read(file))
            note={'reduce':'reduce','attention':'attention','norm':'norm','router':'route'}[folder]
            op('conditions.md',read(note+'_fields.md'))
        add('packets.txt',packets)
        add('footprint.csv',foot,True)
        scores={int(x['case']):x for x in rows((v/'score.csv').read_bytes())}
        for m,l in zip(json.loads(read('mapping.json')),rows(foot),strict=True):
            i=m['case'];x=scores[i]
            assert int(l['case'])==i
            vals=observed[x['run'],x['key']]
            assert len(vals)==int(x['samples'])and abs(statistics.median(vals)-float(x['measured_ns']))<1e-4
            assert int(l['load_requests'])+int(l['store_requests'])==m['traffic']['sectors']
            labels.append(dict(case=i,op=x['op'],t=int(x['t']),d=int(x['d']),samples=vals,primary=x['primary']=='True',
                regular='regular'in x['paths'],traffic=m['traffic'],split=m['split'],footprint={k:int(y)for k,y in l.items()},
                conditions=domains[str(i)],synthetic=bool(m.get('synthetic_read',False))))
    assert len(labels)==len(set(x['case']for x in labels))==56
    assert [int(x['case'])for x in rows(files['full/footprint.csv'])]==[x['case']for x in labels]
    assert [int(x)for x in re.findall(rb'(?m)^M (\d+) ',files['full/packets.txt'])]==[x['case']for x in labels]
    files['full/activity.json']=dump(labels)
    webout={'chip-full.txt':files['full/launch.txt'],'chip-full.json':files['full/activity.json']}
    for k in ['warps','global_lanes','load_requests','store_requests','union']:
        print(k,sum(x['footprint'][k]for x in labels))
    print('split launches',sum(bool(x['split'])for x in labels))
    step=VB/'step'
    core='Arbiter Blackwell Decode Control Fabric FabRun Conserve Falsify Scalar Route Reciprocal Payload Sector SectorRun Slot HalfLiteral Exponent Groups Bounds BoundsRun'
    more='ExitIf Count CountMain Cohort CohortRun Choice RouterRun Attn AttnRun Reduction CoverageRun NormRun Mask MaskRun Grid Embedding TileBranch'
    for m in (core+' '+more).split():
        files[m+'.lean']=(step/(m+'.lean')).read_bytes()
    for k in ['lean-toolchain','fabric_cross.py','operator_replay.py']:files[k]=(step/k).read_bytes()
    files['README.md']=(step/'OPERATORS.md').read_bytes()
    bundle('operator-replay.zip',files)
    for path,b in webout.items():(WEB/path).write_bytes(b)
if __name__=='__main__':make()
