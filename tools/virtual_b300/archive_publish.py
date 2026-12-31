"""Assemble a checked, address-free portable CPU replay and Lean evidence."""
from pathlib import Path
from zipfile import ZipFile,ZipInfo,ZIP_DEFLATED
import json,hashlib,sys
def sha(x):return hashlib.sha256(x).hexdigest()
def encode(x):return(json.dumps(x,sort_keys=True,separators=(',',':'))+'\n').encode()
def build(src,ar,proof,out):
    out.mkdir(exist_ok=True,parents=True)
    entries={}
    def add(name,b):
        assert name not in entries and '/'not in name and '..'not in name
        entries[name]=b
    for path in sorted(proof.glob('Archive*.lean')):add(path.name,path.read_bytes())
    assert len(entries)==69
    for n in ['totals.json','lean-toolchain']:add(n,(proof/n).read_bytes())
    for n in ['programs.json','index.json','chip.mjs','exchange.mjs','geometry-replay.mjs','panels.mjs','execute.mjs','simulate.mjs','ProgramGap.lean','GapNumbers.lean','gap.json']:
        add(n,(ar/n).read_bytes())
    assert sha(entries['programs.json'])=='931505e8612465d45f98f75d50f6eac7bc30d24b843a19f8f589bb62385e2c77'
    assert sha(entries['index.json'])=='c7c2b532d5f9aeaeaa6c9795a8d76c636e56697c5c7a8f0080d16a4aa6d11abc'
    for n in ['geometry_gap.py','geometry_proof.py']:
        s=(src/n).read_text().split('def main(dest):')[0].split("if __name__=='__main__':")[0]
        add(n,(s.rstrip()+'\n').encode())
    add('geometry_lean.py',Path(__file__).with_name('archive_lean.py').read_bytes())
    add('audit.py',Path(__file__).with_name('archive_audit.py').read_bytes())
    add('README.md',Path(__file__).with_name('archive_notes.md').read_bytes())
    raw=(src/'validation/archive6052/joined.json').read_bytes()
    assert sha(raw)=='d4523abbf9bf01a55a20d1cb4c43773ddc8957a9fcb73e6657be9cc55ba6a941'
    rr=json.loads(raw);clean=[]
    for i,r in enumerate(rr):
        clean.append(dict(id=i,**{k:r[k]for k in ['op','t','d','source','ng','engine','stream','local','samples']}))
    add('rows.json',encode(clean))
    add('sha256.txt',''.join(sha(v)+'  '+n+'\n'for n,v in sorted(entries.items())).encode())
    bundle=out/'archive-replay.zip'
    with ZipFile(bundle,'w')as z:
        for name,b in sorted(entries.items()):
            row=ZipInfo(name,(2026,12,30,0,0,0));row.external_attr=0o100644<<16
            z.writestr(row,b,compress_type=ZIP_DEFLATED,compresslevel=9)
    with ZipFile(bundle)as z:assert z.testzip()is None and all(z.read(k)==v for k,v in entries.items())
    for k,b in entries.items():
        if k.endswith(('.json','.mjs'))or k=='sha256.txt':
            (out/k).write_bytes(b)
    for f in (bundle,out/'rows.json',out/'gap.json',out/'sha256.txt'):
        print(f.name,f.stat().st_size,sha(f.read_bytes()))
if __name__=='__main__':
    assert __debug__
    build(*map(Path,sys.argv[1:]))
