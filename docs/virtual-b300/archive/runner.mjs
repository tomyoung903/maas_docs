import {reader} from './ranges.mjs'
import {simulator} from './simulator.mjs'
import {sources} from './sources.mjs'
export {unpack} from './sources.mjs'
async function file(name){
  const r=await fetch(new URL(name,import.meta.url))
  if(!r.ok)throw Error('Could not fetch '+name+' ('+r.status+')')
  return r
}
let external
async function library(name){
  if(name==='index'||name==='programs')return (await file(name+'.json')).json()
  if(!external)external=reader(await (await file('ranges.json')).json())
  try{return await external(name)}
  catch(e){throw Error(e.message+'. The complete archive ZIP also works offline.')}
}
async function prepare(){
  let binary=null
  // If this browser blocks WebAssembly, use the same rules in JavaScript.
  try{
    if(typeof WebAssembly!=='undefined')binary=await (await file('pipeline.wasm')).arrayBuffer()
  }catch{}
  if(binary){
    try{return {run:simulator(binary),accelerated:true}}catch{}
  }
  return {run:simulator(),accelerated:false}
}
let interest
export async function simulateCase(id,progress=null){
  interest??=Promise.all([library('index'),sources(library),prepare()])
  const [index,load,engine]=await interest
  const row=index.find(x=>x[0]===id)
  if(!row)throw Error('Program unavailable for this input')
  const source=await load(row)
  const result=await engine.run(source,progress)
  return {id,hash:row[4],source,result}
}
if(typeof self!=='undefined'&&typeof WorkerGlobalScope!=='undefined'&&self instanceof WorkerGlobalScope){
  self.onmessage=async({data})=>{
    try{
      let sent=-Infinity
      const signal=(n,total)=>{
        const now=performance.now()
        if(now-sent>200&&n<total){
          self.postMessage({id:data,progress:n/total})
          sent=now
        }
      }
      self.postMessage(await simulateCase(data,signal))
    }catch(e){interest=null;self.postMessage({id:data,error:String(e.message)})}
  }
}
