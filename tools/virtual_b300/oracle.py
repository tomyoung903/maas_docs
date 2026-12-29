"""Generate parity fixtures separately from the article. Run against a clean CPU kit."""
from pathlib import Path
import json,csv,sys,hashlib
sys.path.insert(0,str(Path(sys.argv[1]).resolve()))
import vb300,design,shape_compile
v=vb300.B300()
out=Path(sys.argv[2])
with out.open('w')as f:
    for op in design.ALL:
        print(op,flush=True)
        for d in shape_compile.WIDTHS:
            for t in range(32,8193,16):
                z=v.describe(op,t,d)
                meta=vb300.machine.geometry(z)
                p=v.predictor(z)
                values=[op,t,d,round(p['forecast']*1e6),round(p['previous']*1e6),round(p['raw']*1e6),
                        meta.grid,meta.threads,meta.slots,meta.scheduler_width,meta.jobs,meta.rounds,meta.waves,len(z['nodes'])]
                print(*values,sep=',',file=f)
print(out.stat().st_size,'bytes')
