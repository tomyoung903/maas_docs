import {getClusters,cluster} from './cluster.mjs?v=61'
let pack
const cache=new Map()
self.onmessage=async({data})=>{
  const {id,mode,poll}=data
  const key=[id,mode,poll].join('/')
  try{
    if(!pack)pack=getClusters()
    const p=(await pack)[id]
    if(!p)throw Error('No matching program')
    for(const option of [poll,!poll]){
      const name=[id,mode,option].join('/')
      if(!cache.has(name))cache.set(name,cluster(p,mode,option))
    }
    const other=cache.get([id,mode,!poll].join('/'))
    self.postMessage({key,result:cache.get(key),other:{issues:other.summary[2],ticks:other.ticks,first:other.atoms[0][0]}})
  }catch(e){self.postMessage({key,error:String(e)})}
}
