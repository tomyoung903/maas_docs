export const files={
  analysis:'09fa12d426ff8dae64d5111b60f9a348d89715d5f5a2a27954bcc2544b8a2364',
  metrics:'828c0ec33c725fba5c90ebd6bac822029c1d943ffad7834b30d39afe2cf81801',
  predictions:'ac9e057363f141bfe3e9883edbe77ae1f531f047f6b33fff3ce343a921085ef4',
  cuts:'a6982557cc16216ea1b822acabf471b4535fabe09bf5fd9c624e8f650095a557',
  '32-64':'7795c10920a03391bd815ecb080b2a766f206ccdb0e84300c6189b2039e3129c',
  '56-64':'fe05439a17b365bddf57df1b786c75fcebc73050a1d53495b47f30d0b6bed3ef'
}
const ok=(x,t)=>{if(!x)throw Error(t)}
export const kind={prior:['#627589','Earlier booking'],copy:['#45d0bf','Copy'],tensor:['#ac89fc','Tensor read'],other:['#43526a','Other work'],later:['#ffb556','Affected instruction']}
export function calendar(x,p){
  const lines=[[],[]],v=x.views[p]
  const add=(sm,a,b,key,what)=>{
    ok(0<=sm&&sm<=1&&a>=x.origin&&b>a,'Invalid port booking')
    lines[sm].push({a,b,key,what})
  }
  x.initial.forEach((mask,i)=>{
    for(let s=0;s<2;s++)if(mask&(1<<s))add(s,x.origin+i,x.origin+i+1,'prior','earlier booking')
  })
  for(const d of p?x.pieces:[x.whole])add(d[1],d[8],d[9],'copy',p?'piece '+(d[5]+1):'whole copy')
  for(const [s,a,b,pc,c,w]of v.before){
    for(let i=0;i<2;i++)if(s===2||i===s)add(i,a,b,c===4?'tensor':'other',(c===4?'tensor read':'instruction')+' · PC '+pc+' · warp '+w)
  }
  const [s,a,b,pc,c,w]=v.slot
  add(s,a,b,'later',(c===1?'load':'store')+' · PC '+pc+' · warp '+w)
  for(const lane of lines){
    lane.sort((u,v)=>u.a-v.a)
    ok(lane.every((r,i)=>!i||r.a>=lane[i-1].b),'Overlapping bookings')
  }
  return lines
}
export function steps(x,y){
  let a=0,b=x.n
  const chosen=y.trace.map(([lo,m,hi,l,c,r,take])=>{
    const sign=y.sign,left=sign*(c-l)/(m-lo),right=sign*(r-c)/(hi-m)
    ok(lo===a&&hi===b&&m===Math.floor((a+b)/2),'Subinterval')
    ok(y.times[lo].ticks===l&&y.times[m].ticks===c&&y.times[hi].ticks===r,'Midpoint')
    ok(take===Number(left>=right)&&Math.max(left,right)>0,'Signed slope')
    if(take)b=m
    else a=m
    return {lo,m,hi,l,c,r,take,left,right,a,b}
  })
  ok(a===x.changed-1&&b===x.changed&&b===y.hi&&y.second-y.first===x.costDiff,'Endpoint')
  return chosen
}
export function span(x,mode){
  const lo=Math.min(...x.arrivals),hi=x.finishes[0],probe=x.probe[0]
  const end=Math.max(...x.views.flatMap(v=>[v.slot,...v.before.filter(d=>d[4]===4)].map(s=>s[2])))
  const box=(a,b,t)=>[a,a+4*Math.ceil((b-a)/4),t]
  if(mode==='atCopy')return box(lo-2,hi+3,hi-2)
  if(mode==='both')return box(x.origin,end+3,probe)
  return box(probe-(x.views[0].tensors.length?10:9),end+5,probe)
}
export function sweep(p,rule,phase){
  return Object.entries(p.clocks).map(([key,c])=>{
    const [b,q]=key.split('-').map(Number),a=c[rule+'3'][phase],d=c[rule+'4'][phase]
    return {key,b,q,a,d,delta:d-a}
  }).sort((a,b)=>a.delta-b.delta||a.b-b.b||a.q-b.q)
}
export function floors(cuts){
  return Object.entries(cuts.cases).map(([k,v])=>{
    const [a,b]=v.extreme,[lo,hi]=v.observed,[n,d]=v.minimum
    const u=b*lo,vv=a*hi
    ok(BigInt(n)*BigInt(u+vv)===BigInt(d)*BigInt(Math.max(0,u-vv)),'Ratio certificate')
    return {k,n,d,value:100*n/d}
  }).sort((a,b)=>a.value-b.value)
}
export const exceeds=(rec,t)=>10000*rec.n>t*rec.d
export function check(d){
  ok(d.metrics.predictions===files.predictions&&d.cuts.predictions===files.predictions,'Forecast table')
  ok(d.cuts.models.length===46&&d.metrics.rules.length===20,'Rules')
  for(const key of ['32-64','56-64']){
    const x=d.analysis.cases[key]
    steps(x,d[key])
    for(let p=0;p<2;p++)calendar(x,p)
  }
  for(const r of d.metrics.rules.filter(r=>r.endsWith('4'))){
    for(const p of [0,1]){
      const v=sweep(d.predictions,r.slice(0,4),p)
      const stats=d.metrics.score[r].placement[p?'repeatVs3':'coldVs3']
      ok(v.length===197&&v.filter(k=>k.delta<0).length===stats.faster&&v.filter(k=>k.delta>0).length===stats.slower,'Sweep')
    }
  }
  const rows=floors(d.cuts)
  ok(rows.length===180&&rows.at(-1).k===d.cuts.maximum,'Bound')
  for(const [t,n]of [[0,170],[100,149],[175,141],[300,112],[500,66],[668,0]])ok(rows.filter(r=>exceeds(r,t)).length===n,'Failure count')
  return d
}
