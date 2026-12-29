import {strict as assert} from 'node:assert'
import {readFileSync} from 'node:fs'
import {flatten,advance,limit,agree,lru} from '../../docs/virtual-b300/state.mjs'
const read=f=>readFileSync(new URL('../../docs/virtual-b300/'+f,import.meta.url),'utf8')
const trials=JSON.parse(read('schedule-results.json')).samples
const csv=read('state-limits.csv').trim().split('\n').slice(1).map(s=>s.split(','))
const frac=s=>{const [n,d=1]=s.split('/').map(Number);return {n,d}}
const tallies=[0,0,0],match=[0,0,0]
for(const [rows,n,minimum,feasible,sharp,,,exactFrac,ntables,nattain]of csv){
  const s=trials.find(x=>x.t===+rows),k=+n
  const r=limit(s,k)
  assert(agree(r.bound,frac(minimum))&&agree(r.feasible,frac(feasible)))
  assert.equal(r.sharp,sharp==='True')
  assert(agree(r.exact,frac(exactFrac)))
  assert.equal(r.count,+nattain*k)
  assert.equal(r.total,+ntables*k)
  if(agree(r.feasible,r.exact))match[k-1]++
  if(r.sharp)tallies[k-1]++
  assert.equal(r.points.length,k+1)
  const obs=flatten(s)
  assert.equal(obs.length,492)
  for(const p of r.points)assert(obs.some(o=>o.t===p&&o.input===r.winner))
  let exact=false
  for(const l of r.points)for(const h of r.points)if(h>l){
    const diff=(h-l)*r.bound.d-(h+l)*r.bound.n
    assert(diff>=0)
    if(!diff)exact=true
  }
  assert(exact)
  const g=new Map()
  const h=[1-s.initialA,1-s.initialA]
  for(const z of obs){
    const j=k===1?0:k===2?1-h[1]:2-h[0]-h[1]
    const key=[j,z.input].join('_')
    if(!g.has(key))g.set(key,[])
    g.get(key).push(z)
    const next=advance(k,j,z.input)
    h.shift();h.push(z.input)
    assert.equal(next,k===1?0:k===2?1-h[1]:2-h[0]-h[1])
  }
  assert.equal(g.size,r.cells.length)
  for(const x of r.cells)assert.deepEqual(g.get([x.state,x.a].join('_')),x.samples)
}
assert.deepEqual(match,[31,29,26]);assert.equal(csv.length,93);assert.deepEqual(tallies,[31,8,3])
const sample=trials.find(x=>x.t===3808)
assert.deepEqual(limit(sample,3).points,[10048,10848,12448,15777])
assert.deepEqual(sample.B[36],[14784,12448,10464,10336,10048,10208])
assert.throws(()=>limit(sample,0))
assert.throws(()=>limit({...sample,order:sample.order.slice(1)},2))
assert.throws(()=>flatten({...sample,A:[[],...sample.A.slice(1)]}))
let i=0
for(let code=0;code<4096;code++){
 const word=Array.from({length:6},(_,j)=>(code>>(2*j))&3)
 for(let k=0;k<6;k++)for(const init of [[],[3,7,0,2,1].slice(0,k)]){
   const [one,two,three]=lru(word,k,init)
   assert.deepEqual(one.end,two.end)
   assert.deepEqual(two,three)
   assert.equal(new Set(word).size<=k,two.hits.every(Boolean))
   i++
 }
}
console.log('Verified',csv.length,'state bounds,',i,'cache examples, packing sharp',tallies,'partition exact',match)
