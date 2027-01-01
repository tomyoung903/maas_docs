import {full} from './mixed.mjs'
import {schedules,apply,pathRows} from './limits.mjs'
self.onmessage=({data:{slot,tiles,path,delay,miss}})=>{
  try{
    const z=apply(schedules(path),tiles,slot,delay,miss,true)
    const q=full({tiles,path,arity:1,cap:16},slot,delay,delay,miss,true,true)
    const {wp}=pathRows(z)
    if(q.late||q.clock.ticks!==z.ticks||q.clock.hbm!==z.hbm||q.clock.l2!==z.l2||z.drain!==q.drain||
      JSON.stringify(q.commands)!==JSON.stringify(z.commands))throw Error('Chronological replay did not match the two queues.')
    self.postMessage({time:q.clock.ticks,warp:q.clock.issues,memory:q.commands.length,anchor:wp[1],count:wp[2]})
  }catch(e){self.postMessage({error:e.message})}
}
