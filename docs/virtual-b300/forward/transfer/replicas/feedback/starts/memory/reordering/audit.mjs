import {readFileSync} from 'node:fs'
import {inflateSync} from 'node:zlib'
import assert from 'node:assert/strict'
import {check,readPanel} from './trace.mjs'
import {group,summarize,ns,sum,readSamples,verifyPanel} from './engine.mjs'
const read=f=>readFileSync(new URL(f,import.meta.url))
const bytes=read('panel.json'),panel=await readPanel(bytes)
const a=group(panel.cases,'transfer')
const results=[
  [216,209,223,218,302646],[59,55,66,57,93068],[12,12,12,12,32516]
]
for(const [i,rate]of ['fixed','loose','free'].entries()){
  const counts=['effect','paired'].flatMap(comparison=>[0,32].map(pad=>summarize(a,{rate,comparison,pad}).miss))
  assert.deepEqual([...counts,summarize(a,{rate}).error],results[i])
}
assert.deepEqual([9,10,11,12].map(method=>summarize(a,{method}).miss),[127,174,182,216])
const error=(r,k)=>Math.abs(ns(r.times[0])-ns(r.times[k])-r.effect[1])
assert.deepEqual([1,2,3].map(j=>sum(a.map(r=>error(r,j)))),[908673,890580,893662])
const bad=group(a,'negative')
assert.equal(bad.filter(r=>ns(r.times[0])>ns(r.times[2])).length,78)
assert.equal(bad.filter(r=>ns(r.times[0])-ns(r.times[2])<r.effect[0]).length,90)
const deficit=r=>Math.max(0,r.stores-250*(readSamples(r).warm[2]+32))
assert.deepEqual(panel.cases.map(deficit).filter(n=>n).sort((a,b)=>a-b),[123264,226624,257152])
assert.equal(Math.min(...a.filter(r=>r.op==='at_sum').map(r=>r.effect[0]-ns(r.times[0],1800)-64)),477)
assert.throws(()=>{const p=structuredClone(panel);p.cases[0].waves[0][13]++;verifyPanel(p)})
assert.throws(()=>{const p=structuredClone(panel);p.cases[0].samples[1][0]=0;verifyPanel(p)})
const shards=panel.chunks.map(([name])=>read(name))
let n=0,issues=0,waves=0,ops=0,reads=0,stores=0,rms=0
const inputs=new Set(process.argv.slice(2))
for(const row of panel.cases){
  if(inputs.size&&!inputs.has(row.id))continue
  const [s]=row.packet,ch=shards[s],m=panel.chunks[s]
  const z=await check(row,ch,m,inflateSync)
  if(!n){
    assert.deepEqual(await check(row,ch,m),z)
    const changed=Uint8Array.from(ch);changed[0]^=1
    await assert.rejects(check(row,changed,m))
    const copy=structuredClone(row);copy.waves[0][2]++
    await assert.rejects(check(copy,ch,m))
  }
  if(row.op==='v_rms8'){
    assert.deepEqual([z.low,z.high,z.multiple,z.unique,z.repeats],[8,8,0,128*row.rows,128*row.rows])
    rms++
  }
  issues+=z.issues;waves+=z.waves;ops+=z.ops;reads+=z.reads;stores+=z.stores
  if(++n%40===0)console.log(n,issues,waves,ops)
}
console.log({n,issues,waves,ops,reads,stores,rms})
if(!inputs.size)assert.deepEqual([n,issues,waves,ops,reads,stores,rms],
  [408,4251130496,2003,104197696,621055488,270715136,12])
else assert.equal(n,inputs.size)
console.log('Checks passed.')
