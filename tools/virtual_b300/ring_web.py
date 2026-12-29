"""Export the static programs. Observations stay in the UI thread."""
import json,zipfile
from pathlib import Path
root=Path(__file__).resolve().parents[2]/'docs'/'virtual-b300'
with zipfile.ZipFile(root/'ring-replay.zip')as z:
    def lines(k):
        return z.read(k).decode().splitlines()
    pack=[]
    for i in (31,39):
        params=json.loads(z.read(f'{i}/launch.txt'))
        code=lines(f'{i}/{i}-0.txt')
        cost=lines(f'{i}/{i}.cost')
        assert len(code)==len(cost)+1
        result=[]
        for pc,(line,r)in enumerate(zip(code[1:],cost)):
            pos,op,*args=line.split()
            assert int(pos)==pc and op.isalpha()
            result.append([op,*map(int,r.split()),*map(int,args)])
        params['program']=result
        pack.append(params)
    (root/'ring-code.json').write_text(json.dumps(pack,separators=(',',':'))+'\n')
    (root/'ring-observations.json').write_bytes(z.read('observations.json'))
