"""Export only the predeclared availability patterns for the interactive selector."""
from pathlib import Path
import json,zipfile,hashlib
f=Path('docs/virtual-b300/scheduling')
with zipfile.ZipFile(f/'release-predictions.zip')as z:
    assert hashlib.sha256(z.read('seal.json')).hexdigest()=='0375de7e4909a2aec507657f793f910929f1c20e25344baf4e2d497992ecf5f1'
    p=json.loads(z.read('release-plan.json'))
    preds=json.loads(z.read('forecasts.json'))
    plans={}
    for name in ['directed','separate']:
        a=[(j,k,x)for j,(kind,k,x,n,m)in enumerate(p['rows'])if kind==name]
        assert [k for j,k,x in a]==list(range(len(a)))
        assert all(x==preds[j]['individual']for j,k,x in a)
        plans[name]=[sum(1<<k for j,k,x in a if i in x)for i in range(148)]
    out={'orders':plans,'first':p['pre']}
    (f/'release-plan.json').write_text(json.dumps(out,separators=(',',':'))+'\n')
