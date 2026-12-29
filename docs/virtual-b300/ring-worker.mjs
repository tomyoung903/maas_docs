import {getRings,ring} from './ring.mjs?v=59'
let pack
const cache=new Map()
self.onmessage=async({data})=>{
  const {id,stream,poll}=data
  const key=[id,stream,poll].join('/')
  try{
    if(!pack)pack=getRings()
    const p=(await pack)[id]
    if(!p)throw Error('No matching program')
    for(const option of [poll,!poll]){
      const name=[id,stream,option].join('/')
      if(!cache.has(name))cache.set(name,ring(p,stream,option))
    }
    const other=cache.get([id,stream,!poll].join('/'))
    self.postMessage({key,result:cache.get(key),other:{issues:other.summary[2],ticks:other.ticks,first:other.atoms[0][0]}})
  }catch(e){self.postMessage({key,error:String(e)})}
}
