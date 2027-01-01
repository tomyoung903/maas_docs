import {fetchFrame} from './frames.mjs'
import {pair} from './transport.mjs'
self.onmessage=async e=>{
  try{
    const {frame,mode}=e.data
    const z=await fetchFrame(frame)
    const progress=call=>i=>{
      if(i%131072===0)self.postMessage({call,progress:((call==='b'?1:0)+i/z.issues)/2})
    }
    const v=pair(z,mode,progress)
    self.postMessage({result:v})
  }catch(e){self.postMessage({error:String(e.message)})}
}
