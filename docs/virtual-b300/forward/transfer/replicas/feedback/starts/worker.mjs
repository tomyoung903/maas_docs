import {makeFeedback} from './wide.mjs'
onmessage=async e=>{
 try{
  const {input,layout,service}=e.data
  const r=await fetch(new URL('./wide.wasm',import.meta.url))
  if(!r.ok)throw Error('Could not read the WebAssembly module.')
  const step=makeFeedback(await r.arrayBuffer())(input,layout,service)
  const out=[]
  for(let i=0;i<3;i++){
    const {report,loads,charged}=step.step()
    out.push({clock:report.clock,loads,charged})
    postMessage({call:i+1})
  }
  postMessage({out})
 }catch(e){postMessage({error:e.message})}
}
