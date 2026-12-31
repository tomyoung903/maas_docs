// Compute the store grid from address arguments. No device timing enters this part.
export const hashes={
  'scatter-plan.json':'9c802e0ad76a002a7e143899b6bc15716853c7a5b28b6ade63ad42005b3e59dd',
  'forecast.json':'696a40a4ea02b5d2a9d80ec355e51ff67456986cf667ab1d35b57d8a352a8ee4',
  'groups.json':'9cafca21bf5e04c870a8e060c7d4c88298b96ff738a4b80833ed9f6662ee4712',
  'cuts.json':'d7cbaad6db294abb7cd757128333ebb60e05d48623ffc6463c5129d5a5384301',
  'counts.json':'034ce10e46c1b5e74e567d3d24f07192fef7ee0e278fed59a7b88d659e1f7103'
}
export function ok(v,what){if(!v)throw new Error(what)}
export async function load(name) {
  const r=await fetch(new URL(name,import.meta.url))
  ok(r.ok,'Missing '+name)
  const b=await r.arrayBuffer()
  const h=new Uint8Array(await crypto.subtle.digest('SHA-256',b))
  ok(Array.from(h,x=>x.toString(16).padStart(2,'0')).join('')===hashes[name],'Changed '+name)
  return JSON.parse(new TextDecoder().decode(b))
}
const int=x=>{ok(Number.isSafeInteger(x),'Expected a safe integer');return x}
export function transpose(n){return n%8*8+Math.floor(n/8)}
export function warp(arm) {
  const cells=Array.from({length:256},()=>Array(8).fill(null))
  const stores=[]
  const stride=arm.stride
  ok([1,2,4,8].includes(stride),'Bad stride')
  for(let q=0;q<64;q++){
    const touch=new Set()
    for(let lane=0;lane<32;lane++){
      const x=arm.major[q>>3]+arm.minor[q%8]+stride*lane
      const k=x>>3
      ok(x>=0&&x<2048&&cells[k][x%8]===null,'Repeated or out-of-bounds write')
      cells[k][x%8]={q,lane}
      touch.add(k)
    }
    ok(touch.size===4*stride,'Sector count')
    stores.push([...touch].sort((a,b)=>a-b))
  }
  for(const c of cells) {
    ok(c.every(Boolean),'Missing word')
    const qs=[...new Set(c.map(v=>v.q))].sort((a,b)=>a-b)
    ok(qs.length===stride&&qs.every((v,i)=>v-qs[0]===i*arm.gap),'Incorrect revisit gap')
    for(const q of qs)ok(c.filter(v=>v.q===q).length===8/stride,'Word count')
  }
  return {stride,stores,cells}
}
export function picture(model,q) {
  const active=model.stores[q]
  const focus=active[0]
  const values=model.cells.map(c=>c.reduce((bits,v,i)=>bits+(v.q<=q?1<<i:0),0))
  const filled=values.filter(m=>m===255).length
  const partial=values.filter(m=>m!==0&&m!==255).length
  const words=model.cells[focus]
  const moves=[...new Set(words.map(v=>v.q))].sort((a,b)=>a-b)
  const k=moves.indexOf(q)
  return {active,focus,filled,partial,values,words,moves,k}
}
export function limit(mib,stride,rate,slack,pair=false) {
  const bytes=int(mib*1048576)
  const multiplier=pair?2:1
  const estimates=[bytes*stride,bytes*stride*(stride>1?2:1),bytes*stride,stride===1?0:bytes]
  return estimates.map((n,i)=>{
    const required=int(n*multiplier),r=i===2?23000:rate
    const floor=Math.max(0,Math.ceil(required/r)-slack)
    ok((floor+slack)*r>=required&&(!floor||(floor-1+slack)*r<required),'Rounding')
    return {floor,required,rate:r}
  })
}
export function deficit(test,t,slack) {
  const missing=Math.max(0,test.required-int((t+slack)*test.rate))
  ok((t<test.floor)===(missing>0),'Clock conflict')
  return missing
}
export function validate(plan,forecasts) {
  ok(plan.arms.length===8&&plan.sizes.length===6,'Protocol')
  const models=plan.arms.map(warp)
  for(const [i,m] of models.entries()){
    const other=models[i^1]
    m.cells.forEach((c,k)=>c.forEach(({q,lane},w)=>{
      const v=other.cells[k][w]
      ok(transpose(q)===v.q&&lane===v.lane,'The paired arm changed a word')
    }))
  }
  let checked=0
  forecasts.scenarios.forEach(({mib,arms})=>arms.forEach((a,i)=>{
    for(const [j,z] of plan.slack.entries()){
      for(const r of [8000,10000]){
        const live=limit(mib,models[i].stride,r,z)
        for(const [k,v] of live.entries()){
          if(k===2&&r===10000)continue
          ok(v.required===a.traffic[k]&&v.floor===a.floors[k][v.rate][j],'Sealed forecast differs')
          checked++
        }
      }
    }
  }))
  ok(checked===1344,'Scenario count')
  return models
}

// The following functions are used only for the historical MLA comparison.
export const categories={archive:'Archive',first:'First',repeat:'Repeat',crossover:'History'}
export function rows(groups,curves) {
  const table=[]
  for(const part of Object.keys(categories)) {
    for(const rec of groups[part]){
      const q=Math.ceil(rec.t/128)
      const values=[...rec.values].sort((x,y)=>x-y)
      ok(rec.low===values[0]&&rec.high===values.at(-1)&&rec.count===values.length,'Damaged group')
      ok(rec.key===rec.b+'-'+q&&curves[q].none[0][1]===32768,'Missing trace')
      table.push({...rec,values,part,q,i:table.length})
    }
  }
  ok(table.length===882&&table.reduce((n,r)=>n+r.count,0)===20102,'Missing trials')
  return table
}
export function bound(curve,b,rate,cost){
  // Rate here is bytes per microsecond. 1000 / 2032 reduces to 125 / 254.
  let top=-1,start=-1,units=0
  for(const [tick,updates] of curve) {
    const n=int((tick*rate+updates*b*32*cost*2032)*125)
    if(n>=top){top=n;start=tick;units=updates*b}
  }
  const den=int(rate*254)
  const floor=Math.ceil(top/den)
  ok(int(floor*den)>=top&&int((floor-1)*den)<top,'Historical rounding')
  return {floor,start,units}
}
export function historical(table,curves,{cost,rate,gap,slack}){
  const cache=new Map()
  const result=table.map(r=>{
    if(!cache.has(r.key))cache.set(r.key,bound(curves[r.q][gap],r.b,rate,cost))
    const v=cache.get(r.key)
    const threshold=Math.max(0,v.floor-slack)
    const n=r.values.reduce((k,t)=>k+(t<threshold),0)
    return {...v,threshold,n,all:n===r.count,id:r.i,room:r.high-threshold}
  })
  let hits=0,groups=0
  const counts=Object.keys(categories).map(part=>{
    const chosen=result.filter(x=>table[x.id].part===part)
    const fail=chosen.filter(x=>x.all).length
    const individual=chosen.reduce((n,x)=>n+x.n,0)
    hits+=individual
    groups+=fail
    return {part,groups:chosen.length,fail,individual,total:chosen.reduce((n,x)=>n+table[x.id].count,0)}
  })
  const tight=result.reduce((a,b)=>a.room<b.room?a:b)
  return {counts,groups,hits,result,tight}
}
export function confirm(ref,test,opts) {
  const {cost,rate,gap,slack}=opts
  const found=ref[slack].find(t=>t[0]===rate&&t[1]===cost&&t[2]===gap)
  ok(found&&found[3]===test.groups&&found[4]===test.hits,'Browser and independent trial counts disagree')
}
