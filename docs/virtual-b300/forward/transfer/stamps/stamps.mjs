// All comparisons use integer arithmetic on checked input ranges.
// Enumerate every period P >= 15 ns. No suggested codes or frequencies enter this search.
export const cmp=([a,b],[c,d])=>a*d-b*c
export const value=([a,b])=>a/b
const earlier=(a,b)=>cmp(a,b)<0?a:b
const later=(a,b)=>cmp(a,b)>0?a:b
export const inside=([l,h],p)=>cmp(l,p)<=0&&cmp(p,h)<=0
const check=b=>{if(!b)throw Error('Invalid trace or unsafe arithmetic range')}
export function timesOf(events,drop=0) {
  check(Array.isArray(events)&&events.length===24&&(drop===0||drop===3))
  const start=events[drop][0]
  const a=events.slice(drop).flatMap(([x,y])=>[x-start,x+y-start])
  check(a.every((x,i)=>Number.isSafeInteger(x)&&x<=2000000&&(i===0?x===0:x>a[i-1]+2&&x-a[i-1]<=80000)))
  return a
}
function coarse(deltas) {
  // Start with the shortest adjacent gap, then intersect the other adjacent constraints.
  // Each surviving component admits a unique code increment per gap because P > 4.
  const [first,...rest]=[...deltas].sort((x,y)=>x-y)
  let rows=[]
  for(let k=1;15*k<=first+2;k++)
    rows.push([later([15,1],[first-2,k]),[first+2,k]])
  for(const d of rest){
    let next=[]
    for(const [l,h]of rows){
      // k >= (d-2)/H and k <= (d+2)/L, including equality.
      const floor=Math.max(1,Math.ceil((d-2)*h[1]/h[0]))
      for(let k=floor;k*l[0]<=(d+2)*l[1];k++){
        let a=later(l,[d-2,k]),b=earlier(h,[d+2,k])
        if(cmp(a,b)<=0)next.push([a,b])
      }
    }
    rows=next
  }
  return rows
}
export function intervals(ts) {
  const d=ts.slice(1).map((x,i)=>x-ts[i])
  const all=[]
  for(let [l,h]of coarse(d)){
    const ns=[0]
    for(const gap of d){
      let k=Math.floor((gap*l[1]+Math.floor(l[0]/2))/l[0])
      check(k>0&&Math.abs(gap*l[1]-k*l[0])<=2*l[1])
      ns.push(ns.at(-1)+k)
    }
    // One common phase exists iff all pairs satisfy the two-endpoint inequality.
    for(let i=1;i<ts.length&&cmp(l,h)<=0;i++)for(let j=0;j<i;j++){
      const delta=ts[i]-ts[j],k=ns[i]-ns[j]
      if(l[0]*k<(delta-2)*l[1])l=[delta-2,k]
      if(h[0]*k>(delta+2)*h[1])h=[delta+2,k]
    }
    if(cmp(l,h)<=0)all.push({l,h,ns})
  }
  all.sort((a,b)=>cmp(b.h,a.h))
  check(all.length>0)
  for(let i=1;i<all.length;i++)check(cmp(all[i].h,all[i-1].l)<0)
  return all
}
export function residual(ts,ns,[a,b]) {
  const r=ts.map((x,i)=>x*b-ns[i]*a)
  const max=Math.max(...r),min=Math.min(...r)
  return {radius:[max-min,2*b],phase:[max+min,2*b],errors:r.map(t=>(2*t-max-min)/(2*b))}
}
export function precision(ts,ns) {
  // A pair of equal residuals bounds the remaining extremum on the other side.
  // Recover the best rational slope independently by following the extreme lines.
  let a=32,b=1
  let over=null,under=null
  const n=ts.length
  for(let c=0;c<2*n+3;c++){
    let m=0,M=0,mi=0,ma=0,ml=0,mh=0
    for(let i=1;i<n;i++){
      const y=b*ts[i]-a*ns[i]
      if(y<m){m=y;mi=i}
      if(y>M){M=y;ma=i}
      if(y===m)ml=i
      if(y===M)mh=i
    }
    if(mi<=mh&&ma<=ml)return {period:[a,b],...residual(ts,ns,[a,b])}
    if(ma>ml)under=[ma,mi]
    else over=[ma,mi]
    if(!over||!under){
      const [j,i]=over||under
      a=Math.abs(ts[j]-ts[i]);b=Math.abs(ns[j]-ns[i])
    }else{
      const [u,v]=under,[w,z]=over
      a=ts[u]-ts[v]+ts[z]-ts[w]
      b=ns[u]-ns[v]+ns[z]-ns[w]
    }
    check(b>0&&a>=17*b&&b<=300000)
  }
  throw Error('Convex envelope did not close')
}
// At a fixed period the best phase may require relabeling. Cut at the largest
// empty arc of the circle and put the center halfway between the two extremes.
export function bestPhase(ts,[a,b]){
  check(Number.isSafeInteger(a)&&a>0&&a<=50000000&&Number.isSafeInteger(b)&&b>0&&b<=1500000)
  const raw=ts.map(x=>(x*b)%a)
  const u=[...raw].sort((x,y)=>x-y)
  let start=0,gap=a-u.at(-1)
  for(let i=1;i<u.length;i++)if(u[i]-u[i-1]>gap){
    start=u[i];gap=u[i]-u[i-1]
  }
  const mid=2*start+(a-gap)
  const phase=mid>0?mid-2*a:0
  const ns=ts.map((x,i)=>Math.floor(x*b/a)-(raw[i]<start?1:0)+(mid>0?1:0))
  const errors=ts.map((x,i)=>(2*(x*b-ns[i]*a)-phase)/(2*b))
  return {radius:[a-gap,2*b],phase:[phase,2*b],ns,errors}
}
export function analyze(events,drop=0){
  const ts=timesOf(events,drop)
  const bands=intervals(ts)
  const {l,h,ns}=bands[0]
  const half=[h[0],2*h[1]]
  check(cmp(half,[15,1])>0&&cmp(l,[17,1])>0&&bands.slice(1).every(x=>cmp(x.h,[17,1])<0))
  const price=precision(ts,ns)
  check(cmp(price.radius,[1,1])<=0&&inside([l,h],price.period))
  const codes=ns.filter((_,i)=>i%2).map((x,i)=>x-ns[2*i])
  const low=Math.min(...codes),high=Math.max(...codes)
  const fixed=bestPhase(ts,[32,1])
  return {ts,l,h,ns,price,codes,low,high,fixed,all:bands,above:bands.filter(x=>cmp(x.h,half)>0)}
}
