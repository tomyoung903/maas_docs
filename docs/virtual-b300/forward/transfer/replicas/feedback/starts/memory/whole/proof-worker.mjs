import {big,examine} from './bounds.mjs'
self.onmessage=e=>{
 try{
  const {archive,ticks,text}=e.data,db=big(text)
  const n=examine({archive,ticks,db},i=>{if(i%25===0)postMessage({checked:i})})
  postMessage({checked:n,done:true})
 }catch(x){postMessage({message:x.message})}
}
