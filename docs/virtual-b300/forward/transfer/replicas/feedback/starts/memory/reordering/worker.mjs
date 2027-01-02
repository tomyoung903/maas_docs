import {check} from './trace.mjs'
self.onmessage=async({data})=>{
  try{
    const {row,chunk}=data
    const file=new URL(chunk[0],import.meta.url)
    const r=await fetch(file)
    if(!r.ok)throw Error('Could not read the address file. HTTP '+r.status)
    const result=await check(row,new Uint8Array(await r.arrayBuffer()),chunk)
    self.postMessage({result})
  }catch(e){self.postMessage({message:e.message})}
}
