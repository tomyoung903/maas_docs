"""Public audit for the fixed, adaptive, one-sided and confirmation designs."""
from pathlib import Path
from hashlib import sha256
import json,os,tempfile,subprocess,sys,shutil
import allocation_verify as base
import confirm_verify as ext

ROOT=Path(__file__).resolve().parent
HASH=['d79d8bf0b8d6b64afd83bf6502e1cee2d274e618a686e3802620a5a2d543a8f9',
      '7610bdfce38b6f216d048baa95cae30fe6c81f6e08b2d7ff97d28cf5797d3748']
def digest(p):return sha256(p.read_bytes()).hexdigest()
def checkFiles():
    for f,h in json.loads((ROOT/'manifest.json').read_bytes()).items():
        assert digest(ROOT/f)==h,f
    assert digest(ROOT/'initial.json')==HASH[0] and digest(ROOT/'seal.json')==HASH[1]
    with tempfile.TemporaryDirectory()as d:
        p=Path(d)
        shutil.copyfile(ROOT/'initial.json',p/'seal.json')
        for f in base.read(p/'seal.json')['content']:
            assert Path(f).name==f
            shutil.copyfile(ROOT/f,p/f)
        _,a=base.check(p)
    _,b=ext.check(ROOT)
    ext.certificate(ROOT)
    base.synthetic()
    assert len(ext.PROOFS)==18 and sum(ext.PROOFS.values())==42
    return a,b
def software():
    def ledger(f,n):
        z=base.read(ROOT/'software'/(f+'.json'))
        assert z['n']==sum(z['counts'])==n and len(z['counts'])==33
        assert len(z['unique'])==6 and sum(z['unique'])<=n
        assert all(c>=0 for k in ('counts','unique')for c in z[k])
        return z
    a=ledger('part-0',512*256*232449)
    b=ledger('part-1',512*256*232449)
    m=ledger('mixed',32*33*1817*17*129)
    q=ledger('quick',32*33*1817*2)
    assert a==b and a['unique'][-2:]==[0,0] and min(m['unique'])>0
    print('Recorded comparisons with CUDA 13.2:',a['n']+b['n'],'ordinary,',m['n'],'rounded representatives,',q['n'],'quick.')
    print('These are checked reports. Running capacity_test.cpp with the listed header repeats the comparisons.')
if __name__=='__main__':
    if not __debug__:sys.exit('Checks require Python without -O.')
    a,b=checkFiles()
    software()
    if '--lean'in sys.argv:ext.proofs(ROOT)
