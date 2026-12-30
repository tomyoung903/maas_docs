"""Check the frozen barrier predictions. No GPU or clock observations needed."""
from pathlib import Path
from tempfile import TemporaryDirectory
import os,json,subprocess,sys,shutil
from gate_plan import sha,design,forecasts,pack
from gate_inspect import inspect
root=Path(__file__).resolve().parent
def verify():
    os.chdir(root)
    assert __debug__,'Please enable assertions'
    assert sha('seal.json')=='0f6f5fa8f01d4774179e56d0451d3f129ad042420e08055511d78dc591a1c1ae'
    meta=json.loads(Path('seal.json').read_bytes())
    for f,h in meta['includes'].items():assert sha(f)==h
    for f,h in meta['source'].items():
        if f!='guard.py':assert sha(f)==h
    cfg=json.loads(Path('gate-plan.json').read_bytes())
    assert dict(cfg['remote'],**{'gate-plan.json':sha('gate-plan.json')})==meta['source']
    assert cfg['grid']==148 and cfg['smem']==184320 and cfg['order']==design()
    assert cfg['code']==[[row[v] for v in range(4)]for row in (inspect(relay=False),inspect(relay=True))]
    assert cfg['grid']*len(cfg['order'])==meta['blocks']==454656
    out=forecasts(cfg)
    assert len(out)==meta['n']==3072 and pack(out)==Path('forecasts.json').read_bytes()
    print('Verified both programs, eight entries and 3,072 sets of four forecasts.')
    print('Seal',sha('seal.json'),meta['utc'])
    return cfg
def prove():
    with TemporaryDirectory()as tmp:
        work=Path(tmp)
        shutil.copyfile(root/'step/lean-toolchain',work/'lean-toolchain')
        for mod in ['GateBound','GateClock','GateProbe','RelayProbe']:
            file=mod+'.lean';shutil.copyfile(root/'step'/file,work/file)
            if mod.endswith('Probe'):
                text=subprocess.check_output(['lean','-j2','--run',file],cwd=work)
                assert text==(root/'step'/(mod[:-5].lower()+'.ptx')).read_bytes()
                print('Recreated',mod,'PTX')
            else:subprocess.run(['lean','-j2',file],cwd=work,check=True)
if __name__=='__main__':
    verify()
    if '--lean' in sys.argv:prove()
