"""Anonymous consecutive CPU launch descriptors and separate GPU observations."""
from joint_export import VB,WEB,dump,sha,bundle,db,samples
import csv,json,statistics
from pathlib import Path
roots={'regular1':'4ff1b1280372a28902cf8ba81c54d60c585226ad394e4c686de32863d3684665',
       'sigroute1':'6734312f311b0ec85f3a45821c305b49462e8fffbb6382f42a863da60912eadf'}
def observations():
    r=samples()
    [p]=db.log_files('dev1')
    valid={x['key']for x in db.parse_run(p,'4')}
    for x in db.read_log(p):
        if x['kind']=='isolated'and x['ng']==1:
            assert x['key']in valid and (p.parent.name,x['key']) not in r
            r[p.parent.name,x['key']]=[round(z[2]*1000,5)for z in sorted(x['graph'],key=lambda z:z[1])[x['discard']:]]
    return r
def make():
    observed=observations()
    files={}
    rows=[];code=[];timing=[];src=Path(__file__).parent
    for tag,sig in roots.items():
        p=VB/'frozen'/tag
        assert sha((p/'seal.json').read_bytes())==sig
        spec=json.loads((p/'seal.json').read_bytes())['sha256']
        def get(f):
            v=(p/f).read_bytes();assert sha(v)==spec[f],f
            return v
        cmd=get('launch.txt').decode().splitlines()
        if not code:code.append(cmd[0])
        assert code[0]==cmd[0]
        code.extend(cmd[1:])
        lines=get('fabric.csv').decode().splitlines()
        if not timing:timing.append(lines[0])
        assert timing[0]==lines[0]
        for line in lines[1:]:
            i,tail=line.split(',',1)
            timing.append(str(len(rows)+int(i))+','+tail)
        table={int(x['case']):x for x in csv.DictReader((VB/'validation'/tag/'score.csv').read_text().splitlines())}
        paths=json.loads(get('paths.json'))
        for m in json.loads(get('mapping.json')):
            i=m['case'];x=table[i]
            a=str(i)+('/one/'if i>=80 else'/')
            durations=observed[x['run'],x['key']]
            assert len(durations)==int(x['samples']) and statistics.median(durations)==float(x['measured_ns'])
            assert get(a+'bounds0.csv')==get(a+'bounds1.csv')
            assert get(a+'space0.out')==get(a+'space1.out')
            [q]=csv.DictReader(get(a+'bounds0.csv').decode().splitlines())
            assert int(q['case'])==i and int(q['global_bytes'])==m['traffic']['requested_lane_bytes']
            r=paths[str(i)]
            conditions={32:['sum-positive'],44:['fp8-clamp'],74:['fp8-clamp','half=8'],
              56:['cat-table'],57:['cat-table'],58:['mla-identity'],59:['mla-identity'],
              80:['sigmoid-order'],81:['sigmoid-order']}[i]
            rows.append(dict(case=i,op=x['op'],primary=x['primary']=='True',t=int(x['t']),d=int(x['d']),
                samples=durations,regular='regular'in x['paths'],traffic=m['traffic'],conditions=conditions,
                split=r.get('mixed',0),footprint={k:int(v)for k,v in q.items()},synthetic=i in (58,59)))
            for s in (0,1):
                for stem in ('roles','bounds','space'):
                    f=stem+str(s)+'.txt'
                    files[str(i)+'/'+f]=get(a+f)
                audit=('coverage'+str(s)+'.out')if i>=80 else 'audit'+str(s)+'.log'
                files[str(i)+'/audit'+str(s)+'.txt']=get(a+audit)
            files[str(i)+'/sectors.txt']=get(a+'space0.out')
            files[str(i)+'/footprint.csv']=get(a+'bounds0.csv')
        for k in spec:
            if k.startswith('step/')and k.endswith('.lean'):
                f=k.split('/')[-1];assert files.setdefault(f,get(k))==get(k)
        doc='sigroute.md'if tag=='sigroute1'else 'regular.md'
        files[doc]=get(doc)
    assert len(rows)==9 and len(timing)==19
    files['launch.txt']=('\n'.join(code)+'\n').encode()
    files['fabric.csv']=('\n'.join(timing)+'\n').encode()
    files['activity.json']=dump(rows)
    for f in ('fabric_cross.py','lean-toolchain'):files[f]=(VB/'step'/f).read_bytes()
    files['README.md']=(src/'nine_readme.md').read_bytes()
    files['nine_replay.py']=(src/'nine_replay.py').read_bytes()
    for f,k in [('chip-nine.txt','launch.txt'),('chip-nine.json','activity.json'),('SigRouteLaw.lean','SigRouteLaw.lean')]:
        (WEB/f).write_bytes(files[k])
    bundle('nine-replay.zip',files)
if __name__=='__main__':make()
