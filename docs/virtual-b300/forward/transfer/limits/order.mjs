/* Diagnostic for a closed set of timing rules. Histograms and comparisons
   enter only after compilation. No result here updates the baseline. */
export const baseline=Object.freeze([38,42,40])
export const example=Object.freeze([33,30,29])
const yes=(ok,label)=>{if(!ok)throw Error(label)}
const count=(n,a,b)=>Number.isSafeInteger(n)&&n>=a&&n<=b
export function triple(d){
  yes(Array.isArray(d)&&d.length===3&&d.every(t=>count(t,0,1000000)),'Three delays from 0 to 1,000,000 ticks required')
  return d
}
export function price(curve,d){
  const [e,r,s]=triple(d)
  let v=0
  for(const [a,x,y,z] of curve.terms)v=Math.max(v,a+e*x+r*y+s*z)
  return v
}
export function grid(profile,n){
  yes(count(profile,0,3)&&count(n,1,148),'Grid must have 1 to 148 blocks')
  const t=[4,12,8,8][profile],w=[12,20,20,16][profile]
  const left=3*n+Math.max(0,n-4*t)
  return Math.max(w+4+Math.floor((n-1)/4),t+Math.ceil((48719232+146050000*left)/1077046875))
}
export function ticks(curves,id,n,d){
  const f=curves[id]
  yes(f,'This path is outside the one-wave set')
  return price(f,d)+grid(f.pattern,n)
}
export function edges(rows){
  const E=[]
  for(const a of rows)for(const b of rows)
    if(a.board===b.board&&a.blocks===b.blocks&&a.med>=b.med+2)E.push([a,b])
  return E
}
export function lowerS(sheet,e,r){
  if(!count(e,0,39)||!count(r,0,30))return 30
  const bands=sheet.find(([h])=>e<=h)[1]
  return bands.find(([k])=>r<=k)[1]
}
export function permits(sheet,d){
  const [e,r,s]=triple(d)
  return s<=29&&lowerS(sheet,e,r)<=s
}
export function constraints(rows,order,curves){
  const table=new Map(rows.map(a=>[a.address,a]))
  const E=edges(rows)
  yes(rows.length===280&&table.size===280&&E.length===3191,'Sample set changed')
  const tests=order.chosen.map(([a,b],idx)=>{
    const x=table.get(a),y=table.get(b),[i,j,g,w]=order.tests[idx]
    yes(x.program===i&&y.program===j&&x.grid+g===y.grid+1&&
      x.board===y.board&&x.blocks===y.blocks&&x.med>=y.med+2,'Invalid test')
    return {x,y,w}
  })
  function evaluate(d){
    const values=new Map(rows.map(a=>[a.address,ticks(curves,a.program,a.blocks,d)]))
    const gap=(a,b)=>values.get(a.address)-values.get(b.address)
    const fail=E.filter(([a,b])=>gap(a,b)<=0)
    const gaps=tests.map(({x,y})=>gap(x,y))
    yes(gaps.every(g=>g>0)===(fail.length===0)&&permits(order.sheet,d)===(fail.length===0),'Diagnostic disagrees with proof table')
    return {values,gap,fail,gaps}
  }
  return {E,table,tests,evaluate}
}
export function commonCode(curves,id,n,offset=0){
  yes(count(offset,0,1e9),'Invalid common offset')
  const x=500*ticks(curves,id,n,baseline)+offset
  const y=500*(ticks(curves,id,n,example)+58)+offset
  const k=Math.floor(Math.max(x,y)/32512)
  yes([x,y].every(t=>Math.abs(k*32512-t)<32512),'No common code')
  const phase=v=>Math.max(0,k*32512-v)
  return {x,y,k,px:phase(x),py:phase(y)}
}
export function errorsAt(curves,id,n){
  const x=4*ticks(curves,id,n,baseline)
  const y=4*ticks(curves,id,n,example)+230
  const v=Math.min(x,y)+115
  yes(Math.abs(x-v)<=115&&Math.abs(y-v)<=115,'Error budget exceeded')
  return {x,y,v}
}
