"""Build the browser records from the extracted files, preserving exact integers."""
from sweep import *
from shutil import copyfile
out=Path('docs')
out.mkdir(exist_ok=True)
def safe(o):
    if isinstance(o,dict):return {k:safe(v)for k,v in o.items()}
    if isinstance(o,list):return [safe(v)for v in o]
    if type(o)==int and abs(o)>9007199254740991:return str(o)
    return o
def emit(name,data):
    print(name,write(out/(name+'.json'),safe(data)))
expect={
 'free':'f2b022dd72232234baa50997fcf102bae4f4c4080f862a7fe419ccd502362551',
 'direct':'14c8997554a32fe4a4bd359dac918c93410d773fd60b159ac4dd0901fd1fcbca',
 'input':'5bbca90953e0642bbd1386c273b9b99b32f2c23274d83bdb96f1d6524ae88bb6',
 'flex':'d91eb655a884ad956f138cd03593092e62800f40e8a4dcf197e940a2668d90b7',
 'common':'a4b96b0f35c9062b6222693ef3332d4522d9f2910b9627e28484c9aab030a454',
 'essential':'8d201a7e0140b493f73f80002f969c1340b5ee0514c743e28802f782fbbb2d38'}
for n,h in expect.items():
    emit(n,load('web/'+n+'.json',h))
items=[dict(key=k,ticks=ticks[k],**{t:arch[k][t]for t in ['trials','name','rows','size']})for k in idx]
assert sum(len(r['trials'])for r in items)==1634
emit('board',items)
for f in ['sweep','essential','export']:copyfile('web/'+f+'.py',out/(f+'.py'))
for f in ['Margin','PairOnly','PairWitness']:copyfile('build/'+f+'.lean',out/(f+'.lean'))
copyfile('repeat/build/Repeat.md',out/'Repeat.md')
copyfile('repeat/summary/seal.json',out/'seal.json')
copyfile('repeat/src/duet-plan.json',out/'duet-plan.json')
