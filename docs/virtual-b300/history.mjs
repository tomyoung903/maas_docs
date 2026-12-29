// Service is determined by the wave table and the footprint hypothesis.
// The functions above "compare" receive no sample durations.
import {predict} from './grid.mjs'
export const capacity=132644864
export const sizes=[12,24,48,66,78,96,120,132]
export const programs=['Add','GELU','Multiply','GELU (tanh)']
export const rules=['lru','stream','local']
export function order(u){
  if(!Number.isInteger(u)||u<1||u>8)throw Error('Choose 1 to 8 distinct buffers')
  const ids=[0,1,2,3,4,5,6,7]
  return [ids.slice(u).concat(Array(u).fill(0)),ids.slice(1,u).concat(Array(9-u).fill(0))]
}
export function forecast(m,i,size){
  if(!sizes.includes(size)||!Number.isInteger(i)||i<0||i>=4)throw Error('Unknown sweep')
  const n=size*1048576/(m.spec[i].sectors*32)
  const stream=predict(m,i,n,'stream').ns
  const local=predict(m,i,n,'local').ns
  return Array.from({length:8},(_,k)=>{
    const u=k+1,seq=order(u)
    const total=size+16*new Set(seq[1]).size
    const hit=total*1048576<=capacity
    return {u,i,size,n,seq,stream,local,total,hit,lru:hit?local:stream}
  })
}
export function quantile(a,p){
  if(!a.length||p<0||p>1)throw Error('Bad quantile')
  const b=[...a].sort((x,y)=>x-y),pos=p*(a.length-1),i=Math.floor(pos)
  return b[i]+(pos-i)*(b[Math.ceil(pos)]-b[i])
}
export const median=a=>quantile(a,.5)
export function compare(plan,data){
  const arm=plan.map(x=>{
    const match=data.filter(a=>a.program===x.i&&a.mib===x.size&&a.tiles===x.n&&a.u===x.u)
    if(match.length!==1||['duration','elapsed','prime','idle','position'].some(k=>match[0][k].length!==33))throw Error('Incomplete trials')
    const {duration,elapsed,idle,prime}=match[0]
    if(!duration.every(v=>Number.isFinite(v)&&v>0))throw Error('Invalid duration')
    return {...x,median:median(duration),low:quantile(duration,.1),high:quantile(duration,.9),
            elapsed:median(elapsed),idle:median(idle),prime:median(prime),duration}
  })
  const paired=arm[7].duration.map((v,k)=>v-arm[0].duration[k])
  const ratio=arm[7].median/arm[0].median
  let worst=0
  for(const a of arm)for(const b of arm)if(a.hit===b.hit)
    worst=Math.max(worst,(a.median-b.median)/(a.median+b.median))
  return {arm,paired,ratio,wins:paired.filter(v=>v>0).length,worst}
}
export function summary(rows,rule){
  const errors=rows.map(x=>100*Math.abs(x[rule]/x.median-1))
  return {mape:errors.reduce((a,b)=>a+b,0)/rows.length,near:errors.filter(v=>v<=10).length}
}
