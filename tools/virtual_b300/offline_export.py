"""Bundle the same anonymous machine as the web worker with optional local scoring."""
from pathlib import Path
from zipfile import ZipFile,ZipInfo,ZIP_DEFLATED
import hashlib,json
HERE=Path(__file__).resolve().parent
WEB=HERE.parents[1]/'docs'/'virtual-b300'
def sha(b):return hashlib.sha256(b).hexdigest()
def compact(x):return (json.dumps(x,separators=(',',':'),sort_keys=True)+'\n').encode()
def make():
    machine='chip-worker.mjs chip.mjs radix.mjs ring.mjs cluster.mjs split.mjs exchange.mjs cooperative.mjs matrix-clock.mjs matrix-grid.mjs cooperative.wasm chip-full.txt chip-nine.txt chip-exchange.txt chip-split.txt radix-isa.json radix-words.json ring-code.json cluster-code.json matrix-code.json'.split()
    labels='chip-full.json radix-normal.json ring-observations.json cluster-observations.json chip-nine.json chip-exchange.json chip-split.json matrix-observations.json'.split()
    extras='Ticket.lean matrix-alt.json'.split()
    files={'docs/virtual-b300/'+k:(WEB/k).read_bytes() for k in machine+labels+extras}
    inventory=json.loads((WEB/'coverage.json').read_bytes())
    positions=[]
    for name in labels:
        records=json.loads((WEB/name).read_bytes())
        for r in ([records]if isinstance(records,dict)else records):
            s=inventory[r['case']]
            assert all(s[k]==r[k] for k in ('case','op','t','d','primary'))and s['scored']
            positions.append(s)
    assert len(positions)==len({r['case']for r in positions})==82
    files['docs/virtual-b300/inventory.json']=compact(positions)
    files['observations.txt']=(''.join('docs/virtual-b300/'+k+'\n'for k in labels)).encode()
    for k in ['build_cooperative.sh','check_matrix.mjs','cooperative.c','matrix-schedules.json']:
        files['tools/virtual_b300/'+k]=(HERE/k).read_bytes()
    files['replay.mjs']=(HERE/'offline_replay.mjs').read_bytes()
    files['README.md']=(HERE/'offline_readme.md').read_bytes()
    files['SHA256.json']=compact({k:sha(v)for k,v in files.items()})
    file=WEB/'b300-replay.zip'
    with ZipFile(file,'w')as z:
        for k,v in sorted(files.items()):
            assert '..'not in k and not k.startswith('/')
            assert not any(s in v for s in [b'/home/',b'/mnt/',b'kubeconfig',b'_ZN',b'20261229-',b'17047275b7aa',b'48fa9aa8d0e7'])
            z.writestr(ZipInfo(k,date_time=(2026,12,30,0,0,0)),v,compress_type=ZIP_DEFLATED,compresslevel=9)
    print(file.name,len(files),file.stat().st_size,sha(file.read_bytes()))
if __name__=='__main__':make()
