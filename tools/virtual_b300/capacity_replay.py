"""Verify the frozen plans, log-derived tables, joint witnesses and optional Lean proofs."""
from pathlib import Path
import argparse,sys,tempfile,json,hashlib,os,subprocess,shutil
from zipfile import ZipFile
from datetime import datetime
import overlap_witness as wit
ROOT=Path(__file__).resolve().parent
def pack(x):return (json.dumps(x,sort_keys=True,separators=(',',':'),allow_nan=False)+'\n').encode()
def sha(x):return hashlib.sha256(x).hexdigest()
def read(p):return json.loads(p.read_bytes())
DESIGN='04bec7c626fe907cb57e8e36118813717ce30ea6a4efc68a11000f149a2d38e2'
def view(root,board,protocol,p):
    key=protocol+'1'+('b'if board=='B'else'')
    folder=root/key
    o,z=(read(folder/(k+'.json'))for k in ('observed','scores'))
    score=z['score']
    raw=wit.contexts(p,o,z,folder)
    kept={row[0][0]:row for row in raw}
    examples=[]
    for i,(desc,summary)in enumerate(zip(p['rows'],score['rows'],strict=True)):
        at=summary['run'];best=kept[at]if at is not None else None
        assert summary['driver']==o['api']['slots'][i]and summary['goal']==desc['cap']
        if best is not None:
            assert best[0][1]==i and best[0][4]==summary['top'][2]
        examples.append(dict(grid=desc['grid'],tries=sum(k==i for k,_ in p['order']),**summary,
                             best=best and best[0],radius=best and best[-2:]))
    mm={k:{i:{kind:ids for kind,ids in vals.items()}for i,vals in score[k].items()}
            for k in ['driverModels','markerModels']}
    return dict(rows=examples,models=mm,conditions=len(examples),cases=len(o['trace']),started=o['started'],sealed=o['committed'],
        blocks=o['counts']['blocks'],outputs=o['counts']['checked'],matches=score['trialCounts'],
        adaptive=o['api'].get('decisions'),witnesses=sum(x[0][4]for x in raw))
def verify(b,protocol,sub,expected):
    import allocation_score,confirm_score,confirm_verify
    m=confirm_score if protocol=='confirm'else allocation_score
    key=protocol+'1'+('b'if b=='B'else'')
    p=read(sub/(protocol+'-plan.json'));seal=read(sub/('seal.json'if protocol=='confirm'else'initial.json'))
    folder=ROOT/key;o=read(folder/'observed.json')
    assert o['committed']==seal['utc']and datetime.fromisoformat(o['started'])>datetime.fromisoformat(o['committed'])
    assert o['board']==b and o['cc']=='10.3'and o['sm']==148
    assert o['plan']==sha(pack(p))==seal['source'][protocol+'-plan.json']
    blocks=sum(p['rows'][j]['grid']for j,_ in p['order'])
    outputs=sum(p['rows'][j]['grid']*32*p['rows'][j]['warps']for j,_ in p['order'])
    total=o['counts']
    assert total['blocks']==blocks and total['checked']==outputs
    for row,cap in zip(p['rows'],o['api']['slots'],strict=True):
        props=o['api']['properties'][row['name']]
        assert props['0']>=32*row['warps']and props['1']==props['3']==0 and props['4']==row['regs']and props['6']==103
        assert type(cap)is int and 1<=cap<=32
    if protocol=='confirm':confirm_verify.verify_policy(p,o['api'])
    results=[]
    for j,(j0,c)in enumerate(p['order']):
        x=o['trace'][j];row=p['rows'][j0]
        assert (x['run'],x['condition'],x['passId'],x['count'])==(j,j0,c,row['grid'])
        data=wit.raw(folder,x)
        assert data==m.decode(folder/'traces',x)
        results.append(m.analyze(row,data))
    assert len(o['trace'])==len(p['order'])
    score=m.summarize(p,o['api']['slots'],results)
    assert pack(dict(score=score,results=results))==(folder/'scores.json').read_bytes()
    win=wit.contexts(p,o,dict(results=results),folder)
    name=wit.name(protocol,b)
    assert (ROOT/(name+'.lean')).read_bytes()==wit.render(name,win).encode()
    assert view(ROOT,b,protocol,p)==expected
    print(name,blocks,'blocks,',outputs,'thread outputs checked on device,',len(win),'valid joint windows')
    print('Trials',dict(score['trialCounts']),'mismatched descriptors',len(score['odd']))
    return name
def proofs(sub,extra):
    names=['B300Capacity','CapacityTests','CapacityMemory','CapacityCuts','CapacityMinimum',
           'CapacityBridge','CapacityTarget','CapacityNear','CapacityAdaptive','CapacityFour',
           'BlockOverlap','BlockCapacity','BlockLimits',*extra,'BothPlans']
    for name in names:
        f=name+'.lean'
        if not (sub/f).is_file():shutil.copyfile(ROOT/f,sub/f)
        run=subprocess.run(['lean','-j1','-s131072','-o',name+'.olean',f],cwd=sub,
              env=dict(os.environ,LEAN_PATH=str(sub)),text=True,stdout=subprocess.PIPE,stderr=subprocess.STDOUT)
        if run.returncode:print(run.stdout[-2000:],flush=True)
        run.check_returncode()
        n=(sub/f).read_text().count('#print axioms')
        assert n and n==run.stdout.count('depends on axioms:')+run.stdout.count('does not depend on any axioms')
        assert not any(x in run.stdout for x in ('warning:','sorry','nativeDecide'))
        print(name,n,'checks passed',flush=True)
def main(a,sub):
    manifest=read(ROOT/'manifest.json')
    for f,d in manifest.items():
        assert '..'not in Path(f).parts and not Path(f).is_absolute()and sha((ROOT/f).read_bytes())==d
    screen=read(ROOT/'samples.json')
    assert sha(a.forecast.read_bytes())==screen['designs']==DESIGN
    with ZipFile(a.forecast)as z:z.extractall(sub)
    sys.path.insert(0,str(sub))
    import audit
    audit.checkFiles()
    assert set(screen['boards'])in ({'A'},{'B'},{'A','B'})
    extra=[verify(b,k,sub,tests[k])for b,tests in screen['boards'].items()for k in ('confirm','allocation')]
    assert (ROOT/'BothPlans.lean').read_bytes()==wit.joint(''.join(screen['boards'])).encode()
    if a.lean:proofs(sub,extra)
    print('Recomputed both plans and all published scores. Hardware logs remain observations.')
if __name__=='__main__':
    if not __debug__:sys.exit('Checks require Python without -O')
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--forecast',type=Path,required=True)
    parser.add_argument('--lean',action='store_true')
    with tempfile.TemporaryDirectory()as td:main(parser.parse_args(),Path(td))
