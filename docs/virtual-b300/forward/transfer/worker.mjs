// A dedicated worker receives an anonymous program. No samples or forecasts.
import {simulate} from './pipeline.mjs'
self.onmessage=({data:{program,arm,ordered}})=>{
  const trace=[]
  try{
    const result=simulate(program,arm,ordered,trace)
    self.postMessage({...result,trace})
  }catch(e){self.postMessage({error:String(e)})}
}
