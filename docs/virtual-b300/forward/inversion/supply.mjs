import {D,H,L} from './dual.mjs'
export const slots=3201, period=15988995, ticks=2168144
export const issue=i=>Math.floor(i*H/D)
const affirm=(q,i)=>{if(!q)throw Error('Packet schedule failed at load '+i)}
export function footprints(k){
  if(!Number.isSafeInteger(k)||k<1||k>1024)throw Error('Sector budget out of range.')
  const per=Math.floor(k/16),pos=per*148
  return {per,pos,unused:(k-16*per)*148,need:Math.max(0,slots-pos),peak:pos*512*2032/434/1e6,feasible:pos>=slots}
}
export function replay(){
  const gcd=(a,b)=>b?gcd(b,a%b):a
  const cycle=D/gcd(D,H)
  affirm(cycle*(slots/gcd(slots,cycle))===period&&period*H===ticks*D,'period')
  affirm(3200*H<434*D&&434*D<=3201*H&&L<=H,'rates')
  affirm(Number.isSafeInteger((ticks+435)*D)&&Number.isSafeInteger((period+slots)*H),'integer range')
  const prev=new Int32Array(148).fill(-1000)
  let l=0,h=0,last=-1,minPort=1e9,minReuse=1e9,slow=0,high=0,low=0
  let tie=0,widest=0,used=0
  for(let i=0;i<period;i++){
    const t=issue(i),pos=i%slots,sm=pos%148
    const gap=issue(i+slots)-t, spacing=t-prev[sm]
    if(gap===434)low++;else high++
    minReuse=Math.min(gap,minReuse)
    minPort=Math.min(spacing,minPort)
    tie=t===last?tie+1:1
    widest=Math.max(widest,tie)
    used+=t!==last
    l=Math.max(l,t*D)+L
    const fresh=Math.max(l,h)
    h=fresh+H
    const end=Math.floor((h+D-1)/D)
    slow+=end-t===2
    affirm(t>=last&&gap>=434&&spacing>=12&&end-t<=2&&
      pos<148*(sm<93?22:21)&&h===L+(i+1)*H&&Number.isSafeInteger(h),i)
    last=t;prev[sm]=t
  }
  for(let i=0;i<slots;i++){
    const s=i%148
    if(i<148)affirm(issue(period+i)-prev[s]>=12,'wrap')
    affirm(issue(period+i)===issue(i)+ticks,'repeat')
  }
  affirm(minReuse===434&&minPort===12&&h===L+ticks*D&&used===ticks,'total')
  return {period,ticks,minPort,minReuse,slow,low,high,widest,used}
}
