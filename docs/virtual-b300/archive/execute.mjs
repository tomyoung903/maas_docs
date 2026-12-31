// Pure execution accepts anonymous programs only. Every time is a virtual time.
import {run} from './geometry-replay.mjs'
import {simulate as panel} from './panels.mjs'
export function predict(source,cache=new Map()){
  if(source.startsWith('T ')){
    const args=source.trim().split(' ').slice(1).map(Number)
    const p=panel(args,[148],0)
    return {stream:p.ns,local:Math.ceil(p.ideal*1000/2032),steps:p.actions,ticks:p.ticks,
      localTicks:p.ideal,blocks:p.blocks,tasks:p.tasks,bytes:p.hbm,workers:p.workers}
  }
  const {rows:{stream:s,local:l}}=run(source,cache)
  return {stream:s.ns,local:l.ns,steps:s.events,ticks:s.ticks,localTicks:l.ticks,
    issues:s.issues,bytes:s.request_bytes,waves:s.waves,barriers:s.barriers,
    ...(s.remote!=null?{remote:s.remote,delivered:s.delivered}:{})}
}
