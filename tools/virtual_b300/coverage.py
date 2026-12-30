"""Reconcile modeled shapes with every recorded launch in the static inventory."""
from joint_export import VB,WEB,dump,sha
import json,zlib,collections
root=VB/'frozen'
static=(VB/'programs/map1/static.z').read_bytes()
assert sha(static)==json.loads((root/'mla1/seal.json').read_text())['sha256']['programs/map1/static.z']
cases=json.loads(zlib.decompress(static))['cases']
measured=[*json.loads((WEB/'chip-full.json').read_bytes()),
    json.loads((WEB/'radix-normal.json').read_bytes()),
    *json.loads((WEB/'ring-observations.json').read_bytes()),
    *json.loads((WEB/'cluster-observations.json').read_bytes()),
    *json.loads((WEB/'chip-nine.json').read_bytes()),
    *json.loads((WEB/'chip-exchange.json').read_bytes()),
    *json.loads((WEB/'chip-split.json').read_bytes()),
    *json.loads((WEB/'matrix-observations.json').read_bytes())]
covered={r['case']:r for r in measured}
assert len(covered)==len(measured)==82
original={r['op']for r in covered.values()if r['primary']}
from score_fabric import PRIMARY
assert len(original)==30 and set(PRIMARY)==original
records=[]
for j,case in enumerate(cases):
    assert case['case']==j
    if j in covered:
        assert all(case[k]==covered[j][k]for k in ['op','t','d'])
        assert len(case['nodes'])==(2 if 'trials' in covered[j] else 1)
        assert (case['op']in original)==covered[j]['primary']
    record={k:case[k]for k in ['case','op','t','d']}
    record.update(primary=case['op']in original,scored=j in covered,
        launches=[{k:n[k]for k in ('block','grid','cluster')}for n in case['nodes']])
    records.append(record)
for subset,n,ops,runs,ok in [(records,82,44,86,82),([r for r in records if r['primary']],53,30,57,53)]:
    summary=(len(subset),len({x['op'] for x in subset}),sum(len(x['launches'])for x in subset),sum(x['scored']for x in subset))
    assert summary==(n,ops,runs,ok)
    print('cases, operators, launches, scored',summary)
(WEB/'coverage.json').write_bytes(dump(records))
