// The memory forecasts in the CPU archive are pre-measurement reference values.
import {forecast,traffic,top8} from '../../docs/virtual-b300/engine.mjs'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const read=p=>JSON.parse(fs.readFileSync(p,'utf8'))
const get=k=>read(new URL('../../docs/virtual-b300/'+k+'.json',import.meta.url))
const [model,mem,data]=['device','memory','observations'].map(get)
const checks=read(process.argv[2]+'/surface_forecasts.json')
let count=0, maxDelta=0
for(const [op,t,d,results]of Object.values(checks)){
  for(const [scenario,y] of Object.entries(results)){
    const steps=scenario.split(',').map(Number).filter(n=>n&&n<1000).map(n=>{
      const m=Math.abs(n)%500
      return [n<0?m:n>=500?m/2:0,m]
    })
    const pred=traffic(model,mem,op,t,steps)
    const delta=Math.abs(pred.us-y.forecast)
    assert(delta<=.000002,JSON.stringify([op,t,d,scenario,pred,y]))
    maxDelta=Math.max(maxDelta,delta)
    count++
  }
}
assert.equal(count,15312)
console.log('Memory event checks',count,'max delta (µs)',maxDelta)
const refs=read(process.argv[3])
for(const [d,seq,time] of refs){
 const trial=top8(model,seq.split('').map(Number),d)
 assert(Math.abs(time-trial.us)<1e-9)
}
console.log('Rank scheduling checks',refs.length)
const allNames=Object.keys(mem.profiles)
assert.equal(allNames.length,44)
for (const op of allNames){
  for(let t=560;t<=6048;t+=16){
    const m=traffic(model,mem,op,t,[[32,32],[0,32]])
    assert(m.us>0&&m.distinct===64)
  }
}
for(const q of [[0,0],[0,321],[-1,2],[1.5,6]])assert.throws(()=>traffic(model,mem,'at_silu',3024,[q]))
for(const q of [[0,1],[1],[3,4]])if(q.length>1)assert.throws(()=>top8(model,q,3072))
for(const t of [16,33,600.5,8193])assert.throws(()=>forecast(model,'v_cutlass',t,4096))
assert.throws(()=>forecast(model,'v_cutlass',4096,6144))
console.log('All 15,136 memory descriptors valid. Invalid and out-of-domain requests rejected.')
for(const [op,t,d] of [['v_cutlass',1344,4096],['v_cutlass',2720,4096],['at_sum',5472,7168],['at_sdpa',224,7168]]){
 const z=forecast(model,op,t,d,true)
 console.log([op,t,d],z.predicted,z.raw.us,JSON.stringify(z.g),JSON.stringify(data.warm.find(r=>r[0]===op&&r[1]===t&&r[2]===d)))
}
