import {fetchFrame} from './frames.mjs'
import {experiment,codes} from './cross_clock.mjs'
import {create} from './witness.mjs'
self.onmessage=async e=>{
 try{
   const {frame,cut,source,route,percent}=e.data
   const z=await fetchFrame(frame,new URL('../',import.meta.url))
   const note=v=>self.postMessage({note:v})
   if(route){
     const api=create(z,cut,source,route,note)
     const lo=api.run(0),hi=api.run(api.max)
     const goal=lo.ticks+Math.round((hi.ticks-lo.ticks)*percent/100)
     const proof=api.find(goal)
     self.postMessage({witness:{proof,goal,lo,hi,count:api.size,sourceTicks:api.sourceTicks,route}})
   }else{
     const out=experiment(z,cut,source,codes,(wi,base,name)=>{
       note({phase:'model',wi,total:z.waves.length,name})
       return null
     })
     self.postMessage({models:out.models})
   }
 }catch(e){self.postMessage({error:e.message||String(e)})}
}
