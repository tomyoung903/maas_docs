// Derive all displayed choices before looking at measurements.
const insist=(t,why)=>{if(!t)throw Error(why)}
export function decisions(m,s){
  insist(Number.isInteger(m)&&m>=80&&m<=8192&&m%16===0,'Unsupported row count')
  insist(s.ns.length===3&&s.ticks.length===3,'Bad forecast')
  for(let i=0;i<3;i++)insist(s.ns[i]>0&&s.ns[i]===Math.ceil(s.ticks[i]*125/254),'Bad clock')
  const fixed=s.code[1]===37
  insist(fixed===(m<=256),'Unknown axis dispatch')
  const n=fixed?Math.ceil(m/128)*16:Math.ceil(m/256)*8
  const prior=s.ns,limited=[...s.ns]
  if(!fixed){
    insist(s.limited===Math.ceil(s.limitedTicks*125/254)&&s.limited>0,'Bad limited clock')
    limited[1]=s.limited
  }
  function plan(slots,sub,ns){
    const workers=Math.min(n,fixed?74:slots),list=Array.from({length:workers},(_,i)=>[i,0])
    if(!fixed)for(const [z,t]of sub){
      insist(Number.isInteger(z)&&z>=0&&z<workers&&Number.isInteger(t)&&t>=list.at(-1)[1],'Invalid ticket')
      list.push([z,t])
    }
    insist(list.length===n,'Missing tickets')
    return {workers,slots:fixed?74:slots,list,ns,k:ns.indexOf(Math.min(...ns))}
  }
  return {n,fixed,left:plan(37,s.base,prior),right:plan(33,s.packed,limited)}
}
export function distribution(q,at){
  insist(Number.isInteger(at)&&at>=1&&at<=q.list.length,'Ticket out of range')
  const counts=Array(q.workers).fill(0)
  for(let i=0;i<at;i++)counts[q.list[i][0]]++
  const peak=Math.max(...counts)
  return {counts,peak,full:counts.filter(x=>x===peak).length,z:q.list[at-1][0],tick:q.list[at-1][1]}
}
export function observed(sample){
  const a=sample.rounds
  insist(a.length===41&&a.every(r=>r.length===3&&r.every(x=>Number.isSafeInteger(x)&&x>0)),'Invalid observations')
  const cols=[0,1,2].map(j=>a.map(r=>r[j]).sort((x,y)=>x-y))
  const ns=cols.map(x=>x[20])
  return {ns,k:ns.indexOf(Math.min(...ns)),cols}
}
export function contrast(obs,x,y){
  const a=obs.cols[x],b=obs.cols[y]
  return {delta:obs.ns[x]-obs.ns[y],lo:a[0]-b.at(-1),hi:a.at(-1)-b[0]}
}
