// Run with Node.js 22 or later. No packages or network are used.
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const flags=new Set(process.argv.slice(2))
for(const f of flags)if(!['--local','--primary','--score','--json','--help'].includes(f))
  throw Error('Unknown option '+f)
if(flags.has('--help')){
  console.log('node replay.mjs [--primary] [--local] [--score] [--json]')
  process.exit(0)
}
const site=new URL('./docs/virtual-b300/',import.meta.url)
const only=['chip-full.txt','chip-nine.txt','chip-exchange.txt','chip-split.txt',
  'radix-isa.json','radix-words.json','ring-code.json','cluster-code.json','matrix-code.json','cooperative.wasm']
const seen=new Set()
globalThis.fetch=async key=>{
  const url=new URL(key,site)
  const name=url.pathname.split('/').at(-1)
  assert(only.includes(name),'Prediction input rejected '+name)
  seen.add(name)
  return new Response(readFileSync(new URL(name,site)))
}
const mode=flags.has('--local')?'local':'stream'
let packet
globalThis.self={postMessage:p=>{if(!p.progress)packet=p}}
await import(new URL('chip-worker.mjs',site))
await self.onmessage({data:['full',mode]})
assert(!packet.error,packet.error)
assert.equal(packet.key,'full.'+mode)
assert.equal(packet.results.length,82)
assert.deepEqual([...seen].sort(),only.sort())
// Model execution has finished. Join static case identities in worker order.
const json=name=>JSON.parse(readFileSync(new URL(name,site)))
const index=json('inventory.json')
assert.equal(index.length,82)
assert.equal(new Set(index.map(x=>x.case)).size,82)
const rows=packet.results.map((p,i)=>{
  const {case:id,op,t,d,primary,launches}=index[i]
  assert.equal(p.stages?.length??1,launches.length)
  return {case:id,op,t,d,primary,launches:launches.length,rule:mode,warp_instructions:p.issues,
          request_bytes:p.request_bytes,ticks:p.ticks,predicted_ns:p.ns}
}).sort((a,b)=>a.case-b.case).filter(r=>r.primary||!flags.has('--primary'))
if(flags.has('--score')){
  const observations=[...json('chip-full.json'),json('radix-normal.json'),...json('ring-observations.json'),
    ...json('cluster-observations.json'),...json('chip-nine.json'),...json('chip-exchange.json'),
    ...json('chip-split.json'),...json('matrix-observations.json')]
  const byCase=new Map(observations.map(x=>[x.case,x]))
  assert.equal(byCase.size,82)
  for(const r of rows){
    const x=byCase.get(r.case)
    for(const k of ['op','t','d','primary'])assert.equal(r[k],x[k])
    const samples=x.samples.toSorted((a,b)=>a-b)
    assert([21,31].includes(samples.length))
    r.trials=samples.length
    r.measured_ns=samples[Math.floor(samples.length/2)]
    r.error_percent=100*(r.predicted_ns/r.measured_ns-1)
  }
}
const stats={inputs:rows.length,operators:new Set(rows.map(x=>x.op)).size,
  launches:rows.reduce((n,r)=>n+r.launches,0),rule:mode}
if(flags.has('--score')){
  stats.trials=rows.reduce((n,r)=>n+r.trials,0)
  stats.mape=rows.reduce((n,r)=>n+Math.abs(r.error_percent),0)/rows.length
  stats.too_fast=rows.filter(r=>r.error_percent<0).length
  stats.within_10_percent=rows.filter(r=>Math.abs(r.error_percent)<=10).length
}
if(flags.has('--json'))console.log(JSON.stringify({stats,rows},null,2))
else{
  const keys=Object.keys(rows[0])
  console.log(keys.join(','))
  for(const r of rows)console.log(keys.map(k=>r[k]).join(','))
  console.error(JSON.stringify(stats))
}
