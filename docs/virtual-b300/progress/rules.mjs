import {answer,laws} from '../capacity/law.mjs'
const eq=(u,v)=>JSON.stringify(u)===JSON.stringify(v)
function check(b,k){if(!b)throw Error('Invalid dispatch evidence · '+k)}
const int=x=>Number.isSafeInteger(x)&&x>=0
const controls=[[16,32],[32,48,64],[1,2,4],[1,4,8],[0,1024],[1,128,256],[32,64,1024]]
const variants=laws(controls)
export const active=variants.flatMap((v,i)=>answer(v,[2,22,6272,2])>=32?[i]:[])
export function responses(i,shape){return answer(variants[i],shape)}
export function price(i,row){
  const slots=148*responses(i,row.x)
  check(slots>=row.m,'lower evidence')
  return slots>row.m?Math.max(row.pre,row.gap):row.pre
}
export function evaluate(rows){
  const models=active.map(i=>{
    let delay=-1,index
    for(const [j,r]of rows.entries()){
      const c=price(i,r)
      if(c>delay){delay=c;index=j}
    }
    return {i,delay,index,config:variants[i]}
  })
  const ordered=models.slice().sort((a,b)=>a.delay-b.delay||a.i-b.i)
  const first=models.find(x=>x.i===967),other=ordered.find(x=>x.i!==967)
  const thresholds=[...new Set(ordered.map(x=>x.delay))]
    .map(delay=>({delay,ids:ordered.filter(x=>x.delay===delay).map(x=>x.i),total:ordered.filter(x=>x.delay<=delay).length}))
  return {rows,ordered,models,first,other,thresholds}
}
export function admitted(info,d){
  check(int(d),'timer limit')
  return info.ordered.filter(x=>x.delay<=d)
}
function confirm(info,meta){
  check(eq(info.models.map(x=>[x.i,x.delay]),meta.limits),'90 thresholds')
  check(eq([info.first.delay,info.other.delay,info.other.i],meta.first),'identification')
  check(meta.triple.length===3,'three queries')
  const triple=meta.triple.map(([v,x,k,i,n])=>{
    const j=info.rows.findIndex(r=>r.plan===k&&r.case===i&&r.run===n&&eq(r.x,x)&&r.gap===v)
    check(j>=0,'query evidence')
    return j
  })
  const keep=active.filter(i=>triple.every(j=>{
    const row=info.rows[j]
    return 148*responses(i,row.x)===row.m
  }))
  check(eq(keep,[967]),'alternative upper bounds')
  return {...info,triple}
}
export function audit(d,p){
  check(['A','B'].includes(p.boards)&&active.length===90&&eq(d.controls,controls),'design')
  check(p.profiles.length===442&&p.starts.length===442,'launch count')
  let blocks=0
  const rows=p.profiles.map((rec,j)=>{
    const [board,plan,i,run,x,m,t,e,y,gap,pre]=rec
    const [grid,bins,low,high,seen]=p.starts[j]
    check([i,run,...x,m,t,e,y,gap,pre,grid,low,high,seen].every(int),'numeric')
    check(board===p.boards&&plan===(j<106?'confirm':'allocation')&&run===(j<106?j:j-106),'identity')
    const spec=d.inputs[j<106?'second':'fixed'][i]
    check(spec&&eq(spec.slice(1,5),x)&&spec[5]*148===m&&responses(967,x)*148===m,'descriptor')
    check(grid>m&&m>1&&t<e&&e<=y&&gap===e-t,'boundary')
    check(grid===148*(1+Math.max(...variants.map(v=>answer(v,x)))),'grid')
    check(low>0&&seen>0&&seen<=148&&low<=high&&low*seen<=m&&m<=high*seen,'SM counts')
    check(bins.length>0&&bins[0][0]===0&&bins.at(-1)[0]===t,'time origins')
    let total=0,max=0,prev=0,at=0
    for(const [b,num]of bins){
      check(int(b)&&int(num)&&num>0&&(total===0||b>prev),'ordered starts')
      if(b-prev>max){max=b-prev;at=prev}
      prev=b;total+=num
    }
    check(total===m&&max===pre,'prefix maximum')
    blocks+=grid
    return {board,plan,case:i,run,x,m,t,e,y,gap,pre,grid,bins,low,high,seen,at}
  })
  check(blocks===1332148,'blocks')
  return confirm(evaluate(rows),p)
}
export function combined(boards,meta){
  const rows=boards.flatMap(r=>r.rows)
  check(rows.length===884&&meta.boards==='AB','paired')
  check(eq(rows.map(r=>[r.board,r.plan,r.case,r.run,r.x,r.m,r.t,r.e,r.y,r.gap,r.pre]),meta.profiles),'paired rows')
  return confirm(evaluate(rows),meta)
}
export function band(info,q){
  check(int(q)&&q<=1e9,'timestamp allowance')
  const a=info.first.delay,b=info.other.delay
  const low=a+2*q,high=b-2*q-1,limit=Math.floor((b-a-1)/4)
  return {low,high,limit,width:Math.max(0,high+1-low)}
}
