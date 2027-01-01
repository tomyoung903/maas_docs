// No timing predictor. This module computes which observations a summary
// must treat as equal and the least error any shared value could achieve.
export const validate=(v,label='Inconsistent audit inputs')=>{if(!v)throw Error(label)}
const min=Math.min,max=Math.max
export const kinds=['median','range','wide']
export const labels=['all','count','layers','read']
const zero=()=>({p:0,q:1})
export const cmp=(x,y)=>x.p*y.q-x.q*y.p
export const quant=(x)=>x.p/x.q
const gcd=(a,b)=>b===0?a:gcd(b,a%b)
const peak=(a,b,w)=>{
  if(a<=b)return zero()
  const n=a-b,d=a+b,k=gcd(n,d)
  return {p:n/k,q:d/k,a,b,...w}
}
export function pressures(scenarios){
  validate(scenarios.length===23)
  return scenarios.map(({current,prior,shared,first,last,union,volume})=>{
    const a=(prior>500?prior-500:Math.abs(prior))*4096
    const b=(current>1000?0:current)*4096
    const s=prior>500?a/2:prior>0?a:0
    validate(a===first&&b===last&&s===shared&&a+b-s===union&&volume===a+b,'Scratch geometry changed')
    return a+b-s
  })
}
export function group(r,pad=0,median=false){
  validate(Number.isSafeInteger(pad)&&pad>=0&&pad<=1000000)
  return r.y.map(([l,m,h],i)=>{
    validate(0<l&&l<=m&&m<=h&&h<=100000000)
    return {lo:max(1,(median?m:l)-pad),hi:(median?m:h)+pad,mid:m,i}
  })
}
export function pressureInput(data,label,kind='range',pad=kind==='wide'?32:0){
  validate(labels.includes(label)&&kinds.includes(kind))
  const cells=label==='all'?data.rows:data.rows.filter(v=>v.op==='at_layernorm')
  validate(cells.length===(label==='all'?528:12))
  const p=data.p.map(a=>a*(label==='read'?1:2))
  const xs=cells.map(v=>{
    const tags=label==='layers'?v.both:label==='read'?v.read:0
    validate(tags>=0&&Number.isSafeInteger(tags)&&v.y.length===p.length)
    return {v,tags,points:group(v,pad,kind==='median')}
  })
  return {xs,p}
}
export const encode=(T,c,p)=>T===0?min(p,c):min(T,max(0,c-p))
export function collisions(row,p,c){
  const hits=new Map()
  const {tags,points,v}=row
  for(const y of points){
    const k=encode(tags,c,p[y.i])
    if(!hits.has(k))hits.set(k,{k,start:y,end:y,ids:[]})
    const g=hits.get(k)
    if(g.start.lo<y.lo)g.start=y
    if(g.end.hi>y.hi)g.end=y
    g.ids.push(y.i)
  }
  let best=zero()
  for(const w of hits.values()){
    const {start:a,end:b}=w
    const r=peak(a.lo,b.hi,{n:v.n,i:a.i,j:b.i,key:w.k})
    w.bound=r
    if(cmp(r,best)>0)best=r
  }
  return {best,hits}
}
export function analyze(input,c){
  validate(Number.isSafeInteger(c)&&c>=0,'Capacity must be a nonnegative integer')
  let worst=zero()
  const freq=[0,0,0,0,0],ratios=[0,1,3,5,10]
  for(const row of input.xs){
    const {best}=collisions(row,input.p,c)
    if(cmp(best,worst)>0)worst=best
    ratios.forEach((q,j)=>{if(best.p*100>best.q*q)freq[j]++})
  }
  return {worst,freq}
}
export function changes(input){
  const stops=new Set([0])
  for(const p of input.p){
    stops.add(p+1)
    for(const row of input.xs)if(row.tags>0)stops.add(p+row.tags)
  }
  const slots=[...stops].sort((x,y)=>x-y)
  const curve=[]
  let best=null
  for(const start of slots){
    const {worst}=analyze(input,start)
    if(curve.length&&cmp(curve.at(-1),worst)===0)continue
    curve.push({...worst,start})
    if(!best||cmp(worst,best)<0)best=curve.at(-1)
  }
  const ix=curve.indexOf(best)
  for(let i=1;i<curve.length;i++){
    validate(cmp(curve[i-1],curve[i])*(i<=ix?1:-1)>0,'An unrecognized minimum appeared')
  }
  return {curve,best,slots,lo:best.start,end:curve[ix+1]?curve[ix+1].start-1:null}
}
export function layerLimit(ns){
  // Derived for the stored 12 LayerNorm sizes only.
  const a=peak(max(1,8096-ns),7488+ns,{i:5,j:0})
  const b=peak(max(1,11712-ns),10976+ns,{i:11,j:18})
  return cmp(a,b)>=0?a:b
}
export function groupsAt(input,c){
  return input.xs.map(row=>({v:row.v,tags:row.tags,...collisions(row,input.p,c)}))
}
export function verifyStep(w,input,c){
  const r=input.xs.find(v=>v.v.n===w.n)
  if(!w.p)return
  const a=r.points[w.i],b=r.points[w.j]
  validate(w.a===a.lo&&w.b===b.hi&&cmp(w,peak(a.lo,b.hi))===0)
  validate(encode(r.tags,c,input.p[w.i])===encode(r.tags,c,input.p[w.j]))
}
