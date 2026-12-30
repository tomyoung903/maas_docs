"""Offline verification. Only uses the standard library and, optionally, Lean."""
import argparse,tempfile,subprocess,shutil
from datetime import datetime
from order_results import *
import order_verify,order_cross

def txt(k):return json.loads(Path(k+'.json').read_bytes())

def verify_placement():
    for k,h in txt('study-files').items():assert digest(Path(k).read_bytes())==h,k
    order_verify.verify()
    for k,h in txt('residence-seal')['content'].items():
        if Path(k).exists():assert digest(Path(k).read_bytes())==h,k
    expect=txt('study')
    old=txt('residence-plan')
    g=recover(txt('placement'))
    assert g==expect['groups']and sorted(set(n for _,n,_ in old['order']))==expect['old']
    assert sorted(expect['boards'])in (['A'],['A','B'])
    for board,pair in expect['boards'].items():
        for kind in ['residence','order']:
            plan=txt(kind+'-plan')
            name=kind+'-'+board
            meta=txt(name)
            assert meta['plan']==digest(pack(plan)) and meta['board']==board
            assert meta['cc']=='10.3' and meta['sm']==148
            assert datetime.fromisoformat(meta['started'])>datetime.fromisoformat(meta['committed'])
            data=inspect(plan,Path(name+'.xz').read_bytes(),meta)
            output,study=audit(plan,old,g,data,kind=='order')
            assert pack(output)==Path(name+'-scores.json').read_bytes()
            record=dict(study,hash=meta['blocks'])
            if kind=='order':
                raw=compact(plan,data)
                assert gzip.decompress(Path(name+'.bin').read_bytes())==raw
                record.update(stats=output['stats'],wire=digest(raw))
            assert record==pair[kind]
            print(name,record['total'],flush=True)
            del data
        assert pair['sameFirst']==(pair['residence']['first']==pair['order']['first'])
    print('Verified the recorded plans, labels, relative times and all grid scores')

def lean():
    with tempfile.TemporaryDirectory()as folder:
        d=Path(folder)
        for f in Path('.').glob('*.lean'):shutil.copy(f,d/f.name)
        shutil.copy('lean-toolchain',d)
        env=dict(os.environ,LEAN_PATH=str(d))
        for m in ('Residence','GridOrder','GridExport','GridBudget','GridEvidence','GridMinimal'):
            p=subprocess.run(['lean','-j2','-s65536','-o',m+'.olean',m+'.lean'],
                env=env,cwd=d,stdout=subprocess.PIPE,stderr=subprocess.STDOUT)
            print(m,p.returncode,p.stdout.decode(),flush=True)
            p.check_returncode()
            assert b'sorryAx'not in p.stdout and b'uses `sorry`'not in p.stdout
            if m in ('GridBudget','GridEvidence','GridMinimal'):assert b'native_decide'not in p.stdout
        b=subprocess.check_output(['lean','-j2','--run','GridExport.lean'],env=env,cwd=d)
        order_cross.check(b,txt('orders')['rows'])

if __name__=='__main__':
    if not __debug__:raise RuntimeError('Enable assertions')
    p=argparse.ArgumentParser()
    p.add_argument('--lean',action='store_true')
    a=p.parse_args()
    verify_placement()
    if a.lean:lean()
