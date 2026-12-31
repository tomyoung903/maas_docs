// All comparisons are exact integer products. Floating-point conversions
// are confined to the chart and human-readable captions.
export const cases={
  live:['Live inputs → all reads','unique','reads',0,'The first call fetches all live query and KV bytes. The repeat may avoid the full read-sector demand, including stack loads.'],
  rounded:['Reads + a tick per request','unique','reads',125,'Use the live-input rule and allow one extra 2.032 GHz tick per nonempty read instruction in a synchronized group of pairs. This gives the rule more freedom than fractional service alone.'],
  allocate:['Reads + write allocation','unique','allocate',0,'Allow an additional read for each distinct output sector and every sector requested by stack stores. These are hypothetical write allocations.'],
  loose:['Live inputs → all traffic','unique','raw',0,'Let every read and write sector contribute to the possible saving. Keep only the compulsory live query and KV traffic as a minimum.'],
  stream:['Every sector crosses the link','raw','raw',0,'The first call must transfer the full sector count of reads and writes. Any part of this traffic may disappear on the repeat.'],
  allReads:['Every read crosses the link','reads','reads',0,'The first call must transfer every read sector, including repeated requests. The repeat may eliminate all read traffic.'],
  virtual:['First call of the packet model','cost','cost',0,'Use the previous packet simulation’s cold reads and dirty evictions as the first-call charge. Give the repeat full credit for eliminating them.']
}
export const denominator=10000n
const N=BigInt
function check(ok){if(!ok)throw Error('The two-call certificate is inconsistent.')}
function finite(x){return Number.isSafeInteger(x)&&x>0}
export function row(d,caseId,board,stat){
  const [,lo,hi,q]=cases[caseId]
  const [a,b]=d[board]
  const [x,y,m,n]=stat==='range'?[a[0],a[2],b[0],b[2]]:[a[1],a[1],b[1],b[1]]
  check([x,y,m,n,d[lo],d[hi],d.issues].every(finite)&&x<=y&&m<=n&&n<x&&d[lo]<=d[hi])
  return {d,x:N(x)*254n,y:N(y)*254n,m:N(m)*254n,n:N(n)*254n,bytes:N(d[lo]),cap:N(d[hi]),extra:N(q)*N(d.issues)}
}
function ratio(a,h){
  const x=a.x*h.bytes,y=a.n*h.bytes+a.cap*h.y,z=x-y-a.extra*h.bytes
  return {a,h,num:z<0n?0n:z,den:x+y}
}
export function solve(rows,e=0n,k=denominator){
  check(rows.length===90 && e>=0n && e<=k && k>0n)
  const h=rows.reduce((a,b)=>a.bytes*b.y>=b.bytes*a.y?a:b)
  const bounds=rows.map(r=>ratio(r,h))
  const worst=bounds.reduce((a,b)=>a.num*b.den>=b.num*a.den?a:b)
  const cost=x=>(k-e)*x.x-(k+e)*x.n-k*x.extra
  const needs=rows.filter(x=>cost(x)>0n)
  const tight=needs.length?needs.reduce((a,b)=>a.cap*cost(b)<=b.cap*cost(a)?a:b):null
  const denied=bounds.filter(z=>k*z.num>e*z.den).length
  const feasible=!tight||cost(tight)*h.bytes<=tight.cap*(k+e)*h.y
  const minRate=Number(h.bytes*254n*k)/Number((k+e)*h.y*1000n)
  const maxRate=tight?Number(tight.cap*254n*k)/Number(cost(tight)*1000n):Infinity
  check(feasible===(denied===0) && feasible===(k*worst.num<=e*worst.den))
  const sorted=rows.map((a,i)=>{
    const gap=cost(a)*h.bytes-(k+e)*h.y*a.cap
    return {a,pct:100*Number(bounds[i].num)/Number(bounds[i].den),
      rejected:gap>0n,missing:Number(gap>0n?gap:0n)/Number(k*h.bytes*254n)}
  }).sort((a,b)=>b.missing-a.missing||b.pct-a.pct)
  return {h,tight,minRate,maxRate,feasible,denied,sorted,worst,pct:100*Number(worst.num)/Number(worst.den)}
}
export function audit(data){
  check(data.rows.length===90&&new Set(data.rows.map(d=>d.id)).size===90)
  let checked=0
  for(const name of Object.keys(cases))for(const b of ['A','B'])for(const t of ['range','median']){
    const rows=data.rows.map(d=>row(d,name,b,t))
    const r=solve(rows),g=data.models[b][t][name],w=r.worst
    check(g.first===w.a.d.id&&g.limiter===w.h.d.id&&w.num*N(g.den)===w.den*N(g.num))
    check(g.nonzero===r.denied&&g.over3===solve(rows,300n).denied)
    check(Math.abs(g.extra.ns-r.sorted[0].missing)<1e-8)
    check(solve(rows,w.num,w.den).feasible)
    if(w.num>0n)check(!solve(rows,w.num-1n,w.den).feasible)
    checked++
  }
  return checked
}
