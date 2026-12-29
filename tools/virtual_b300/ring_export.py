"""Make a CPU-only clock replay with anonymous instructions, proofs and isolated timings."""
from joint_export import VB,WEB,sha,dump,samples,bundle
import os,statistics as st,csv,json
from pathlib import Path
SRC=Path(__file__).resolve().parent
def build():
    out=VB/'frozen'
    base=out/'ring2'
    srcHashes=json.loads((base/'seal.json').read_text())['sha256']
    files={}
    def get(root,hashes,key):
        blob=(root/key).read_bytes()
        assert sha(blob)==hashes[key]
        return blob
    for key in srcHashes:
        if key.startswith('step/')and key!='step/RingRun.lean':
            files[key]=get(base,srcHashes,key)
    for key in ['RingBudget','RingBill']:
        fn='step/'+key+'.lean'
        files[fn]=(VB/fn).read_bytes()
    for file in ['ring_replay.py','ring_readme.md']:
        files[file if file.endswith('.py')else 'README.md']=(SRC/file).read_bytes()
    series=samples()
    refs=[]
    clocks=[]
    for tag,id in [('ring1',31),('ring2',39)]:
        d=out/tag
        hashes=json.loads((d/'seal.json').read_text())['sha256']
        for key in ['launch.txt','checked.json','traces.json',f'{id}.cost',f'{id}-0.txt',f'{id}-1.txt']:
            files[f'{id}/'+key]=get(d,hashes,key)
        items=json.loads(files[f'{id}/checked.json'])
        [row]=csv.DictReader((VB/'validation'/tag/'score.csv').open())
        obs=series[row['run'],row['key']]
        assert int(row['case'])==id and len(obs)==21 and st.median(obs)==float(row['measured_ns'])
        refs.append(dict(case=id,samples=obs,op=row['op'],t=int(row['t']),d=int(row['d']),primary=True))
        for i,m,q,expected,checksum,audit in items:
            assert i==id and m in ('stream','local')and q in ('test','fast')
            key='ref/'+m+'-'+q+'.log'
            data=get(d,hashes,key)
            files[f'{id}/'+key]=data
            assert list(map(int,data.splitlines()[0].split()[1:]))==expected
            if q=='test':assert int(row[m])==expected[1]
    files['observations.json']=dump(refs)
    bundle('ring-replay.zip',files)
    print('Verified shape manifest and sample counts',len(refs))
if __name__=='__main__':build()
