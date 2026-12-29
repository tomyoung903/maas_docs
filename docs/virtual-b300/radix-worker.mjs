import {trial,getRadix} from './radix.mjs?v=57'
const raw=getRadix()
const cache=new Map()
self.onmessage=async({data})=>{
  const {id,width,bit}=data
  try{
    const [isa,inputs]=await raw
    const key=width+'.'+bit
    if(!cache.has(key)){
      const results=[148,1184].map(t=>trial(isa,inputs,t,width,bit))
      cache.set(key,results)
    }
    self.postMessage({id,results:cache.get(key)})
  }catch(e){self.postMessage({id,error:String(e)})}
}
