import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {strict as assert} from 'node:assert'
import {audit,construct,reason,region,evaluate,defaults} from './read.mjs'
const raw=gunzipSync(readFileSync('records.bin'))
const data=JSON.parse(raw)
const list=audit(data)
assert.equal(list.length,116)
const opts=[0,1,4,5,10,11,22,23,26,27,28,39,40,41,42,47,Infinity]
let evaluations=0,failures=0
for(let k=1;k<=6;k++){
  for(const cap of opts)for(const drop of opts){
    const q=defaults()
    q.cap[k]=cap;q.drop[k]=drop
    const v=evaluate(list,q)
    evaluations+=5737
    assert.equal(v.stats.gap+v.stats.own+v.stats.later+v.stats.unsafe,5737)
    for(const [p,index] of v.bad){
      assert.equal(p.edges[index][4],k)
      assert.equal(reason(p.edges[index],q),'unsafe')
    }
    if(v.bad.length){
      const [p,index]=v.bad.at(-1)
      construct(p,p.edges[index],q);failures++
    }
  }
}
const q=defaults()
q.cap.fill(Infinity);q.drop.fill(Infinity)
const v=evaluate(list,q)
for(const [p,index]of v.bad){construct(p,p.edges[index],q);failures++}
assert.equal(v.stats.unsafe,5244)
assert.equal(v.stats.own,493)
for(const key of ['ff','bf','fp','ex','rc']){
  const w=data.witness[key],p=data.programs[w.program],q=defaults(),k=w.edge[4]
  q.cap[k]=w.edge[5]+1
  if(k>3)q.drop[k]=w.edge[6]+1
  const {D,remaining}=construct(p,w.edge,q)
  console.log(key,p.title,D,remaining,evaluate(list,q).stats)
}
const b=defaults();b.cap[4]=38;b.cap[5]=42;b.cap[6]=40;b.drop.fill(0)
assert(region(b)&&evaluate(list,b).stats.unsafe===0)
for(let k=1;k<=5;k++){
  const t=JSON.parse(raw)
  const p=Object.values(t.programs).find(x=>x.edges.some(e=>e[4]===k))
  p.edges.find(e=>e[4]===k)[5]++
  assert.throws(()=>audit(t))
}
console.log('read decisions',evaluations,'counterexamples',failures,'damaged inputs rejected',5,'ok')
