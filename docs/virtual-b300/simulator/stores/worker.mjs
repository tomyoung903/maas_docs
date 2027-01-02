import {runTrial} from './machine.mjs'
self.onmessage=async({data})=>{
  try{
    const result=await runTrial(data,stage=>self.postMessage({stage}))
    self.postMessage({result})
  }catch(e){self.postMessage({error:e.message})}
}
