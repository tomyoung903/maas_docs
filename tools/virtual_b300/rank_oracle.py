"""Write separate evaluation inputs to compare top-8 scheduling to the browser port."""
import json,sys,random
from pathlib import Path
sys.path.insert(0,str(Path(sys.argv[1]).resolve()))
import rank_model as rank
model=rank.RowModel()
rng=random.Random(837432)
out=[]
for d in [2048,3072,4096,5120,7168,8192,4112,3680,7728,2112]:
    for n in [1,2,128,147,148,149,152,204,296,297,592,1184,2368]:
        seqs=[[i]*n for i in [1,2,3]]
        seqs+=[[1]*(n//2)+[3]*(n-n//2),[3]*(n//2)+[1]*(n-n//2),[rng.randint(1,3) for _ in range(n)]]
        for seq in seqs:
            out.append([d,''.join(map(str,seq)),model.predict_ns(seq,d)/1000])
Path(sys.argv[2]).write_text(json.dumps(out,separators=(',',':')))
