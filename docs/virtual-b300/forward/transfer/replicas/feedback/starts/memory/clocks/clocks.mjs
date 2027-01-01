// All inputs are exact doubled nanoseconds or doubled ticks.
// Eliminate the shared delay, add the currently worst affine inequality,
// and solve a small exact system of necessary constraints.
const gcd=(a,b)=>{if(a<0n)a=-a;while(b){const c=a%b;a=b;b=c}return a}
export function rat(n,d=1n){
  n=BigInt(n);d=BigInt(d)
  if(d<=0n)throw Error('Positive divisor expected.')
  const h=gcd(n,d)
  return {n:n/h,d:d/h}
}
export const number=x=>Number(x.n)/Number(x.d)
export const plus=(x,y)=>rat(x.n*y.d+y.n*x.d,x.d*y.d)
export const diff=(x,y)=>rat(x.n*y.d-y.n*x.d,x.d*y.d)
export const times=(x,y)=>rat(x.n*y.n,x.d*y.d)
export const divide=(x,y)=>rat(x.n*y.d,x.d*y.n)
const zero=rat(0),one=rat(1)
export const cmp=(a,b)=>{const x=a.n*b.d-b.n*a.d;return x===0n?0:x>0n?1:-1}
const max=(...vs)=>vs.reduce((a,b)=>cmp(a,b)>=0?a:b)
const fail=x=>{if(!x)throw Error('Inconsistent clock certificate.')}
const affine=(s,f)=>rat(s.m*f.n+s.b*f.d,s.d*f.d)
const line=(rows,i,j)=>({i,j,m:rows[i].l-rows[j].u,b:rows[j].c,d:rows[i].c})
function worst(rows,f){
  let y=null,j=-1
  for(let k=0;k<rows.length;k++){
    const a=rows[k],value=a.u*f.n-a.c*f.d
    if(y===null||value<y){y=value;j=k}
  }
  fail(y>=0n)
  let i=-1,d=1n,x=0n
  for(let k=0;k<rows.length;k++){
    const a=rows[k],value=a.l*f.n-y
    if(i<0||x*a.c<value*d){x=value;d=a.c;i=k}
  }
  const r=max(one,rat(x,d*f.d)),t=rat(y,2n*f.n)
  return {r,t,i,j,y}
}
function subset(rows,r,f,y){
  if(cmp(r,one)===0)return []
  const left=[],right=[]
  for(let i=0;i<rows.length;i++){
    const {c,l,u}=rows[i]
    const a=f.n*l*r.d-c*r.n*f.d,b=f.n*u-c*f.d
    fail(a<=y*r.d&&y<=b)
    if(a===y*r.d)left.push(i)
    if(y===b)right.push(i)
  }
  const up=[],down=[]
  for(const i of left)for(const j of right){
    const s=line(rows,i,j)
    fail(!cmp(affine(s,f),r))
    if(!s.m||(!y&&s.m>0n))return [[i,j]]
    if(s.m>0n)up.push([i,j]);else down.push([i,j])
  }
  for(const a of up)for(const b of down)if(new Set([...a,...b]).size<=3)return [a,b]
  throw Error('Could not reduce the active set.')
}
export function solve(input){
  const rows=input.map(([c,l,u])=>({c:BigInt(c),l:BigInt(l),u:BigInt(u)}))
  fail(rows.length>0&&rows.every(v=>v.c>0n&&v.u>0n&&v.l<=v.u))
  const f0=rows.reduce((a,v)=>max(a,rat(v.c,v.u)),zero)
  const rise=[],fall=[]
  let r=one
  const cross=(p,q)=>rat(p.m*q.b-q.m*p.b,p.m*q.d-q.m*p.d)
  for(let rounds=1;rounds<=rows.length*rows.length+1;rounds++){
    let f=f0
    for(const s of fall)f=max(f,rat(s.b*r.d-s.d*r.n,-s.m*r.d))
    const v=worst(rows,f)
    fail(cmp(v.r,r)>=0)
    if(!cmp(v.r,r)){
      const edges=subset(rows,r,f,v.y)
      return {r,f,t:v.t,edges,support:[...new Set(edges.flat())],rounds}
    }
    const s=line(rows,v.i,v.j)
    if(s.m>=0n){
      rise.push(s)
      r=max(r,affine(s,f0))
      for(const q of fall)r=max(r,cross(s,q))
    }else{
      fall.push(s)
      for(const p of rise)r=max(r,cross(p,s))
    }
  }
  throw Error('All pairs exhausted.')
}
// Allow an independent speed in [slow,fast] MHz at each position.
// Return the interval for the common extra time and any remaining miss.
export function band(input,slow,fast){
  slow=BigInt(slow);fast=BigInt(fast)
  fail(input.length&&slow>0n&&slow<=fast)
  let a=null,b=null,i,j
  input.forEach(([cc,ll,uu],k)=>{
    const c=BigInt(cc),l=BigInt(ll),u=BigInt(uu)
    const p=l*slow-1000n*c,q=u*fast-1000n*c
    if(a===null||p>a){a=p;i=k}
    if(b===null||q<b){b=q;j=k}
  })
  const lo=rat(a,2n*slow),hi=rat(b,2n*fast)
  const gap=max(zero,diff(zero,hi),divide(diff(lo,hi),rat(2)))
  const t=max(zero,diff(lo,gap))
  fail(cmp(t,plus(hi,gap))<=0)
  return {lo,hi,gap,t,i,j}
}
export function sample(archive,panel,which,allowance){
  const e=BigInt(allowance)*2n
  const list=archive.filter(x=>panel==='all'||panel===x.name||
    (panel==='pair'&&x.name==='at_gelu'&&[560,6048].includes(x.rows))||
    panel===(x.name.startsWith('at_')?'primary':'diagnostic'))
  return list.flatMap(x=>x.old.map((tick,i)=>{
    const obs=x.trials.map(t=>t[i+1]).sort((a,b)=>a-b)
    const med=obs[obs.length>>1]+obs[(obs.length-1)>>1]
    const l=which==='range'?obs[0]*2:med,u=which==='range'?obs.at(-1)*2:med
    return {name:x.name,rows:x.rows,call:i+1,tick,obs,med:med/2,source:x.archive,size:x.size,
      box:[2n*BigInt(tick),BigInt(l)-e,BigInt(u)+e]}
  }))
}
