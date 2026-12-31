// CPU replay without Python, CUDA, a GPU or a C++ compiler.
import {simulator} from './simulator.mjs'
import {readFileSync as read} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const file=f=>read(new URL(f,import.meta.url))
const load=f=>JSON.parse(file(f))
const sha=b=>createHash('sha256').update(b).digest('hex')
assert.equal(sha(file('seal.json')),'22b3a2e9e220dd1ca470574ce797215798a643569a5c7a0d9275422d2db8e539')
const {content,source}=load('seal.json')
for(const [f,digest]of Object.entries(content))assert.equal(sha(file(f)),digest,f)
for(const [f,digest]of Object.entries(source))if(f!=='guard.py')assert.equal(content[f],digest,f)
const p=load('predictions.json'),q=load('offline-plan.json')
assert.equal(p.image,content['example_set.cubin'])
assert.equal(p.requests,content['requests.json'])
assert.equal(p.predictions.length,96)
assert.deepEqual(q.requests,load('requests.json'))
assert.equal(new Set(q.order).size,96)
assert.equal(new Set(p.predictions.map(x=>x.sha256)).size,72)
const fast=simulator(file('pipeline.wasm')),plain=simulator(null)
let bytes=0,issues=0
for(const [i,z]of p.predictions.entries()){
  const r=q.requests[i],path='programs/'+String(i).padStart(2,'0')+'.txt'
  assert.equal(i,z.id)
  assert.equal(i,r.id)
  assert.equal(z.launch.function,r.q.function)
  assert.equal(z.sha256,content[path])
  const text=file(path).toString('ascii')
  assert(!text.includes(r.q.function))
  const a=await fast(text),b=await plain(text)
  delete a.stages
  assert.deepEqual(a,z.clock)
  for(const [k,v]of Object.entries(b))assert.equal(a[k],v,[i,k].join('/'))
  assert.equal(a.issues,z.work.issues)
  assert.equal(a.bytes,(z.work.loads+z.work.stores)*32)
  if(r.case==='last'||r.case==='aligned')assert.equal(z.sha256,p.predictions[i-1].sha256)
  if(r.case==='over'){
    assert.equal(z.launch.capacity,p.predictions[i-1].launch.capacity-1)
    assert.equal(z.launch.dynamic,p.predictions[i-1].launch.dynamic+1)
  }
  issues+=z.work.issues;bytes+=z.work.requested
}
assert.deepEqual([issues,bytes],[116698496,2504864352])
console.log('All 96 cases agree on both clocks in JavaScript and WebAssembly.',{issues,bytes})
