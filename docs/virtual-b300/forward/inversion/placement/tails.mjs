// Exact check of four minimal sets of store deadlines.
// No optimization libraries or solver tolerances enter this verifier.
import {D,L,H,ceil} from './dual.mjs'
import {schedules} from './limits.mjs'
const horizon=3408
const ok=(b,s)=>{if(!b)throw Error('Store proof: '+s)}
const whole=(v,min,max)=>Number.isSafeInteger(v)&&v>=min&&v<=max
const ts=t=>whole(t,0,horizon-1)
export function slotsFromHex(mask){
  ok(/^[0-9a-f]{37}$/.test(mask),'placement mask')
  const x=BigInt('0x'+mask)
  return Array.from({length:148},(_,i)=>21+Number((x>>BigInt(i))&1n))
}
export function hexFromSlots(slot){
  ok(slot.length===148&&slot.every(v=>v===21||v===22),'capacity choices')
  return slot.reduce((s,v,i)=>s+(BigInt(v-21)<<BigInt(i)),0n).toString(16).padStart(37,'0')
}
function tail(events){
  const count=new Int16Array(horizon+1)
  for(const t of events){ok(ts(t),'store time');count[t]++}
  for(let t=horizon-1;t>=0;t--)count[t]+=count[t+1]
  return count
}
function data(table,n,d){
  const caps=Array(36).fill(4).concat([3,1])
  const vectors=[]
  for(let i=0;i<caps.length;i++){
    const off=Math.min(i,36),blocks=i===37&&n===2367?15:16
    const at=window=>{
      const local=table.get(d*1000+window*20+blocks)
      ok(local.stores.length===blocks*4,'one store per warp')
      return tail(local.stores.map(t=>t+off))
    }
    vectors.push([at(21),at(22)])
  }
  const rows=Array.from({length:horizon},(_,t)=>{
    const delta=new Int16Array(38)
    let base=0,top=0
    for(let i=0;i<38;i++){
      const [a,b]=vectors[i]
      base+=a[t]*caps[i]
      top+=Math.max(a[t],b[t])*caps[i]
      delta[i]=b[t]-a[t]
    }
    const ceiling=ceil(t*D+L+top*H)
    return {t,base,delta,top,ceiling}
  })
  return {n,d,caps,rows}
}
function values(slot){
  const cnt=new Int16Array(38)
  ok(slot.length===148,'SM count')
  for(let i=0;i<148;i++){
    ok(slot[i]===21||slot[i]===22,'window')
    cnt[i===147?37:i>>2]+=slot[i]-21
  }
  return cnt
}
function stores(r,cnt){
  let sum=r.base
  for(let i=0;i<38;i++)sum+=cnt[i]*r.delta[i]
  return sum
}
export function scan(model,slot,full=false){
  const cnt=values(slot)
  let time=0,worst=-1,n=0,count=0,tick=0,second=0
  for(const r of full?model.rows:model.active){
    const w=stores(r,cnt),q=r.t*D+L+w*H,b=ceil(q)
    if(b>time){second=time;time=b;count=1}
    else if(b===time){second=b;count++}
    else second=Math.max(second,b)
    if(q>worst){worst=q;tick=r.t;n=w}
  }
  return {time,worst,tick,n,count,second}
}
export function details(model,slot){
  const cnt=values(slot)
  return model.rows.map(r=>{const w=stores(r,cnt);return [r.t,w,ceil(r.t*D+L+w*H)]})
}
function bound(model,terms,mode){
  // Minimize or maximize an integer linear form. Each group can set
  // every bit independently. The coefficient sign determines its endpoint.
  let c=0
  const x=new Int32Array(38)
  for(const [t,a]of terms){
    ok(ts(t)&&whole(a,-256,256),'integer coefficient')
    const r=model.rows[t]
    c+=r.base*a
    for(let j=0;j<38;j++)x[j]+=r.delta[j]*a
  }
  for(let j=0;j<38;j++)c+=mode(0,x[j])*model.caps[j]
  return c
}
const cap=(t,T)=>Math.floor(((T-t)*D-L)/H)
export function auditOne(table,cert){
  const {n,d,support,low,lower,one,blend,lattice,high}=cert
  ok((n===2367||n===2368)&&(d===294||d===434)&&whole(low,3500,3800)&&whole(high,low,3800),'scenario')
  const model=data(table,n,d)
  const covered=new Set()
  const chosen=new Set(support.map(a=>a[0]))
  const add=t=>{
    ok(ts(t)&&!covered.has(t),'duplicate or invalid row '+t)
    covered.add(t)
  }
  ok(chosen.size===support.length&&chosen.size>0,'support size')
  const weights=list=>{
    ok(list.length>0&&list.length<=64,'nonempty combination')
    let a=0
    for(const [t,z]of list){ok(chosen.has(t)&&whole(z,1,256),'weight from support');a+=z}
    ok(a<=256,'weight total')
    return a
  }
  for(const t of chosen)add(t)
  model.active=support.map(([t])=>model.rows[t])
  model.cert=cert
  // The selected rows alone exclude any deadline smaller than low.
  weights(lower)
  const budget=lower.reduce((a,[t,z])=>a+z*cap(t,low-1),0)
  const floor=bound(model,lower,Math.min)
  ok(floor>budget,'selected lower bound')
  model.floor=floor;model.budget=budget
  const worst=Math.max(...model.rows.map(r=>r.ceiling))
  ok(worst===high,'upper endpoint')
  for(const r of model.rows)if(!chosen.has(r.t)&&r.ceiling<low)add(r.t)
  const easy=covered.size-support.length
  // The t row is dominated as an unrounded time by a convex combination.
  for(const [t,list]of [...one.map(([t,j])=>[t,[[j,1]]]),...blend]){
    add(t)
    const k=weights(list)
    const delta=bound(model,[[t,k],...list.map(([s,z])=>[s,-z])],Math.max)
    const rhs=list.reduce((u,[s,z])=>u+(s-t)*z,0)
    ok(Number.isSafeInteger(delta*H)&&Number.isSafeInteger(rhs*D)&&delta*H<=rhs*D,'weighted dominance')
  }
  // The last excluded row may have a strictly larger fractional time.
  // Integer ceilings require checking only the possible deadlines T.
  let checks=0
  for(const [t,series]of lattice){
    add(t)
    ok(series.length===model.rows[t].ceiling-low,'deadline coverage')
    for(const [i,[k,list]]of series.entries()){
      const T=low+i
      ok(whole(k,1,256),'integer divisor');weights(list)
      const delta=bound(model,[[t,k],...list.map(([s,z])=>[s,-z])],Math.max)
      const value=list.reduce((u,[s,z])=>u+cap(s,T)*z,delta)
      ok(value<k*(cap(t,T)+1),'lattice bound')
      checks++
    }
  }
  ok(covered.size===horizon,'coverage of excluded rows')
  // Every retained inequality alone can determine the final tick,
  // even in comparison with all 3,407 other rows.
  for(const [t,u,mask]of support){
    const slot=slotsFromHex(mask)
    const a=scan(model,slot,true),b=scan(model,slot)
    ok(a.time===u&&a.tick===t&&a.count===1&&a.second<u&&a.time===b.time,'strict witness at '+t)
  }
  model.checks={easy,single:one.length,weighted:blend.length,integer:lattice.length,checks,retained:support.length}
  return model
}
export function audit(path,certs){
  const table=schedules(path)
  const all=certs.map(c=>auditOne(table,c))
  ok(all.length===4&&new Set(all.map(a=>a.n+'/'+a.d)).size===4,'complete scenario list')
  return {table,all}
}
