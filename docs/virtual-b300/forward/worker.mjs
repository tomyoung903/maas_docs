import {simulate} from './build/step.mjs'
self.onmessage=({data})=>{
  try {
    const trace=[]
    const {clock,front}=simulate(data.input,data.mode,false,trace)
    self.postMessage({clock,front,trace})
  } catch(e) {
    self.postMessage({message:e.message||String(e)})
  }
}
