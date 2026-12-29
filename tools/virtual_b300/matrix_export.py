"""Build a CPU-only replay of four frozen matrix schedules."""
from nine_export import observations
from joint_export import VB,WEB,dump,sha,bundle
from pathlib import Path
import csv,json,statistics
root=VB/'frozen/original1'
source=Path(__file__).parent
def make():
    assert sha((root/'seal.json').read_bytes())=='c80b0c85b73f736513cd03b24c8af3697b6dc2a2ea6369de9356f9801a4db1a4'
    spec=json.loads((root/'seal.json').read_bytes())['sha256']
    def get(k):
        b=(root/k).read_bytes()
        assert sha(b)==spec[k],k
        return b
    files={}
    for k in spec:
        if ((k.startswith('single/step/')or k.startswith('flex/'))and k.endswith('.lean')and not k.endswith('/RingRun.lean'))or \
           k.startswith('flex/checker/')and k.endswith('.py')or k.startswith('single/step/')and not k.endswith('.lean')or \
           k.endswith('.cost')or k.endswith('.txt')and ('-2048-'in k or '/592-'in k):
            name=Path(k).name
            assert files.setdefault(name,get(k))==get(k)
    refs={str(j):{}for j in [37,52,54,55]}
    for x in json.loads(get('flex/confirmed.json')):
        line=[x[k]for k in ('workers','ticks','ns','grants','logical','external','joins','pending','credit','count','tiles')]
        assert refs[str(x['tag'])].setdefault(x['mode'],line)==line
    for x in json.loads(get('single/timed.json'))['trials']:
        if x['poll']=='test':refs['54'][x['mode']]=x['hdr']
    assert all(set(y)=={'cold','resident','stream'}for y in refs.values())
    assumed=json.loads(get('flex/assumed.json'))
    assumed['54']=[[int(k),v]for k,v in json.loads(get('single/manifest.json'))['missing'].items()]
    files['assumed.json']=dump(assumed)
    files['reference.json']=dump(refs)
    records=observations()
    rows=[]
    for x in csv.DictReader((VB/'validation/original1-matched/score.csv').read_text().splitlines()):
        y=records[x['run'],x['key']]
        assert len(y)==21 and statistics.median(y)==float(x['measured_ns'])
        for name in ['stream','local','cold']:
            assert int(x[name])==refs[x['case']]['resident'if name=='local'else name][1 if x['case']=='54'else 2]
        rows.append(dict(case=int(x['case']),op=x['op'],t=int(x['t']),d=int(x['d']),primary=True,samples=y))
    assert {str(x['case'])for x in rows}==set(refs)
    files['observations.json']=dump(rows)
    for a,b in [('matrix_replay.py','matrix_replay.py'),('matrix_readme.md','README.md')]:
        files[b]=(source/a).read_bytes()
    bundle('matrix-replay.zip',files)
if __name__=='__main__':make()
