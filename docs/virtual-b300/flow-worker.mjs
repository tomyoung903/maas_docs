import {readPrograms,schedule} from './flow.mjs'
self.onmessage=async ({data:i})=>{
  try{
    const r=await fetch('flow-paths.txt')
    if(!r.ok)throw Error('Could not load the instruction stream')
    const launches=readPrograms(await r.text())
    const info=schedule(launches[i])
    self.postMessage({i,info})
  }catch(e){self.postMessage({i,error:String(e)})}
}
