// q/p is a rational rate in packets per tick. The browser needs no timing files.
export const d=994,H=2032,D=14985,scale=512*2032/1e6
export const marks=[0,1,15,59,null]
export const presets=[592,4440,7104,7316,7992].map((k,i)=>[k,[595574,4463318,7140422,7352942,7374508][i]])
export const goal={p:H,q:D},observed={p:512*2032,q:6975100}
function integer(i,n=0,high=10000000){
  if(!Number.isSafeInteger(i)||i<n||i>high)throw Error('Invalid integer')
}
export function rows(k){
  integer(k,1,14800)
  return marks.map(z=>z===null?{...goal,z}:{q:k+z,p:d+Math.ceil(z*H/D),z})
}
export function tight(k){
  return rows(k).reduce((a,b)=>a.q*b.p<=b.q*a.p?a:b)
}
export function passed(k,rate){
  const {q,p}=rate
  integer(q,1,10000000);integer(p,1,10000000)
  return rows(k).map(r=>q*r.p<=p*r.q)
}
export function speed(rate){return rate.q*scale/rate.p}
export function slot(k,j){
  const tail=k%148
  if(k<148||tail>=30||j<k-tail-74)return j
  return j<k-74?j+74:j-tail
}
export function step(k,i,{p,q}){
  const id=slot(k,i%k)
  return {grant:Math.floor(i*p/q),id,sm:id%148}
}
// Replay an offered calendar without throttling. A negative slack is a failed
// deadline. Once negative, this is a counterfactual schedule.
export function simulate(k,rate,n,emit=null){
  const allowed=passed(k,rate)
  integer(n,1,2000000)
  if((n+k)*rate.p*D/rate.q>Number.MAX_SAFE_INTEGER/2)throw Error('Reduce replay length')
  const last=new Float64Array(148).fill(-4)
  let start=-H,late=0,first=null,minGap=Infinity,traffic=0
  for(let i=0;i<n;i++){
    const {grant,id,sm}=step(k,i,rate)
    start=Math.max(start+H,grant*D)
    const end=Math.ceil(start/D)+d,next=step(k,i+k,rate).grant
    const slack=next-end,gap=grant-last[sm]
    if(gap<4)traffic++
    last[sm]=grant
    if(slack<0){late++;first??=i}
    if(i>147)minGap=Math.min(minGap,gap)
    if(emit)emit({i,grant,id,sm,start,end,next,gap,slack})
  }
  return {allowed,late,first,minGap,traffic}
}
export function witness(a,b){
  integer(a,0,4);integer(b,0,4)
  const k=(presets[a][0]+presets[b][0])/2
  const q=(presets[a][1]+presets[b][1])/2,p=1000000
  return {k,q,p,hits:passed(k,{p,q}),limit:tight(k)}
}
