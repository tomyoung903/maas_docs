// Check every supported shape against the independent Python runtime.
import fs from 'node:fs'
import {forecast} from '../../docs/virtual-b300/engine.mjs'
import assert from 'node:assert/strict'
const load=n=>JSON.parse(fs.readFileSync(new URL('../../docs/virtual-b300/'+n+'.json',import.meta.url)))
const model=load('device')
const rows=fs.readFileSync(process.argv[2],'utf8').trim().split('\n')
const seen=new Set()
let cases=0, mismatch=0, maxErr=[0,0,0], bad={}
for(const r of rows){
  const [op,...cols]=r.split(',')
  const [t,d,final,old,raw,...dims]=cols.map(Number)
  const out=forecast(model,op,t,d)
  const {g}=out
  const sig=[op,t,d].join('/')
  assert(!seen.has(sig))
  seen.add(sig)
  const got=[g.grid,g.threads,g.slots,g.width,g.jobs,g.rounds,g.waves,out.x.nodes.length]
  assert.deepEqual(got,dims,sig)
  const expected=[final,old,raw], times=[out.predicted,out.previous,out.raw.us].map(a=>Math.round(a*1e6))
  const err=expected.map((v,i)=>Math.abs(v-times[i]))
  maxErr=maxErr.map((v,i)=>Math.max(v,err[i]))
  if(Math.max(...err)>2){
    if(!bad[op])console.log('First mismatch',sig,expected,times)
    bad[op]=(bad[op]??0)+1
    mismatch++
  }
  cases++
}
console.log({cases,mismatch,maxErr,bad})
assert.equal(mismatch,0)
assert.equal(cases,95046)
const obs=load('observations')
for (const [op,t,d,,pred,raw] of obs.warm){
 const p=forecast(model,op,t,d,true)
 assert(Math.abs(pred-p.predicted)<.000002,op+'/'+t+'/'+d)
 assert(Math.abs(raw-p.raw.us)<.000002)
 assert.equal(p.raw.steps.length,p.g.rounds)
}
console.log('Measured panel matches the locked forecasts for '+obs.warm.length+' shapes.')
