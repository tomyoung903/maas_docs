// One output version per cap and candidate address mapping. Times are ns.
// Each measurement has its own independent bounded error. Their difference
// loses the common overhead, leaving an allowance of twice that error.
export const rules=[
 'Immediate, wait','Immediate, acknowledge','Clean start','All dirty','Prepared sweep',
 'Clean at eight','Demand first','Wait for victims'
]
export const names=['FP16 addcmul','BF16 fmax']
export const ops=['5c15092cac1861a9','69df9f834739c46b']
export const group=[[0,1],[2,4,5,6,7],[3]]
export const modes=['Eager traffic','Deferred traffic','Stress test']
export const sum=a=>a.reduce((x,y)=>x+y,0)
export const fixed=(t,p=2)=>t.toLocaleString('en-US',{minimumFractionDigits:p,maximumFractionDigits:p})
export const lineNs=50/2997
export const reading=z=>z*125/1016
export const next=Array.from({length:17},(_,i)=>i)
export function check(b,msg){if(!b)throw Error(msg)}
export function project(data,d,mode){
 const rows=data.plans[d].lines
 check([4,0,1,2,3].includes(mode),'address mapping')
 const choices=mode===4?rows:[rows[mode]]
 const low=next.map(i=>Math.min(...choices.map(a=>a[i])))
 const high=next.map(i=>Math.max(...choices.map(a=>a[i])))
 const gaps=low.slice(1).map((u,i)=>u-high[i])
 const gap=Math.min(...gaps)
 return {choices,low,high,gaps,gap,bottleneck:gaps.indexOf(gap)+1}
}
export function interval(lo,hi,e,percent=0){
 check(Number.isFinite(e)&&e>=0&&Number.isFinite(percent)&&percent>=0&&percent<100,'uncertainty')
 return [lineNs*lo,lineNs*hi/(1-percent/100)].map((x,i)=>x+(i?2:-2)*e)
}
export function compatible(p,obs,e,percent=0){
 return next.filter(k=>p.choices.some(a=>{
   const [lo,hi]=interval(a[k],a[k],e,percent)
   return lo<=obs&&obs<=hi
 }))
}
export function robust(p,e,percent=0){
 const sep=p.low.slice(1).map((u,i)=>interval(u,u,e,percent)[0]-interval(p.high[i],p.high[i],e,percent)[1])
 return {sep,n:sep.filter(x=>x>0).length,room:Math.min(...sep)}
}
export function pressure(group,depth){
 const rows=group.map(a=>a.cumulative)
 return next.map(k=>{
    const a=rows.map(z=>z[k][depth])
    return [Math.min(...a),Math.max(...a)]
 })
}
export function overlap(sums,epsilon){
 return sums.map(a=>sums.map(b=>Math.max(...a.map((v,t)=>Math.abs(reading(v-b[t]))))<=2*epsilon))
}
export function totals(arr){
 const ticks=next.slice(0,12).map(j=>sum(arr.map(v=>v.ticks[j])))
 const transfer=next.slice(0,12).map(j=>sum(arr.map(v=>v.ledger[j][6]))/4)
 const resident=next.slice(0,12).map(j=>sum(arr.map(v=>v.ledger[j][5]))/4)
 return {ticks,transfer,resident}
}
