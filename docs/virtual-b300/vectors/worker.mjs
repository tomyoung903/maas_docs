import {simulate}from './build/vector.mjs'
self.onmessage=({data})=>{
  try{
    const {path,cap,arity,tiles,rule}=data
    self.postMessage({result:simulate({path,cap,arity,tiles},rule)})
  }catch(e){self.postMessage({error:e.message})}
}
