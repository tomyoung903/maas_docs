"""Publish anonymized virtual instructions, exact input words and separate observations."""
from joint_export import VB,WEB,sha,dump,samples,bundle
import csv,json,struct,sys,gzip,os,re,statistics as st
from pathlib import Path
from collections import Counter
HERE=Path(__file__).resolve().parent
def pack():
    vb=VB.resolve()
    os.chdir(vb)
    import fabric,bit_design as design,program_ir
    from cta_bind import src,node,build
    from bitblock import adapt
    import analyze_bits
    def fetch(tag,key):
        f=vb/'frozen'/tag
        data=(f/key).read_bytes()
        assert sha(data)==json.loads((f/'seal.json').read_bytes())['sha256'][key],key
        return data
    f=lambda k:fetch('cta1',k)
    g=lambda k:fetch('bitblock1',k)
    assert json.loads(g('forecast.json'))[0]['w']==2048
    # Row words and the integer program used in both native and browser replays.
    code=f('0.txt').decode().splitlines()
    def table(lines):
        return [[int(x) if x.isdigit() else x for x in l.split()[1:]] for l in lines[1:]]
    prog=table(code)
    costs=[]
    for pos,(_,op,_,ctrl)in enumerate(src):
        try:u,a=fabric.pipe(op)
        except KeyError:
            if op in ('UPOPC','UFLO.U32'):u,a='uniform',1
            elif op=='VIMNMX3.U32':u,a='integer',1
            elif prog[pos][0] in ('sl','ss','windows','ls','ll','incShared','addShared','bulk','gs'):u,a='memory',1
            else:u,a='control',1
        costs.append([u,a,ctrl])
    patches={}
    for t in design.BATCHES:
        for w in design.WIDTHS:
            ir=table(gzip.decompress(g(f'{t}-{w}.txt.gz')).decode().splitlines())
            for pc,(a,b)in enumerate(zip(prog,ir,strict=True)):
                if a==b:continue
                assert a[0]==b[0]=='move'
                for j,(x,y)in enumerate(zip(a,b,strict=True)):
                    if x==y:continue
                    key='rows'if pc==11 else 'resident'if pc==228 else 'width'
                    patches[pc,j]=key
                    assert y==4*(512+dict(rows=t,resident=4096*((w+4095)//4096),width=w)[key])
    alt=table(f('1.txt').decode().splitlines())
    address=[[i,j,y]for i,(a,b)in enumerate(zip(prog,alt,strict=True))for j,(x,y) in enumerate(zip(a,b,strict=True))if x!=y]
    isa=dict(program=prog,costs=costs,parameters=[[i,j,val]for(i,j),val in sorted(patches.items())],alternate=address)
    variants={}
    for w in design.WIDTHS:
        indices,words=design.row(w)
        variants[str(w)]={'ninth':indices[8],'words':words}
    rowData=[list(map(int,line.split()))for line in f('rows0.txt').decode().splitlines()]
    altData=[list(map(int,line.split()))for line in f('rows1.txt').decode().splitlines()]
    assert len(rowData)==len(altData)==40
    for i,(a,b)in enumerate(zip(rowData,altData)):
        assert a[5:]==b[5:]and a[2:5]==rowData[0][2:5]and b[2:5]==altData[0][2:5]
    inputs=dict(primary=[r[5:]for r in rowData],pointers=[rowData[0][2:5],altData[0][2:5]],bits=variants)
    # Browser starts from executable inputs. The graph may display exported
    # model outcomes, while the selected point is recomputed by the worker.
    files={'radix-isa.json':dump(isa),'radix-words.json':dump(inputs),'radix-model.json':g('forecast.json')}
    draws=analyze_bits.verified()
    obs=json.loads((vb/'validation/bitblock1/score.json').read_bytes())
    assert len(obs)==360
    measured=[]
    for a in obs:
        t,w,pos=a['t'],a['w'],a['bit']
        ys=draws[t,w][pos]
        assert a['series']==ys and a['lo']==min(ys)and a['hi']==max(ys)and a['measured']==st.median(ys)
        measured.append(dict(t=t,w=w,bit=pos,series=ys))
    files['radix-samples.json']=dump(measured)
    [score]=list(csv.DictReader((vb/'validation/cta1/score.csv').read_text().splitlines()))
    ys=samples()[score['run'],score['key']]
    assert len(ys)==21 and abs(st.median(ys)-float(score['measured_ns']))<1e-5
    [primary]=json.loads(f('mapping.json'))
    record=dict(case=17,op='fi_topk',t=32,d=4096,primary=True,samples=ys,conditions=['radix'])
    files['radix-normal.json']=dump(record)
    files['radix-tail.json']=f('primary/tail.json')
    files['primary.csv']=f('fabric.csv')
    files['reverse.csv']=f('reverse/fabric.csv')
    files['stackLocal.csv']=f('stackLocal/fabric.csv')
    files['cases.json']=f('primary/mapping.json')
    for w in design.WIDTHS:
        files[f'tests/{w}.csv']=g(f'{w}/fabric.csv')
        files[f'tests/{w}.json']=g(f'{w}/mapping.json')
    files['step/clamp.ptx']=g('step/clamp.ptx')
    modules='Scalar Route Reciprocal Payload ExitIf Count Sector BlockStore Block BlockCert BlockRun Blackwell Arbiter Decode Control Fabric FabRun'.split()
    for m in modules:files[f'step/{m}.lean']=g(f'step/{m}.lean')
    for m in ('WaveLaw','WaveEvidence'):
        files[f'step/{m}.lean']=(vb/f'step/{m}.lean').read_bytes()
    files['fabric_cross.py']=g('step/fabric_cross.py')
    files['emit_wave.py']=(vb/'emit_wave.py').read_text().split("if __name__")[0].encode()
    files['assumptions.md']=f('cta_fields.md').replace(b'rows0.txt',b'radix-words.json')
    for path,dest in [('radix_replay.py','radix_replay.py'),('radix_steps.py','radix_steps.py'),('radix_readme.md','README.md')]:
        files[dest]=(HERE/path).read_bytes()
    pinned=json.loads(g('replay-checksums.json'))
    checks={'primary.txt':sha(f('launch.txt')),'normal.rows':sha(f('rows0.txt')),'alt.rows':sha(f('rows1.txt')),
            'normal.txt':sha(f('0.txt')),'alt.txt':sha(f('1.txt')),
            'fwd.log':sha(gzip.decompress(f('fwd.log.gz'))),'rev.log':sha(gzip.decompress(f('rev.log.gz')))}
    for k in sorted(pinned):checks[k]=pinned[k]
    files['replay.json']=dump(checks)
    for k in ('radix-isa.json','radix-words.json','radix-model.json','radix-samples.json','radix-normal.json','radix-tail.json'):
        (WEB/k).write_bytes(files[k])
    bundle('radix-replay.zip',files)
if __name__=='__main__':pack()
