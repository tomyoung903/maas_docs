"""Make a CPU-only clock replay with anonymous instructions, proofs and isolated timings."""
from joint_export import VB,WEB,sha,dump,samples,bundle
import os,statistics as st,csv,json
from pathlib import Path
SRC=Path(__file__).resolve().parent
def build():
    out=VB/'frozen'
    base=out/'mla1'
    srcHashes=json.loads((base/'seal.json').read_text())['sha256']
    files={}
    def get(root,hashes,key):
        blob=(root/key).read_bytes()
        assert sha(blob)==hashes[key]
        return blob
    for key in srcHashes:
        if key.startswith('step/'):
            files[key]=get(base,srcHashes,key)
    import zlib
    static=json.loads(zlib.decompress(get(VB,srcHashes,'programs/map1/static.z')))
    files['provenance.json']=get(base,srcHashes,'provenance.json')
    # Reproduce the virtual address generator and the geometry checks.
    src=get(base,srcHashes,'mem_lower.py').decode()
    loc=('def location('+src.split('def base(')[1].split('\ndef ')[0]).rstrip()+'\n'
    assert len(loc)<650
    files['step/location.py']=loc.encode()
    for file in ['cluster_replay.py','cluster_readme.md']:
        files[file if file.endswith('.py')else 'README.md']=(SRC/file).read_bytes()
    series=samples()
    refs=[]
    clocks=[]
    for tag,id in [('pair1',24),('mla1',0)]:
        d=out/tag
        hashes=json.loads((d/'seal.json').read_text())['sha256']
        for key in hashes:
            if key.startswith('step/'):
                assert files.setdefault(key,get(d,hashes,key))==get(d,hashes,key)
        src=get(d,hashes,'mx_verify.py'if id else 'mla_verify.py').decode()
        checker=src[src.index('def verify('):src.index('def price(')]
        files[f'step/layout{id}.py']=('from collections import Counter,defaultdict\nfrom location import location\n'+checker).encode()
        [n]=static['cases'][id]['nodes']
        layout=dict(dynamic=n['dynamic'],occupancy=n['occupancy'],objects=[[off,dict(id=q['id'],size=q['size'])]for off,q in n['objects']])
        files[f'{id}/layout.json']=dump(layout)
        for key in ['launch.txt','checked.json','traces.json',f'{id}.cost',f'{id}-0.txt',f'{id}-1.txt']:
            files[f'{id}/'+key]=get(d,hashes,key)
        items=json.loads(files[f'{id}/checked.json'])
        [row]=csv.DictReader((VB/'validation'/tag/'score.csv').open())
        obs=series[row['run'],row['key']]
        assert int(row['case'])==id and len(obs)==21 and st.median(obs)==float(row['measured_ns'])
        refs.append(dict(case=id,samples=obs,op=row['op'],t=int(row['t']),d=int(row['d']),primary=True))
        for i,m,q,expected,checksum,audit in items:
            assert i==id and m in ('stream','local','padded')and q in ('test','fast')
            key='ref/'+m+'-'+q+'.log'
            data=get(d,hashes,key)
            files[f'{id}/'+key]=data
            assert list(map(int,data.splitlines()[0].split()[1:]))==expected
            if q=='test'and m!='padded':assert int(row[m])==expected[1]
    files['observations.json']=dump(refs)
    bundle('cluster-replay.zip',files)
    print('Verified shape manifest and sample counts',len(refs))
if __name__=='__main__':build()
