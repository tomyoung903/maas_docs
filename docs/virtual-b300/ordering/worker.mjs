import {fetchFrame} from './frames.mjs'
import {pair} from './pair_clock.mjs'
self.onmessage=async e=>{
  try{
    const {frame,cut,choice}=e.data
    const z=await fetchFrame(frame)
    self.postMessage({progress:0})
    const info=pair(z,cut,choice,progress=>self.postMessage({progress}))
    self.postMessage({info})
  }catch(e){self.postMessage({error:e.message})}
}
