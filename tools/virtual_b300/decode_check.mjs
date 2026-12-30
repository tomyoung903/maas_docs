import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import assert from 'node:assert/strict'
import {C,unpack,reference,replay,sha,victimSHA} from './packets.mjs'
const data=gunzipSync(readFileSync('packets.bin'))
const t=await unpack(data),m=JSON.parse(readFileSync('margins.json'))
const b=await reference(t)
assert.equal(await sha(b.counts),victimSHA)
assert.equal(b.lastLo,484106);assert.equal(b.lastHi,484050)
const ids=new Set([512,513,1023,1024,2047,4096,8191,8192,40960,58003,656667,7*2**20,2**24,2**26,2**27,2**33])
for(const i of [-256,-1,0,1,63,64,65,255,256,257,510,511,512,513,767,1024,1599,1600,8256])ids.add(C+i)
for(const k in m)ids.add(Number(k))
for(let n=1;n<=24;n++)ids.add(512+Math.floor((C+70000-512)*n/25))
for(const x of [0,-1,511,512.5,Number.NaN,2**33+1])assert.throws(()=>replay(t,x,b))
let file
if(process.argv[2])file=readFileSync(process.argv[2],'utf8').trim().split('\n').slice(1)
const distinct=new Set()
for(const c of ids){
  const r=replay(t,c,b,true),a=m[c],d=r.change
  assert.equal(r.valid,c>=C&&c<C+512)
  assert.equal(r.fault,null)
  assert.equal(r.valid,!d)
  assert.equal(r.first===null,c>=C&&c<C+64)
  assert.ok(r.lo<=c && c<r.limit)
  if(a){
    assert.deepEqual(a.first,d?[d.event,d.t,d.due,d.done]:null)
    if(!d){
      assert.equal(a.different,0)
      assert.equal(a.trace,m[C].trace)
      assert.deepEqual(a.head,m[C].head)
      assert.deepEqual([r.k,r.used,r.resident,r.read,r.write,r.allocated,r.hit,r.pending,r.stack,r.evictions,r.allocated-r.write],a.cache.slice(0,11))
    }
  }
  if(file){
    let i=0,j=file.length
    while(i+1<j){
      const k=(i+j)>>>1
      if(Number(file[k].split('\t',1)[0])<=c)i=k
      else j=k
    }
    const fields=file[i].split('\t').map(Number)
    assert.deepEqual(fields.slice(0,4),[r.lo,Number.isFinite(r.limit)?r.limit-1:0,Number(!!d),r.group])
    if(d)assert.deepEqual(fields.slice(4,7),[d.event,d.due,d.done])
    assert.deepEqual(fields.slice(7),[r.k,r.evictions,r.read,r.write])
  }
  if(c===C-1){
    assert.deepEqual([r.first.k,r.first.event,r.first.reference,r.first.actual],[484106,937351,1,2])
    assert.deepEqual([r.change.event,r.change.t,r.change.due,r.change.done],[963705,381466,381470,381471])
    assert.equal(a.different,2);assert.equal(a.changedIssue,0)
  }
  if(c===C+64)assert.deepEqual([r.first.k,r.first.event,r.first.reference,r.first.actual],[484050,937288,1,0])
  if(c===C+512)assert.deepEqual([d.event,d.t,d.due,d.done],[963205,381208,381214,381213])
  if(!d)distinct.add(await sha(r.counts))
}
assert.equal(distinct.size,3)
data[901]^=1
await assert.rejects(unpack(data))
console.log(ids.size,'budgets,',distinct.size,'distinct matching histories,',Object.keys(m).length,'full reruns, invalid budgets and corrupt input checked.')
