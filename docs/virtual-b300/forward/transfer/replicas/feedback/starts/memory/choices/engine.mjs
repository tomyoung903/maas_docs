// All comparisons on the registered table are exact integer products.
// Times and residuals are converted to floating point only for display.
export const ALL=2**24-1
export function positions(mask){return Array.from({length:24},(_,i)=>i).filter(i=>mask>>i&1)}
export function run(mask){return [0,12].map(k=>Math.max(0,...positions(mask).filter(j=>j>=k&&j<k+12).map(j=>j+1-k)))}
export const call=i=>i<12?'addcmul '+(i+1):'fmax '+(i-11)
export const name=i=>i===0?'mean':'seed '+(i-1)
export const mask=ids=>ids.reduce((s,i)=>s|1<<i,0)
export const plans={mean:mask([12,13,21]),seeds:mask([12,13,16,19]),both:mask([12,13,16,19]),joint:mask([12,13,16,19,21])}
export const modes={mean:[0],seeds:[1,2,3,4],both:[0,1,2,3,4]}
export function validate(v){
  if(!Array.isArray(v)||v.length!==24||v.some(x=>x.length!==5||x.some(y=>y.length!==24||y.some(n=>!Number.isInteger(n)||n<=0||n>=1e6))))throw Error('Unexpected timing table')
  for(const row of v)for(let i=0;i<24;i++){
    if(row[0][i]*4!==row.slice(1).reduce((t,x)=>t+x[i],0))throw Error('Invalid four-seed mean')
  }
  return v
}
// Scale the shorter clock conversion to 1. Shrinking both conversions
// preserves feasibility because the per-call error budget stays fixed.
function side(a,b,ids,e){
  let l=1,d=1,h=4,f=3,lower=null,upper=null
  for(let j=1;j<ids.length;j++){
    const u=ids[j]
    for(let k=j-1;k>=0;k--){
      const w=ids[k]
      if(w<12&&u>=12)break
      let x=5*(a[u]-a[w]),y=5*(b[u]-b[w])
      if(y<0){x=-x;y=-y}
      if(!y){
        if(Math.abs(x)>e)return {flat:[w,u],x:Math.abs(x),e}
        continue
      }
      if((x-e)*d>l*y){l=x-e;d=y;lower=[w,u]}
      if((x+e)*f<h*y){h=x+e;f=y;upper=[w,u]}
      if(l*f>h*d)return {low:[l,d],high:[h,f],lower,upper}
    }
  }
  return {point:[d,l,d]}
}
export function compare(v,p,q,m,mode,tolerance=32,detail=false){
  const ids=positions(m),opts=modes[mode]
  if(!opts||!Number.isInteger(tolerance)||tolerance<0||tolerance>1024)throw Error('Unsupported assumptions')
  let cases=[]
  for(const i of opts)for(const j of opts){
    const a=v[p][i],b=v[q][j],e=192*tolerance
    const left=side(a,b,ids,e),right=left.point?null:side(b,a,ids,e)
    if(left.point||right.point){
      if(!detail)return false
      const [u,t,z]=left.point??right.point
      const [x,y]=left.point?[u,t]:[t,u]
      return {separate:false,i,j,x,y,z,...witness(a,b,ids,x,y,z,tolerance)}
    }
    if(detail)cases.push({i,j,left,right})
  }
  return detail?{separate:true,cases}:true
}
function witness(a,b,ids,x,y,z,tolerance){
  const dz=48*z
  const delta=k=>5*(a[k]*x-b[k]*y)
  const centers=[0,1].map(g=>{
    const points=ids.filter(k=>(k<12?0:1)===g).map(delta)
    return points.length?Math.max(...points)+Math.min(...points):0
  })
  const rows=ids.map(k=>{
    const center=centers[k<12?0:1]
    const raw1=5*a[k]*x,raw2=5*b[k]*y
    const r=2*delta(k)-center
    if(!Number.isSafeInteger(r)||Math.abs(r)>4*dz*tolerance)throw Error('Failed common-reading check.')
    return {k,a:(4*raw1-center)/(4*dz),b:(4*raw2+center)/(4*dz),obs:(raw1+raw2)/(2*dz),err:r/(4*dz)}
  })
  return {rows,offset:centers.map(c=>c/(4*dz)),frequency:[2400*z/x,2400*z/y]}
}
export function matrix(v,m,mode,e=32){
  let n=0
  const grid=Array.from({length:24},()=>Array(24).fill(false))
  for(let p=0;p<24;p++)for(let q=p+1;q<24;q++){
    const b=compare(v,p,q,m,mode,e)
    grid[p][q]=grid[q][p]=b
    if(b)n++
  }
  return {n,grid}
}
export function minimal(sets){
  const out=[]
  for(const t of [...new Set(sets)].sort((a,b)=>positions(a).length-positions(b).length||a-b)){
    if(!out.some(r=>(r&t)===r))out.push(t)
  }
  return out
}
export const retained=(m,ds)=>ds.every(r=>(m&r.mask)!==m)
export const combined=(frontier,mode)=>minimal(frontier[mode].wins.map(t=>t|plans.mean))
export const equal=(m,x)=>(m&x)===x
export function nearest(m,sets){
  return minimal(sets.map(t=>t&~m)).sort((a,b)=>positions(a).length-positions(b).length||
    Math.max(...run(m|a))-Math.max(...run(m|b))||a-b)[0]
}
