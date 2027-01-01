// All times in nanoseconds unless annotated. Integers stay below 2^53.
export const ids=['69df9f834739c46b','5c15092cac1861a9']
export const ops=['BF16 fmax','FP16 addcmul']
export const kinds=['LRU','Tree PLRU','Static RRIP','Random']
export const rules=Array.from({length:8},(_,i)=>kinds[i>>1]+' · '+(i%2?'partial':'whole'))
export const ns=x=>x*125/1016
export const median=xs=>[...xs].sort((a,b)=>a-b)[xs.length>>1]
export function inspect(data,op,rule,seed){
 const file=ids[op]+'-'+seed+(rule>>1)+(rule%2)+'.json'
 const d=data.runs[file],graphs=d.indices.map(i=>d.series[i]),scored=graphs.slice(7)
 const diff=scored.map(row=>row.ticks.map((v,j)=>v-d.baseline[j]))
 const clean=d.baseline,center=d.central
 const minima=qs=>Math.min(...qs),maxima=qs=>Math.max(...qs)
 const span=a=>[minima(a),maxima(a)]
 const inputs=span(scored.map(g=>g.left[0])),hits=span(scored.map(g=>g.hits))
 const moved=center.map((v,i)=>v-clean[i])
 return {graphs,scored,diff,clean,center,inputs,hits,moved,cycle:d.cycle,executed:d.executed}
}
export function pairCost(v,low,high,epsilon){
 const a=250*low,b=250*high,e=2*epsilon*low*high
 const w=v.map(x=>v.map(y=>Math.max(...x.map((v,i)=>v*a-y[i]*b-e))))
 const pair=w.every((row,i)=>row.every((x,j)=>x+w[j][i]<=0))
 let shifts=Array(v.length).fill(0)
 for(let k=0;k<v.length;k++){
   const next=shifts.map((_,j)=>Math.max(0,...w.map((row,i)=>shifts[i]+row[j])))
   if(next.every((n,i)=>n===shifts[i])){
     const t=v[0].map((_,k)=>Math.max(...v.map((u,i)=>a*u[k]+shifts[i])))
     return {pair,common:true,shifts,t}
   }
   shifts=next
 }
 return {pair,common:false}
}
export function threshold(facets,low,error){
 const z=facets.map(([x,y,k])=>250*low*x/(250*y+2*k*error*low))
 return Math.max(low,...z)
}
export function allowed(f,lo,hi,e){
 return f.every(([a,b,n])=>a*250*lo<=b*250*hi+2*n*e*lo*hi)
}
export function budgets(x,lo,hi,e){
 const range=threshold(x.facets,lo,e)
 const room=x.facets.map(([a,b,n])=>(250*b*hi+2*n*e*lo*hi-250*a*lo)/(n*lo*hi))
 return {range,room:Math.min(...room),yes:allowed(x.facets,lo,hi,e)}
}
export function subsets(data){
 const [a,b]=ids.map(k=>data.sum4[k])
 return [a,b,a.map((x,i)=>x.concat(b[i]))]
}
