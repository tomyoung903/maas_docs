"""Regenerate the finite certificate and check minimality and the forecast mask IDs."""
from pathlib import Path
import hashlib, json, os, re, subprocess, sys, tempfile, zipfile
def sha(b):return hashlib.sha256(b).hexdigest()
def check():
    root=Path(__file__).resolve().parent
    d=json.loads((root/'design.json').read_bytes())
    for k,h in d['files'].items():assert sha((root/k).read_bytes())==h,k
    data=(root/'TripleSeal.lean').read_text()
    for src,k in (('six','small'),('nine','fast')):
        s=re.search(src+r'\.map mask = (\[.*?\])',data)
        assert s and json.loads(s[1])==d[k]
    from triple_codes import generate
    assert generate()==(root/'TripleTable.lean').read_text()
    if len(sys.argv)>1:
        archive=Path(sys.argv[1])
        assert sha(archive.read_bytes())==d['zip']
        with zipfile.ZipFile(archive)as z:
            q=json.loads(z.read('reference.json'))
            assert all(q[k]==d[k]for k in ('fast','small'))
            assert sha(z.read('seal.json'))==d['seal']
    print('Checked both lists of masks and regenerated all 4,096 cases.')
    with tempfile.TemporaryDirectory()as path:
        w=Path(path)
        (w/'lean-toolchain').write_bytes((root/'lean-toolchain').read_bytes())
        env={**os.environ,'LEAN_PATH':str(w)}
        def lean(*args):
            p=subprocess.run(['lean',*args],env=env,cwd=w,stdout=subprocess.PIPE,stderr=subprocess.STDOUT,text=True)
            print(p.stdout.strip(),flush=True)
            assert p.returncode==0 and 'sorry' not in p.stdout and 'nativeDecide' not in p.stdout
            return p.stdout
        assert 'version 4.37.1' in lean('--version')
        for suffix in ('','Nine','Normal','Table','Change','Five','Seal'):
            k='Triple'+suffix
            (w/(k+'.lean')).write_bytes((root/(k+'.lean')).read_bytes())
            s=lean('-j2','-s65536','-o',k+'.olean',k+'.lean')
            assert 'depends on axioms:'in s
            if suffix=='Five':
                for label in ('minimal','minimalUnrestricted'):
                    assert "'Triple."+label+"' depends on axioms:" in s
    print('Lean verified both sufficient and necessary test counts.')
if __name__=='__main__':
    if not __debug__:raise RuntimeError('Enable Python assertions')
    check()
