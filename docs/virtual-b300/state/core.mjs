// Geometry, symbol bounds and a tiny serialized cache, independent of the DOM.
export const check=(ok,name)=>{if(!ok)throw Error(name)}
export const ids=Array.from({length:23},(_,i)=>i)
export const names=['No sweep',...[16,32,40,48,56,64,72,88,104,144,320].map(m=>m+' MiB once'),'Delay 32k ticks','Delay 100k ticks',...[32,48,64].flatMap(m=>['same','disjoint','half'].map(p=>'2 × '+m+' MiB · '+p))]
export const product=(a,b)=>{
  const p=a*b
  check(Number.isSafeInteger(p),'inexact product')
  return p
}
export const cmp=([a,b],[c,d])=>Math.sign(product(a,d)-product(c,b))
export const asBand=(triple,m)=>m==='median'?[triple[1],triple[1]]:m==='range'?[triple[0],triple[2]]:[Math.max(1,triple[0]-32),triple[2]+32]
export const pairs=list=>list.flatMap((i,t)=>list.slice(t+1).map(j=>[i,j]))
export function clash(a,b){
  const u=Math.min(a[1],b[1]),v=Math.max(a[0],b[0])
  return {u,v,err:[Math.max(v-u,0),v+u]}
}
export const supply=([lo,hi],[p,q])=>[product(q-p,lo),product(q+p,hi)]
export const labelCount=(f,e)=>{
  const n=f.filter(x=>cmp(x.at,e)<=0).at(-1)
  check(n,'missing breakpoint')
  return n
}
export function checkCode(data,point,e){
  const {clique,groups,n}=point
  check(clique.length===n&&new Set(clique).size===n,'clique length')
  const bins=groups.flat()
  check(groups.length===n&&bins.length===23&&ids.every(i=>bins.includes(i)),'label assignment')
  let tested=0
  for(const row of data.bands)for(const g of groups){
    let lo=0,hi=Infinity
    for(const j of g){
      const [l,h]=supply(row[j],e)
      lo=Math.max(lo,l);hi=Math.min(hi,h)
    }
    check(g.length&&lo<=hi,'empty group intersection')
    tested++
  }
  const edges=pairs(clique).map(([i,j])=>{
    const [r,a,b,hi,lo]=data.map.get(23*i+j)
    check(a===i&&b===j||b===i&&a===j,'witness identity')
    const A=data.bands[r][a],B=data.bands[r][b]
    check(A[1]===hi&&B[0]===lo&&cmp(clash(A,B).err,e)>0,'invalid witness')
    return {r,a,b,hi,lo}
  })
  return {tested,edges}
}
export function table(rows,info,m){
  const map=new Map()
  for(const {pair:[i,j],witness:w}of info.edges){
    map.set(23*i+j,w)
    map.set(23*j+i,w)
  }
  check(map.size===506,'edge count')
  return {map,bands:rows.map(r=>r.actual.map(y=>asBand(y,m))),...info}
}
export function scratch(a,b){
  const real=b<1000?b:0,last=real*4096
  const first=a?last:0
  const overlap=a<0?0:a>500?first/2:first
  return {volume:first+last,last,union:first+last-overlap}
}
export const settings={
 union:['Distinct tags','Count all distinct target and intervening tags, including writes. Charge every store to HBM. This is the primary rule.'],
 last:['Last sweep','Count just the final sweep. The two-sweep history loses all information about the first region.'],
 volume:['Sum of bytes','Count both scratch sweeps in full, even when they address the same region.'],
 reads:['Read tags','Count only read footprints for retention. The timing model still charges stores to HBM.'],
 copies:['Half replicated','Each pair of tags takes three slots. This tests one replication hypothesis for every target.'],
 both:['Second queue','Use distinct tags and charge every read and write to a second, concurrent L2 queue at 23 TB/s.'],
 defer:['Defer store traffic','Use distinct tags and the second queue. Charge HBM for cold reads and allow stores to drain after the target.'],
 hot:['Always hot','Apply a 294-cycle read delay to every launch and bill only stores to HBM.'],
 cold:['Always cold','Charge every request to HBM and apply a 434-cycle read delay.'],
 stream:['No read floor','Charge every request to HBM. Wait for service and instruction constraints without a fixed read delay.'],
 local:['Issue only','Track issue, control fields and local service times. Skip both external queues and fixed read delays.']
}
export const methods=Object.keys(settings)
export const labels={local:'Issue only',stream:'No read floor',hot:'Hot',cold:'Cold',bothHot:'Hot + L2',bothCold:'Cold + L2',deferHot:'Hot · deferred writes',deferCold:'Cold · deferred writes'}
export function decide(r,w,sc,method){
  check(methods.includes(method),'rule')
  return sc.map(([a,b])=>{
    if(['local','stream','hot','cold'].includes(method))return {mode:method,tags:null}
    const {volume,last,union}=scratch(a,b)
    const part=method==='volume'?volume:method==='last'?last:union
    const count=method==='reads'?r+part:r+w+2*part
    const tags=method==='copies'?Math.ceil(count*3/2):count
    const live=tags<=1036288
    const extended=method==='both'||method==='defer'
    return {tags,mode:extended?method+(live?'Hot':'Cold'):live?'hot':'cold'}
  })
}
export function lru(c,model,e){
  check(Number.isInteger(c)&&c>=2&&c<=8&&['reverse','singleton'].includes(model)&&e>=0,'LRU inputs')
  const seq=model==='reverse'?[...ids.slice(0,c-1).map(i=>String.fromCharCode(67+i)),'A']:['A','B','A','C']
  const start=model==='reverse'?[['A','B'],['B','A']]:[[],['A']]
  const trace=[]
  let stacks=start.map(s=>({s,t:0}))
  function record(probe){
    const [a,b]=stacks.map(t=>t.t)
    trace.push({probe,stacks,lo:Math.max(0,a-e,b-e),hi:Math.min(a,b)+e})
  }
  record('Initial')
  for(const tag of seq){
    stacks=stacks.map(({s,t})=>{
      const hit=s.includes(tag)
      return {s:[tag,...s.filter(x=>x!==tag)].slice(0,c),hit,t:t+(hit?294:434)}
    })
    record(tag)
  }
  return trace
}
