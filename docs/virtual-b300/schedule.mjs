// Model results and validation-only observations are joined in the UI.
export function bound(n){
  const ticks=103+Math.ceil(32512*n/4995),bytes=n*24576
  return {ticks,bytes,grants:n*8*213,ns:Math.ceil(ticks*1000/2032),
    streaming:Math.ceil(bytes*1000/7672320),issue:988*Math.ceil(n/148)}
}
export function intervals(s){
  if(s.order.length!==41||s.B.length!==41||!s.B.every(x=>x.length===6&&x.every(z=>Number.isInteger(z)&&z>0)))throw Error("Missing duration")
  const same=[],other=[]
  for(let i=0;i<s.order.length;i++){
    // Compare first position in each round, holding position fixed.
    if(s.order[i]!==0)continue
    const last=i?s.order[i-1]:s.initialA
    ;(last===1?same:other).push(s.B[i])
  }
  if(!same.length||!other.length)throw Error("No predecessor comparison")
  return {same,other}
}
export function median(values){
  const a=values.slice().sort((x,y)=>x-y),n=a.length
  return (a[n>>1]+a[(n-1)>>1])/2
}
export function summary(s,j){
  if(!Number.isInteger(j)||j<0||j>=6)throw Error("Invalid replay")
  const {same,other}=intervals(s)
  const describe=group=>{
    const a=group.map(v=>v[j])
    return {n:a.length,lo:Math.min(...a),hi:Math.max(...a),med:median(a)}
  }
  const a=describe(same),b=describe(other),lo=Math.min(a.lo,b.lo),hi=Math.max(a.hi,b.hi)
  return {a,b,lo,hi,best:2*lo*hi/(lo+hi),error:(hi-lo)/(hi+lo)}
}
export function worst(p,lo,hi){return Math.max(Math.abs(p-lo)/lo,Math.abs(p-hi)/hi)}
export function unpaid(s,generous=false){
  const {bytes}=bound(s.t),durations=s.B.map(r=>r[5])
  const limit=generous?9000000:7672320,slack=generous?111:0
  const debt=t=>Math.max(0,bytes-Math.floor((t+slack)*limit/1000))
  const longest=Math.max(...durations)
  return {longest,median:median(durations),remaining:debt(longest),below:durations.filter(t=>debt(t)>0).length}
}
