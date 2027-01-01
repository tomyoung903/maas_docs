/* Check raw medians against a shared slope and an additive offset.
   The offset interval is exact in integer units. Only labels are rounded. */
import {price,grid,baseline} from './order.mjs'
export const trio=Object.freeze([560,882,912])
export const quartet=Object.freeze([352,560,882,2])
export const nominal=Object.freeze([125,254])
export const extremal=Object.freeze([211232,319223])
export const exactError=Object.freeze([10089,319223])
const whole=(n,a,b)=>Number.isSafeInteger(n)&&a<=n&&n<=b
function ensure(v,s){if(!v)throw new Error(s)}
export function median(xs){
  ensure(Array.isArray(xs)&&xs.length===21&&xs.every(x=>whole(x,0,100000)),'Expected 21 raw times')
  return [...xs].sort((a,b)=>a-b)[10]
}
export function catalog(curves,samples){
  const entries=new Map()
  for(const x of samples){
    ensure(!entries.has(x.address)&&median(x.times)===x.ns,'Observation changed')
    const curve=curves[x.program]
    const ticks=d=>price(curve,d)+grid(curve.pattern,x.blocks)
    ensure(ticks(baseline)===x.ticks[2],'Clock mismatch')
    entries.set(x.address,{...x,ticks,name:x.name.replace(/-\d+x\d+$/,'')})
  }
  ensure(entries.size===280,'Missing rows')
  for(const i of [...trio,...quartet,881,896,772,288]){
    const a=entries.get(i)
    ensure(curves[a.program].terms.every(t=>t.slice(1).every(x=>x===0)),'Expected a fixed path')
  }
  return entries
}
function ratio(pair,low,high){
  ensure(Array.isArray(pair)&&pair.length===2&&whole(pair[0],low,high)&&whole(pair[1],1,high),'Bad ratio')
  return pair
}
export function windows(entries,ids,rate,err){
  const [q,w]=ratio(rate,1,400000),[p,d]=ratio(err,0,400000)
  ensure(p<d&&ids.length>=1,'Invalid tolerance or subset')
  const den=w*d
  const rows=ids.map(id=>{
    const a=entries.get(id)
    ensure(a&&a.board==='B','Only card B is in this comparison')
    const t=a.ticks(baseline),center=d*(a.ns*w-t*q),radius=p*a.ns*w
    const lo=center-radius,hi=center+radius
    ensure([lo,hi].every(Number.isSafeInteger),'Interval too wide')
    return {id,name:a.name,blocks:a.blocks,t,ns:a.ns,lo,hi}
  })
  const lower=Math.max(...rows.map(a=>a.lo)),upper=Math.min(...rows.map(a=>a.hi))
  return {rows,lower,upper,den,ok:lower<=upper}
}
export function possible(entries,ids,basisPoints=300){
  ensure(whole(basisPoints,0,900)&&ids.length>0,'Invalid tolerance')
  let left=[0,1],right=null,need=null,limit=null
  const positive=(x,y)=>x[0]*y[1]>y[0]*x[1]
  for(const i of ids)for(const j of ids){
    const a=entries.get(i),b=entries.get(j),dt=a.ticks(baseline)-b.ticks(baseline)
    const v=10000*(a.ns-b.ns)-basisPoints*(a.ns+b.ns)
    if(dt===0&&v>0)return {ok:false}
    if(dt>0&&positive([v,dt],left)){left=[v,dt];need=[i,j]}
    if(dt<0&&(right===null||positive(right,[-v,-dt]))){right=[-v,-dt];limit=[i,j]}
  }
  return {left,right,need,limit,ok:!right||(right[0]>0&&!positive(left,right))}
}
export function edits(entries,abs,log){
  ensure(whole(abs,0,3)&&whole(log,0,1),'Invalid number of substitutions')
  const vals=[]
  let tight,violations=0
  for(const a of entries.values()){
    const xs=a.times.slice(),changed=[]
    if(a.address===560){
      for(const i of [0,1,4].slice(0,abs)){
        ensure(xs[i]===1120,'Unexpected abs input')
        xs[i]=1152;changed.push(i)
      }
    }
    if(a.address===912&&log){
      ensure(xs[0]===1280,'Unexpected log10 input')
      xs[0]=1312;changed.push(0)
    }
    const m=median(xs)
    const y=662*a.ticks([1,1,1])+(a.board==='A'?918000:890330)
    const diff=Math.abs(y-1000*m)
    if(!tight||diff*tight.m>tight.diff*m)tight={diff,m,a}
    if(diff>30*m)violations++
    if(a.address===560||a.address===912)vals.push({a,xs,m,changed,y})
  }
  return {vals,violations,tight}
}
