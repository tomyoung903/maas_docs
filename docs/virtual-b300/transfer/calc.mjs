// All durations are in ns. No timing enters a simulated clock.
const require = (p, name) => { if (!p) throw Error(name) }
const delay = (p, y) => Math.abs(p / y - 1)
const mean = a => a.reduce((s,x) => s+x,0)/a.length
export function validate(d) {
  require(d.rules.length === new Set(d.rules).size && d.rules.length === 20 && d.rules.includes(d.primary) && d.rules.includes(d.reference), 'rules')
  require(d.sampleCount === 21 && d.plans.length === 6 && d.rows.length === 90 && new Set(d.rows.map(r=>r.id)).size===90, 'counts')
  for (const r of d.rows) {
    require(r.id === r.b+'-'+r.t && r.tile === Math.ceil(r.t/128) && Math.abs(r.t-r.boundary)<=1, 'input shape')
    require(r.times.length===20 && r.times.every(t=>Number.isSafeInteger(t)&&t>0), 'forecasts')
    for (const b of 'AB') {
      require(r[b].length===2,'conditions')
      for (const v of r[b]) require(v.length===3 && v.every(Number.isSafeInteger) && v[0]>0 && v[0]<=v[1] && v[1]<=v[2], 'windows')
    }
  }
  for (const p of d.plans) require(p.ns.length===2 && p.ns[1]>p.ns[0] && /^[a-f0-9]{64}$/.test(p.digest),'plan')
}
export function report(d, rule, boards='AB', arms=[0,1], batch=0) {
  const col=d.rules.indexOf(rule)
  require(col>=0 && ['A','B','AB'].includes(boards) && arms.length>0 && arms.every(i=>i===0||i===1),'scope')
  const a=[], tile=[]
  for (const r of d.rows) {
    if (batch && r.b!==batch) continue
    for (const b of boards) for (const i of arms) {
      const p=r.times[col], [lo,y,hi]=r[b][i]
      a.push({p,lo,y,hi,err:delay(p,y),row:r,board:b,arm:i})
      if (r.boundary===r.t) {
        const right=d.rows.find(t=>t.b===r.b&&t.t===r.t+1)
        const v=right[b][i][1], q=right.times[col]
        tile.push({error:delay(q/p,v/y),correct:Math.sign(q-p)===Math.sign(v-y)})
      }
    }
  }
  require(a.length===tile.length*3 && a.length>0,'triples')
  return {n:a.length,early:a.filter(x=>x.p<x.lo).length, within20:a.filter(x=>5*x.err<=1).length,
    mape:100*mean(a.map(x=>x.err)),worst:100*Math.max(...a.map(x=>x.err)),
    ratio:100*mean(tile.map(x=>x.error)),cross:tile.length,right:tile.filter(x=>x.correct).length,rows:a}
}
export function groups(d, board, features, measure) {
  require(['A','B'].includes(board)&&['clocks','batch','history','both','shape'].includes(features)&&['median','range'].includes(measure),'information')
  const map=new Map()
  for(const r of d.rows) for(const i of [0,1]) {
    const k=[r.times.join(','),...(['batch','both','shape'].includes(features)?[r.b]:[]),
      ...(['history','both'].includes(features)?[i]:[]),...(features==='shape'?[r.t]:[])].join('/')
    if(!map.has(k))map.set(k,[])
    const [l,m,h]=r[board][i]
    map.get(k).push({id:r.id,b:r.b,t:r.t,i,lo:measure==='median'?m:l,hi:measure==='median'?m:h})
  }
  const cases=[...map.values()].map(z=>{
    const high=z.reduce((v,w)=>w.lo>v.lo?w:v)
    const low=z.reduce((v,w)=>w.hi<v.hi?w:v)
    const num=Math.max(0,high.lo-low.hi),den=high.lo+low.hi
    return {high,low,num,den,value:100*num/den,size:z.length}
  })
  cases.sort((a,b)=>b.num*a.den-a.num*b.den)
  return {...cases[0],cases,count:cases.length,fail5:cases.filter(c=>c.num*20>c.den).length}
}
export function comparison(d) {
  const base=report(d,d.reference),main=report(d,d.primary)
  return {base,main,gain:base.mape-main.mape,
    strict:main.rows.filter((x,i)=>base.rows[i].p<x.p && x.p<x.lo).length,
    repeat:d.rows.reduce((s,r)=>s+['A','B'].filter(b=>r[b][1][2]<r[b][0][0]).length,0)}
}
