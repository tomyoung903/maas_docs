import {makeFeedback,repeat} from './feedback.mjs'
self.onmessage=async({data:{q,layout,service,limit,ordered}})=>{
  try{
    const r=await fetch(new URL('feedback.wasm',import.meta.url))
    if(!r.ok)throw Error('WebAssembly file unavailable')
    const raw=await r.arrayBuffer()
    if(!WebAssembly.validate(raw))throw Error('This browser needs WebAssembly with SIMD.')
    const machine=makeFeedback(raw)(q,layout,service,259072,ordered)
    const {runs,cycle}=repeat(machine,limit,n=>self.postMessage({progress:n}))
    self.postMessage({cycle,rows:runs.map(r=>({ticks:r.report.clock.ticks,loads:r.loads,charged:r.charged}))})
  }catch(e){self.postMessage({error:e.message})}
}
