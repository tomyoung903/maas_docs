export const fields='ticks ns issues barriers bytes tail calls miss ready pending writes evictions invalidated entry remaining sectors lanes floors peak used serviceFloor hitFloor missFloor extra cap span merged crossWarp late equal wrongWarp'.split(' ')
export const policies={R:'Separate',P:'Waiting',W:'Same warp'}
export const panelDigest='76e61319ccb4a888cc11c0ab994602b6bb717c1dadcdd3e5b8d47faa03f23a80'
export const cap=1036288
const check=x=>{if(!x)throw Error('Inconsistent comparison data')}
const q=x=>Math.min(cap,2*x.union)
export const name=s=>s.prior?(s.current+' + '+s.current+' MiB · '+(s.prior<0?'disjoint':s.prior>500?'half overlap':'same range')):s.current>1000?'Idle '+(s.current-1000):s.current?s.current+' MiB':'No sweep'
function get(row,p){
 const d=row.arms[p]
 return typeof d==='string'?row.arms[d]:d
}
export function receipt(row,m,tags){
 const data=get(row,m),span=data.p[25],fits=tags+span<=cap
 const vector=data[fits?0:tags]
 check(vector?.length===31&&Number.isInteger(tags)&&tags>=0&&tags<=cap)
 const v=Object.fromEntries(fields.map((x,j)=>[x,vector[j]]))
 if(fits)v.entry=v.remaining=tags+span
 check(v.ns===Math.ceil(v.ticks*125/254)&&v.sectors===v.writes+v.miss-v.merged&&v.writes===row.writes)
 check(v.merged>=v.crossWarp&&v.writes>=v.merged+row.distinct&&v.equal<=v.late)
 check(v.entry===Math.min(cap,tags+span)&&v.entry===v.remaining)
 return v
}
export function compare(row,m,tags,result){
 const ref=receipt(row,m,tags),data=get(row,m)
 for(const f of fields)if(result.target[f]!==ref[f])throw Error('Replay disagrees with the record for '+f)
 check(result.first===data.p[1]&&result.second===data.q[1])
}
export function group(row){
 return row.op==='v_rms8'?'Discovery':row.op==='at_layernorm'?'Control':'Comparison'
}
export function compute(d){
 const rows=Object.entries(d.index).map(([key,v])=>{
  check(v.targets.length===13&&v.targets.every(t=>t.length===23))
  const arr=d.scenarios.map((s,j)=>{
    const samples=v.targets.map(t=>t[j]).sort((a,b)=>a-b)
    const obj={name:name(s),tags:q(s),lo:samples[0],hi:samples[12],actual:samples[6]}
    for(const p of 'RPW')obj[p]=receipt(v,p,obj.tags)
    return obj
  })
  return {...v,group:group(v),key,arr}
 })
 check(rows.length===408)
 return rows
}
export function summary(rows,m){
 let n=0,ape=0,a=0,d=0,improved=0,worse=0,merged=0,cross=0
 for(const row of rows){
   const warm=row.arr[0]
   for(const s of row.arr){
     const e=s[m].ns-s.actual,r=s.R.ns-s.actual
     n++;ape+=Math.abs(e)/s.actual;a+=Math.abs(e)
     merged+=s[m].merged;cross+=s[m].crossWarp
     improved+=Math.abs(e)<Math.abs(r);worse+=Math.abs(e)>Math.abs(r)
     d+=Math.abs(e-(warm[m].ns-warm.actual))
   }
 }
 const k=n-rows.length
 check(k>0&&k===rows.length*22)
 return {n,ape:100*ape/n,mae:a/n,delta:d/k,k,d,a,merged,cross,improved,worse}
}
