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
    assert sha(entries['index.json'])=='d0da15073c355b513eaf0c97f8411657f72215503d2b072672ce43f9e13fc486'
    for code in ['paired.mjs','pipeline2.mjs','compressed.mjs','selection.mjs','simulator.mjs','sources.mjs','pipeline.wasm']:
        add(code,(ar/code).read_bytes())
    add('pipeline.c',(src/'step/pipeline_phases.c').read_bytes())
    add('build_pipeline.sh',(src/'step/build_pipeline.sh').read_bytes())
    add('PrivateReplay.lean',(src/'step/PrivateReplay.lean').read_bytes())
    assert sha(entries['pipeline.wasm'])=='b187b14a50b7bf21dcf7aea4613c3fcf4c127b92d6c13b4be6d67f1fda13f5a6'
    names=['attention-programs.json']+['decode-'+s+'.json'for s in '0123456789abcdef']
    names+=sorted(set('rank-'+str(d)+'.json' for i,o,t,d,h in json.loads(entries['index.json'])if o=='fi_topk'))
    assert len(names)==29
    for n in names:add(n,(ar/n).read_bytes())
    for n in ['geometry_gap.py','geometry_proof.py']:
        s=(src/('geometry_gap_all.py'if n=='geometry_gap.py'else n)).read_text().split('def main(dest):')[0].split("if __name__=='__main__':")[0]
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
        if k.endswith(('.json','.mjs','.wasm'))or k=='sha256.txt':
            (out/k).write_bytes(b)
    for f in (bundle,out/'rows.json',out/'gap.json',out/'sha256.txt'):
        print(f.name,f.stat().st_size,sha(f.read_bytes()))
if __name__=='__main__':
    assert __debug__
    build(*map(Path,sys.argv[1:]))
