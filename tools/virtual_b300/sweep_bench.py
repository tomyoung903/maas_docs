"""Generate archive rows directly from the public replays and audited intervals."""
import json,csv,sys,hashlib,math,re
from pathlib import Path
from statistics import mean,median
from collections import Counter,defaultdict
from zipfile import ZipFile
web=Path(sys.argv[1])
dest=web/'benchmarks'
def get(p):return json.loads(p.read_bytes())
previous=get(dest/'measurements.json')
ref={q['id']:q for t in ('main','history','fresh')for q in previous[t]}
lookup={q['op']:q for q in previous['main']}
assert len(lookup)==44
with ZipFile(dest/'sweep.zip') as z:
    def read(s):return json.loads(z.read(s+'.json'))
    for key,h in read('SHA256').items():assert hashlib.sha256(z.read(key)).hexdigest()==h
    warp,tile,scores,heads,samples=map(read,['forecasts','tile-forecasts','scores','headers','samples'])
    p=read('tile-plan')
    episodes=list(csv.DictReader(z.read('tiles.csv').decode().splitlines()))
with ZipFile(dest/'window-score.zip')as z:
    assert json.loads(z.read('intervals.json'))==get(dest/'intervals.json')
    for q in json.loads(z.read('trials.json')):
        assert q['samples']==ref[q['id']]['samples']
    assert b'theorem nonempty'in z.read('WindowScore.lean')
def data(item,kind,i):
    k=item['key']
    n=heads[k]
    [launch]=n['nodes']
    assert launch['count']==1
    v=samples['rows'][k];ys=v['samples']
    op=item['op'];meta=lookup[op]
    assert all(n[j]==item[j]for j in ('op','t','d'))
    if 'published'in v:
        prev=ref[v['published']]
        assert sorted(prev['samples'])==sorted(ys)
    d=dict(id=kind[0]+str(i),op=op,t=n['t'],d=n['d'],lib=meta['lib'],name=meta['name'],kind=kind,
        published=v.get('published',''),measured=median(ys),samples=ys,stream=item['stream'],
        tiles=math.prod(launch['grid']),launches=[{j:launch[j]for j in ('grid','block','cluster')}])
    if kind=='warp':
        assert d['tiles']==item['blocks']
        d.update(issues=item['issues'],requests=item['request_bytes'],waves=len(item['waveIds']),local=item['local'],
            ticks=item['ticks'],localTicks=item['localTicks'],path=item['program'])
        if d['published']:
            assert d['requests']==prev['requests']and d['stream']==prev['stream']and d['local']==prev['local']
    else:
        a,b,c=episodes[3*i:3*i+3]
        assert [a['mode'],b['mode'],c['mode']]==['resident','cold','stream']and item['stream']==int(c['ns'])
        assert p[i]['key']==k and int(c['blocks'])==d['tiles']
        d.update(issues=None,requests=int(c['requested']),waves=None,local=item['resident'],cold=item['cold'],
            ticks=int(c['ticks']),localTicks=int(a['ticks']),coldTicks=int(b['ticks']),path=item['code'],
            taskCount=int(c['tasks']),workers=int(c['workers']),stages=int(c['stages']),tile=[int(c['m']),int(c['n']),p[i]['args'][10]])
    return d
xs=[data(u,t,i)for t,r in [('warp',warp),('tile',tile)]for i,u in enumerate(r)]
assert len(xs)==len(set(r['id']for r in xs))==3219 and len(heads)==6052
assert len(set((x['op'],x['t'],x['d'])for x in xs+list(ref.values())))==3229
assert sum(len(x['samples'])for x in xs if not x['published'])+previous['observations']==81879
for k in ('union','warp','tile','unionExtra','warpExtra','tileExtra'):
    rows=[r for r in xs if (k.startswith('union')or k.startswith(r['kind']))and ('Extra'not in k or not r['published'])]
    g=scores['metrics'][k]
    assert g['n']==len(rows) and g['trials']==sum(len(r['samples'])for r in rows)
    assert abs(mean(abs(r['stream']/r['measured']-1)*100 for r in rows)-g['mape'])<1e-10
    print(k,g['n'],g['trials'],round(g['mape'],2))
print('Known observations in archive',Counter(x['kind']for x in xs if x['published']))
out=dict(rows=xs,metrics=scores['metrics'],coverage={k:[u['eligible'],u['archive']]for k,u in scores['ops'].items()})
(dest/'sweep.json').write_text(json.dumps(out,separators=(',',':'),sort_keys=True)+'\n')
