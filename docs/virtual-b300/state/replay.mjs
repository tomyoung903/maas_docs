import {unpack,simulate} from './chip.mjs'
import {check,decide} from './core.mjs'

const pipes=['fp','sfu','exchange','integer','conversion','uniform','control','memory','tensor']
export function issue(input,notify=()=>{}){
  const {program,launch,r,w,steps,rule}=input
  const {warp,paths}=program,{blocks,cap,waves}=launch
  const programs=paths.map(p=>p.map(([kind,...rest])=>unpack([pipes[kind],...rest])))
  let grid=0
  const runs=waves.map(groups=>{
    let sms=0
    const g=groups.map(([copies,...ids])=>{
      check(Number.isSafeInteger(copies)&&copies>0&&ids.length&&ids.length%warp===0&&ids.length<=Math.min(64,warp*cap),'cohort size')
      check(ids.every(i=>Number.isInteger(i)&&i>=0&&i<programs.length),'path index')
      grid+=copies*ids.length/warp
      sms+=copies
      return {copies,ids}
    })
    check(sms>0&&sms<=148,'SMs')
    return g
  })
  check(grid===blocks,'block count')
  const chip={w:warp,programs,waves:runs,sms:148,clock:2032000,rate:7672320000,grid}
  const decisions=decide(r,w,steps,rule)
  const modes=[...new Set(decisions.map(v=>v.mode))]
  const out={}
  for(const [i,m]of modes.entries()){
    notify({mode:m,index:i+1,total:modes.length})
    const {series,...v}=simulate(chip,m)
    check(v.ticks===series.reduce((a,x)=>a+x.duration,0),'wave ticks')
    out[m]=v
  }
  return {out,decisions}
}
if(typeof self!=='undefined'&&typeof document==='undefined')self.onmessage=e=>{
  try{self.postMessage({result:issue(e.data,progress=>self.postMessage({progress}))})}
  catch(e){self.postMessage({error:e.message})}
}
