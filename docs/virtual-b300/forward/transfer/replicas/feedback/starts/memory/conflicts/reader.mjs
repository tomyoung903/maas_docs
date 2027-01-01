import {need,tri,pairs,panel,readings,estimate,verify,predictions,group} from './recompute.mjs'
const sum=x=>x.reduce((a,b)=>a+b,0)
const mean=x=>sum(x)/x.length
export const nseed=[0,1,2,3]
export const scale=1000/2032
const dist=(x,y)=>Math.abs(x-y)
export function selected(data,filter){
  return Object.keys(data.evidence).filter(k=>{
    const name=data.evidence[k].name
    const first=name.startsWith('at_')
    return filter==='all'||filter===name||filter===(first?'primary':'diagnostic')
  }).sort((a,b)=>data.evidence[a].rows-data.evidence[b].rows||a.localeCompare(b))
}
function exact(x){
  if(typeof x==='string')return BigInt(x)
  if(Array.isArray(x))return x.map(exact)
  return Object.fromEntries(Object.entries(x).map(([k,y])=>[k,exact(y)]))
}
export function checked(data){
  const keys=selected(data,'all')
  need(keys.length===126&&selected(data,'primary').length===90&&selected(data,'diagnostic').length===36)
  need(data.policies.length===8&&keys.reduce((s,k)=>s+data.evidence[k].trials.length,0)===1634)
  need(Object.keys(data.ops).length===7&&Object.keys(data.ops).every(q=>selected(data,q).length===18))
  const bounds={}
  for(const k of keys){
    const v=data.evidence[k],raw=data.cases[k],t=raw.ticks.flat()
    const model=data.sim.jobs[k]
    need(model&&model.count===3&&data.sim.programs[model.path])
    predictions(v,raw)
    bounds[k]={}
    for(const f of ['fixed','wide']){
      bounds[k][f]={}
      for(const m of ['full','center']){
        const proof=exact(data.proofs[k][f][m])
        const out=verify(t,f,panel(v,m),proof)
        const weights=proof.c.upper.slice(3)
        bounds[k][f][m]={...out,numerator:proof.e[0],denominator:proof.e[1],
          components:out.support.map(i=>[i>>2,i%4,Number(weights[i])/Number(proof.c.upper[0])])}
      }
    }
  }
  return bounds
}
export function series(data,keys,seed){
  need([-1,0,1,2,3].includes(seed))
  const samples=keys.map(k=>{
    const ref=data.evidence[k],raw=data.cases[k]
    const e=predictions(ref,raw,seed)
    if(seed!==-1)e.rules.unshift(estimate(e,ref.old))
    return {...e,k,ref,raw}
  })
  const table=['Earlier',...data.policies].map((title,j)=>{
    const results=group(samples,j)
    const pairs=tri.map(i=>{
      const diffs=samples.map(o=>dist(o.rules[0].drops[i],o.paired[i])-dist(o.rules[j].drops[i],o.paired[i]))
      const idx=samples.map(o=>dist(o.rules[j].drops[i],o.paired[i]))
      const top=idx.indexOf(Math.max(...idx))
      return {...results.pairs[i],better:diffs.filter(q=>q>0).length,worse:diffs.filter(q=>q<0).length,
        worst:idx[top],key:samples[top].k}
    })
    return {...results,title,pairs}
  })
  return {samples,table}
}
export function surface(raw,mode,seed){
  const v=raw.traffic[mode]
  const selected=seed===-1?nseed:[seed]
  return tri.map(i=>{
    const x=selected.map(s=>v[s][i])
    const sumAt=j=>mean(x.map(v=>v[j]))
    const hits=sumAt(0),partial=sumAt(1)+sumAt(2)+sumAt(3),misses=sumAt(4)
    need(hits+partial+misses===raw.reads)
    const charges=sumAt(5)
    return {hits,partial,misses,read:charges-raw.stores*4,all:charges,left:sumAt(6),right:sumAt(7)}
  })
}
export function record(data,k,mode,seed){
  const job=data.sim.jobs[k],input={...data.sim.programs[job.path],tiles:job.tiles}
  need(job.count===3&&data.policies[mode]&&[-1,0,1,2,3].includes(seed))
  return {input,mode,seeds:seed<0?nseed:[seed],name:data.name}
}
export function match(data,k,mode,records){
  const raw=data.cases[k]
  need(records.length>0)
  for(const entry of records){
    const {seed,result}=entry
    need(nseed.includes(seed)&&result.length===3)
    result.forEach((r,i)=>{
      need(r.ticks===raw.ticks[mode][seed][i],'cycle mismatch')
      const ref=raw.traffic[mode][seed][i]
      need(r.counts.length===ref.length&&ref.every((v,j)=>r.counts[j]===v),'traffic mismatch')
    })
  }
  return records.length*3
}
