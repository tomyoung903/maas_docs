// Pure arithmetic for the display. The simulation worker never imports these records.
export const files={
  contrasts:'6ebd35da6034ccf1986243aeed411ef6b0994e2781bc8e6ab6c684d692d8f0f2',
  minimum:'2c4f4d12f2c2b9b8a14ebb4ab72dd5ff1dee8bf9adc38635b334101a6132b444',
  support:'ed890fe7e24b922b1fbc3bd9b420c60677cc792c8f662161d65e28c953a359af',
  coding:'a714c50344be8f4b0751d2f96a464fb714717bc13092287cccad907e4dd70339',
  rounds:'ff06b58931b196de4ba9204e19c4bebab5033b253e8f9ca934d553d69599053c'
}
export const history=[0,1,2,3,4,8,15,31],batches=[6,30,54,70],lengths=[192,640,1536,3072,4096]
export const names=['None','Query','KV','Query + KV','Metadata','Output','All buffers','Same graph']
export const name=x=>names[history.indexOf(x)]??['Query','KV','Metadata','Output'].filter((t,j)=>(x>>j)&1).join(' + ')
export const key=(b,t)=>b+'-'+Math.ceil(t/128)
export const median=s=>{
  const a=[...s].sort((x,y)=>x-y),m=a.length>>1
  if(!m)throw Error('Missing measurements')
  return (a.length%2?a[m]:(a[m-1]+a[m])/2)
}
export const saved=(a,b)=>100*(a-b)/a
export const fields=['Query','KV','Metadata','Output','Graph']
export const bits=x=>fields.filter((t,j)=>(x>>j)&1).join(' + ')||'None'
export const ticksToNs=t=>Math.ceil(t*125/254)
export const check=(ok,reason)=>{if(!ok)throw Error(reason)}
export const okAt=(x,bp)=>10000*x.num<=bp*x.den
export function bounds(r,m){
  if(m==='Median')return [r.target,r.target]
  if(m==='Blocks')return [Math.min(...r.blocks),Math.max(...r.blocks)]
  if(m==='Extrema')return [r.small,r.large]
  throw Error('Unknown measurement convention')
}
export function readGroups(d,variant,board){
  const s=d.contrasts.measured
  return d.coding.profiles[variant+board].order.map(label=>{
    const [k,gpu]=label.split('_')
    return (gpu?[gpu]:['A','B']).flatMap(device=>history.map((mask,i)=>{
      const [lo,hi]=bounds(s[k][device][mask],variant)
      return {i,mask,lo,hi,device,key:k}
    }))
  })
}
// Two records share a label. The tight interval error is the ratio
// (higher lower bound - lower upper bound) / (their sum) when positive.
export function obstruction(groups,assignments){
  let num=0,den=1,worst=null
  for(let i=0;i<groups.length;i++){
    const a=assignments.length===1?assignments[0]:assignments[i],g=groups[i]
    check(a&&a.length===8,'Invalid partition')
    for(const x of g)for(const y of g){
      if(a[x.i]!==a[y.i])continue
      const n=x.lo-y.hi,q=x.lo+y.hi
      if(n*den>num*q){num=n;den=q;worst={x,y,i}}
    }
  }
  return {num,den,pct:100*num/den,worst}
}
export function minimal(d,variant,board,strategy,bp){
  const profile=d.coding.profiles[variant+board][strategy]
  return profile.entries.find(e=>okAt(e,bp))?.n??null
}
export function bestBits(d,variant,board,bp){
  const a=d.minimum.scans[variant+board].cuts.filter(c=>okAt(c,bp)).map(c=>c.retain)
  return a.filter(k=>a.every(x=>x===k||(x&k)!==x))
}
export function confirm(d){
  const {contrasts:x,support:u,minimum:m,coding:y,rounds:r}=d
  check(x.source===r.source&&x.plan===r.test&&r.unit==='ns','Measurement data')
  check(x.controls.join()===history.join()&&x.rules.length===30&&x.rules.join()===u.rules.join(),'Experiment scope')
  check(m.source===files.contrasts&&m.support===files.support&&y.metrics===files.minimum,'Proof inputs')
  let pairs=0,cases=0,slots=0
  for(const b of batches)for(const t of lengths){
    const k=key(b,t)
    check(x.keys[k].join()===[b,t].join(),'Program key')
    for(const device of ['A','B']){
      for(const mask of history){
        const {before,target,place}=r.points[k][device][mask],v=x.measured[k][device][mask]
        check(before.length===24&&target.length===24&&place.length===24&&target.every(j=>j>0&&Number.isSafeInteger(j)),'Round count')
        check(v.target===2*median(target)&&v.before===2*median(before)&&v.small===2*Math.min(...target)&&v.large===2*Math.max(...target),'Target summary')
        check(v.blocks.every((z,i)=>z===2*median(target.slice(i*8,8*i+8))),'Block medians')
        pairs+=24
      }
      for(let i=0;i<24;i++)check(history.map(q=>r.points[k][device][q].place[i]).sort().join()==='0,1,2,3,4,5,6,7','Trial order')
    }
    for(const rule of x.rules){
      const p=u.parts[k][rule]
      check(p.finish.length===16&&p.miss.length===16&&[0,4].includes(p.required[0]),'Virtual row')
      let influence=0
      for(const v of [1,2,4,8])if(p.finish.some((a,j)=>a!==p.finish[j^v]))influence+=v
      check(influence===p.required[0],'Address sensitivity')
      for(const h of history)check(x.models[k][rule].tick[h]===p.finish[h&15]&&x.models[k][rule].ns[h]===ticksToNs(p.finish[h&15]),'Forecast')
      cases+=16
    }
  }
  for(const variant of ['Median','Blocks','Extrema'])for(const board of ['Separate','Common']){
    const g=readGroups(d,variant,board),profile=y.profiles[variant+board]
    for(const mode of ['fixed','chosen']){
      const a=profile[mode]
      check(a.entries.length===8&&a.states===minimal(d,variant,board,mode,300),'Budget coverage')
      for(const [j,c] of a.entries.entries()){
        check(c.n===j+1&&c.partition.length===(mode==='fixed'?1:g.length)&&c.partition.every(s=>s.every(x=>x>=0&&x<c.n)),'Code sizes')
        const v=obstruction(g,c.partition)
        check(v.num*c.den===v.den*c.num,'Partition cost')
        for(const e of c.edges){
          const x=g[e.group][e.i],y=g[e.group][e.j]
          check(x.mask===e.a&&y.mask===e.b&&x.device===e.board1&&y.device===e.board2&&x.lo===e.x&&y.hi===e.y&&x.key===e.key&&y.key===e.key,'Counterexample')
          check((e.x-e.y)*c.den>=c.num*(e.x+e.y),'Separation')
        }
        check(mode==='fixed'||new Set(c.edges.map(e=>e.group)).size<=1,'Adaptive lower bound')
        if(c.num>0&&!c.edges.some(e=>e.a===e.b)){
          check(c.clique.length===c.n+1&&new Set(c.clique).size===c.n+1,'Incompatible pairs')
          for(const a of c.clique)for(const b of c.clique)if(a<b)
            check(c.edges.some(e=>e.a===a&&e.b===b||e.a===b&&e.b===a),'Missing comparison')
        }
        slots++
      }
    }
    for(const c of m.scans[variant+board].cuts){
      const v=obstruction(g,[history.map(h=>h&c.retain)])
      check(v.num*c.den===v.den*c.num,'Bit threshold')
    }
  }
  check(pairs===7680&&cases===9600&&slots===96,'Totals')
  return {pairs,cases,slots}
}
export function compare(d,rule,mask){
  const rows=[]
  for(const b of batches)for(const device of ['A','B'])for(const t of lengths){
    const k=key(b,t),a=d.contrasts.measured[k][device],y=d.support.parts[k][rule].finish
    rows.push({k,b,t,device,measured:saved(a[0].target,a[mask].target),model:saved(y[0],y[mask&15]),
      separate:a[0].small>a[mask].large,blocks:a[0].blocks.every((v,i)=>v>a[mask].blocks[i])})
  }
  return rows
}
export const policy=r=>[
  ['Service only','294 / 434 tick read floors','294 ticks for both','434 ticks for both','Queue delay plus 434 ticks on a miss'][+r[0]],
  ['shared stack traffic','stack reads use the same 294 / 434 floors','private stack with 47 tick reads'][+r[1]],
  +r[2]?'29 tick shared-load floor':'no shared-load floor',
  +r[3]?'merged output stores':'separate output stores'].join(' · ')
