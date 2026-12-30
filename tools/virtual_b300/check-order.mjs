// From maas_docs, use node tools/virtual_b300/check-order.mjs (Node 22).
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {createHash} from 'node:crypto'
import {execFileSync} from 'node:child_process'
import {identify,probes,candidates,forecast,difference,unpack,inflate} from '../../docs/virtual-b300/scheduling/order-engine.mjs'
const dir=new URL('../../docs/virtual-b300/scheduling/',import.meta.url)
const file=k=>fs.readFileSync(new URL(k,dir))
const fromZip=k=>execFileSync('unzip',['-p',new URL('order-results.zip',dir).pathname,k],{maxBuffer:2097152})
const study=JSON.parse(file('study.json'))
assert.deepEqual(file('study.json'),fromZip('study.json'))
const sha=x=>createHash('sha256').update(x).digest('hex')
const all=[]
for(const [n,unseen,w,o] of JSON.parse(fromZip('orders.json')).rows){
  const e=forecast(study.groups,n)
  assert.equal(sha(e.order),o)
  assert.equal(sha(e.wave),w)
  assert.equal(+!study.old.includes(n),+unseen)
  all[n]=e
}
assert.equal(all.length,2369)
for(const n of [-3,0,1.5,2369,NaN])assert.throws(()=>forecast(study.groups,n))
assert.throws(()=>forecast(study.groups,100,8,0,0))
const plan=JSON.parse(fromZip('order-plan.json'))
let reference=null
for(const [board,{order:summary}]of Object.entries(study.boards)){
  const name='order-'+board
  const blob=file(name+'.bin')
  assert.deepEqual(blob,fromZip(name+'.bin'))
  const records=await inflate(blob,summary)
  const ids = Buffer.concat(records.map(r=>r.observed))
  if(!reference)reference=ids
  else assert.deepEqual(ids,reference)
  const first=study.boards[board]
  assert.equal(first.sameFirst,true)
  assert.equal(first.order.path.join(','),Array.from({length:66},(_,i)=>i+88).join(','))
  assert.equal(first.order.first,study.boards.A.order.first)
  assert.equal(first.order.next,study.boards.A.order.next)
  assert.equal(first.order.normal,8)
  const scores=JSON.parse(fromZip(name+'-scores.json'))
  for(const [idx,r]of records.entries()){
    assert.deepEqual([r.config,r.n,r.repeat],plan.order[idx])
    const e=all[r.n]
    const histogram=new Int32Array(148)
    for(const sm of r.observed)histogram[sm]++
    for(const sm of e.wave)histogram[sm]--
    const missing=histogram.reduce((s,x)=>s+Math.max(0,x),0)
    assert.deepEqual([missing,difference(r.observed,e.wave),difference(r.observed,e.order),r.changes,r.margin],scores.rows[idx])
  }
  const ctrl=records.find(x=>x.config===1&&x.n===445)
  const w=summary.marker[0],readings=probes.map(i=>ctrl.observed[i])
  assert.deepEqual(readings,w.readings)
  const family=identify(study.groups,readings)
  assert.equal(family.length,609)
  for(let mask=0;mask<8;mask++){
    const fits=family.filter(x=>(x.mask&mask)===mask)
    // The proof concerns the target response. Physical exceptions still enter the scores.
    if(w.match)assert.equal(fits.length,w.counts[mask])
    if(mask===7&&w.match)assert.deepEqual(fits.map(r=>r.key),[[6,8,7]])
  }
  const baseline=all[445].order
  const intervals=candidates.map(id=>{
    const alt=family.find(r=>String(r.key)===String(id)).order
    const indices=Array.from(baseline.keys()).filter(i=>baseline[i]!==alt[i])
    return [indices[0],indices.at(-1),indices.length]
  })
  assert.deepEqual(intervals,w.intervals)
  const raw=new Uint8Array(gunzipSync(blob))
  raw[20]^=1
  await assert.rejects(unpack(raw,summary),/checksum/)
  for(const a of [raw.slice(0,-1),raw.slice(4),raw.slice(0,32)])await assert.rejects(unpack(a,{...summary,wire:sha(a)}))
  console.log(board,'4736 predictions,',records.length,'grids,',family.length,'rules, eight evidence masks and four bad records checked')
}
