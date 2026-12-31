"""Rebuild the twelve-warp tests from active-lane timestamps and marker records."""
from triple_verify import *
from triple_volume import traffic,groups_of
from triple_affine import affine
from triple_error import envelope
from triple_codes import generate as code_table
from triple_ranges import check as cross
from datetime import datetime
import zipfile,sys,tempfile,os,shutil,subprocess
PLAN='15e6af50b183723ca0fbb340cb7e5225f7f6d86e0664c1107db9807f98e47a33'
SOURCE='ba5709a3b253a91ed1d5409b594609bda9e7c5ec41e6592d56e9e9d9b6cd63b4'
DESIGN='22b1e92ceaa9d4330da50a05d6c6864531d2cb230332a08cf712d156b9149fcc'
def checksum(f):return digest(Path(f).read_bytes())
def generate(boards,prior):
    assert prior==SOURCE and checksum('seal.json')==PLAN
    meta,p=verify()
    check_cover()
    d=read(Path('design.json'))
    assert d['zip']==SOURCE and d['seal']==PLAN
    assert d['small']==six() and d['fast']==cover()
    for k,h in d['files'].items():assert checksum(k)==h
    assert Path('TripleTable.lean').read_text()==code_table()
    data={}
    for b in boards:
        f=Path(b);obs=read(f/'observed.json')
        assert obs['board']==b and obs['committed']==meta['utc'] and obs['plan']==digest(pack(p))
        assert datetime.fromisoformat(meta['utc'])<datetime.fromisoformat(obs['started'])
        assert obs['cc']=='10.3'and obs['sm']==148 and obs['values']==len(obs['samples'])*384*128==912900096
        assert [v['width']for v in obs['attributes']]==list(widths)
        assert all(x['attrs'][0]>=384 and x['attrs'][2]==0 and x['attrs'][4]==103 for x in obs['attributes'])
        q=summary(p,obs)
        assert pack(q)==(f/'scores.json').read_bytes()
        robust=cross(p,obs,q)
        src,lim=traffic(p,q,b);assert src==Path('TripleTraffic'+b+'.lean').read_bytes()
        src,rate=envelope(p,q,b);assert src==Path('TripleError'+b+'.lean').read_bytes()
        src,constant=affine(p,q,b);assert src==Path('TripleAffine'+b+'.lean').read_bytes()
        _,g=groups_of(p,q)
        spans=[g[m]for m in range(1,4096)]
        data[b]=dict(counts=q['counts'],rank=q['rank'],limited=q['limited'],certificates=q['certificates'],
            limits=q['limits'],scores=q['scores'],affine=constant,bounds=lim,robust=robust,ppm=rate,spans=spans,
            started=obs['started'],observations=checksum(f/'observed.json'))
        print(b,'all masks checked',rate,'ppm',robust['periods'])
    return dict(boards=data,widths=list(widths),lengths=list(SUFFIX),seal=PLAN,prior=prior,design=DESIGN)
def build(boards,prior):
    assert boards in ('B','A','AB')
    put(Path('triple-results.json'),pack(generate(boards,prior)))
def checkLean(boards):
    sources=['TrafficWindow','TrafficTable','Triple','TripleNine','TripleNormal','TripleTable','TripleChange',
      'TripleFive','TripleSeal','AffineWindows','TwelveError']+[a+b for b in boards for a in ('TripleTraffic','TripleError','TripleAffine')]
    with tempfile.TemporaryDirectory()as path:
        for f in ['lean-toolchain']+[n+'.lean'for n in sources]:shutil.copyfile(f,Path(path)/f)
        for base in sources:
            r=subprocess.run(['lean','-j2','-s131072','-o',base+'.olean',base+'.lean'],cwd=path,env=dict(os.environ,LEAN_PATH=path),
                stdout=subprocess.PIPE,stderr=subprocess.STDOUT)
            print(r.stdout.decode(),flush=True)
            r.check_returncode()
            assert b'depends on axioms:'in r.stdout and not any(k in r.stdout for k in (b'sorryAx',b'native_decide',b'uses `sorry`'))
def run():
    if not __debug__:raise SystemExit('Enable assertions')
    for k,h in read(Path('CHECKSUMS.json')).items():assert checksum(k)==h
    r=read(Path('triple-results.json'))
    boards=''.join(sorted(r['boards']))
    assert pack(generate(boards,r['prior']))==pack(r)
    for flag,expected in [('--forecast',SOURCE),('--design',DESIGN)]:
        if flag not in sys.argv:continue
        source=Path(sys.argv[sys.argv.index(flag)+1]);assert checksum(source)==expected
        with zipfile.ZipFile(source)as z:
            for k in z.namelist():assert z.read(k)==Path(k).read_bytes()
    if '--synthetic'in sys.argv:synthetic(read(Path('triple-plan.json')))
    if '--lean'in sys.argv:checkLean(boards)
    print('Reconstructed the forecasts, scores and evidence files.')
if __name__=='__main__':run()
