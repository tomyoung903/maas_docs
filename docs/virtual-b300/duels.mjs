export const families={rope:"RoPE",rmsnorm:"RMSNorm",swiglu:"SwiGLU"}
export const variants={wave:"Grouped waves",split:"Individual requests",flow:"Reuse freed slots"}
export function compare(pair,mode){
  const lines=Object.entries(variants).map(([k,name])=>{
    const a=pair.a[k+"_"+mode],b=pair.b[k+"_"+mode]
    if(![a,b].every(t=>Number.isSafeInteger(t)&&t>0))throw Error("program duration unavailable")
    return {k,name,a,b,lead:a-b}
  })
  lines.push({k:"obs",name:"B300 median",a:pair.A,b:pair.B,lead:pair.A-pair.B})
  const lo=Math.min(...pair.samples.A)-Math.max(...pair.samples.B)
  const hi=Math.max(...pair.samples.A)-Math.min(...pair.samples.B)
  const scale=Math.max(hi,...lines.map(x=>Math.abs(x.lead)))
  return {lines,lo,hi,scale}
}
export function margin(pair){
  const a=Math.min(...pair.samples.A),b=Math.max(...pair.samples.B)
  return {a,b,gap:a-b,sum:a+b,medgap:pair.A-pair.B,medsum:pair.A+pair.B}
}
export function strict(pairs,d){
  if(!Number.isInteger(d)||d<0)throw Error("invalid error allowance")
  const judged=pairs.map(p=>({...margin(p),p}))
  const smallest=judged.reduce((x,y)=>x.gap<=y.gap?x:y)
  const count=judged.filter(x=>x.gap>2*d).length
  return {count,smallest,remaining:smallest.gap-2*d}
}
export function checkExecution(p,mode,kind,offset,r){
  const lane=offset?"b":"a"
  const expected=p.events[mode][offset]
  if(r.ns!==p[lane][kind+"_"+mode])throw Error("clock mismatch")
  for(const [k,x] of Object.entries(expected)){
    if(kind!=="flow"&&!["ctas","issues","bytes","waves","barriers"].includes(k))continue
    if(r[k]!==x)throw Error("inconsistent "+k)
  }
  if(kind==="flow"&&r.ctas!==r.loads.reduce((s,x)=>s+x,0))throw Error("unfinished grid")
}
