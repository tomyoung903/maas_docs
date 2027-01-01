import {full} from './full.mjs'
import {calendar,simulate} from './dual.mjs'
export function coupled(path,n,k,d,c,miss,force=false){
  const guess=simulate(path,n,k,d,c,miss)
  if(guess.ticks!==null&&!force)return guess
  const all=full({path,tiles:n,cap:16,arity:1},k,d,c,miss,false,true)
  const z=all.clock
  const ref={window:k,ready:d,retention:c}
  const result=calendar(all.commands,n,ref,miss,z.issues,all.drain,z.lastGrant,true)
  for(const key of ['l2','hbm','lastRead','ticks']){
    if(result[key]!==z[key]||guess.ticks!==null&&result[key]!==guess[key])throw Error('Calendar disagreement in '+key)
  }
  if((guess.ticks===null)!==(all.late>0))throw Error('The queue feedback check failed.')
  if(guess.ticks!==null)return guess
  return {...result,late:all.late,firstDelay:guess.delay}
}
