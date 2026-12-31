import {predict} from './execute.mjs'
const asHex=bytes=>[...new Uint8Array(bytes)].map(v=>v.toString(16).padStart(2,'0')).join('')
const library=async file=>{
  const r=await fetch(new URL(file+'.json',import.meta.url))
  if(!r.ok)throw Error('Could not fetch '+file+' ('+r.status+')')
  return r.json()
}
let programs
export async function unpack(payload,h){
  const data=Uint8Array.from(atob(payload),c=>c.charCodeAt(0))
  const body=await new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer()
  if(asHex(await crypto.subtle.digest('SHA-256',body))!==h)throw Error('Program digest mismatch')
  return new TextDecoder('utf-8',{fatal:true}).decode(body)
}
export async function simulateCase(id){
  programs??=Promise.all([library('index'),library('programs')])
  const [index,tapes]=await programs
  const hash=index.find(row=>row[0]===id)?.[4]
  if(!hash)throw Error('Program unavailable for this input')
  const source=await unpack(tapes[hash],hash)
  const result=predict(source)
  return {id,hash,source,result}
}
if(typeof self!=='undefined'&&typeof WorkerGlobalScope!=='undefined'&&self instanceof WorkerGlobalScope){
  self.onmessage=async({data})=>{
    try{self.postMessage(await simulateCase(data))}
    catch(e){programs=null;self.postMessage({id:data,error:String(e.message)})}
  }
}
