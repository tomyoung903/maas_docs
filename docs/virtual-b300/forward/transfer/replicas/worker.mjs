import {analyze} from './transition.mjs'
import {play} from './step.mjs'
import {createEngine} from './engine.mjs'
async function load(){
  const r=await fetch(new URL('./vector.wasm',import.meta.url))
  if(!r.ok)throw Error('module unavailable')
  const raw=await r.arrayBuffer()
  if(!WebAssembly.validate(raw))throw Error('SIMD unavailable')
  return createEngine(raw)
}
self.onmessage=async({data:{q,mask,ordered,reference,logs}})=>{
  try{
    if(logs){
      const ranks=['alternating','contiguous'].map(choice=>analyze(q.arity,q.tiles,logs[1],logs[0],choice))
      self.postMessage({ranks})
      return
    }
    const schedule=reference?play:await load().catch(()=>play)
    const trace=[]
    const packets=new Uint32Array(4*q.tiles*(1+q.arity))
    const r=schedule(q,mask,ordered,trace,packets)
    self.postMessage({mask,trace,...r,packets,engine:schedule===play?'Reference JS':'WebAssembly'},[packets.buffer])
  }catch(e){self.postMessage({error:e.message})}
}
