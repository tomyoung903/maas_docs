import {ok} from './decode.mjs'
export function interval(v,kind){
  if(kind==='median')return [v[1],v[1]]
  const pad=kind==='pad32'?32:0
  return [v[0]-pad,v[2]+pad]
}
export function capacity(r,history){
  return 128*r.t+128+2*Math.ceil(r.t/32)+2*history.union
}
export function inspect(rows,conditions,kind,tags){
  return rows.map(r=>{
    const included=conditions.flatMap((z,j)=>{
      if(capacity(r,z)>tags)return []
      const [a,b]=interval(r.actual[j],kind)
      return [{a,b,j}]
    })
    const slow=included.reduce((a,b)=>a.a>=b.a?a:b,{a:0})
    const fast=included.reduce((a,b)=>a.b<=b.b?a:b,{b:Infinity})
    const gap=Math.max(0,slow.a-fast.b),total=slow.a+fast.b
    return {t:r.t,n:included.length,slow,fast,gap,total,error:gap/total}
  })
}
export function verifyFrontier(d,f){
  const {rows,conditions}=d
  const cuts=[...new Set([0,...rows.flatMap(r=>conditions.map(z=>capacity(r,z)))])].sort((a,b)=>a-b)
  let total=0
  for(const kind of ['median','range','pad32']){
    const regions=f[kind]
    let last=-1
    for(const u of regions){
      ok(u.minTags===last+1&&u.q>0&&u.p>=0&&u.p<u.q)
      const best=inspect(rows,conditions,kind,u.minTags)
      if(u.p){
        const r=rows.find(x=>x.t===u.rows)
        ok(capacity(r,conditions[u.slow])<=u.minTags&&capacity(r,conditions[u.fast])<=u.minTags)
        const a=interval(r.actual[u.slow],kind)[0],b=interval(r.actual[u.fast],kind)[1]
        ok((a-b)*u.q===(a+b)*u.p)
      }
      ok(best.every(a=>!a.gap||a.gap*u.q<=a.total*u.p))
      last=u.lastTags??Infinity
      for(const [i,r] of rows.entries()){
        const x=u.values[i]
        for(const [j,h]of conditions.entries()){
          if(capacity(r,h)>last)continue
          const [lo,hi]=interval(r.actual[j],kind)
          const y=Math.min(x,hi),v=(u.q-u.p)*x
          ok(lo<=y&&y<=hi&&(u.q-u.p)*y<=v&&v<=(u.q+u.p)*y)
        }
      }
    }
    ok(!Number.isFinite(last))
    for(const c of cuts){
      const best=inspect(rows,conditions,kind,c)
      const u=regions.find(e=>e.minTags<=c&&(e.lastTags==null||c<=e.lastTags))
      ok(Math.abs(Math.max(...best.map(e=>e.error))-u.p/u.q)<1e-12)
      total++
    }
  }
  return total
}
