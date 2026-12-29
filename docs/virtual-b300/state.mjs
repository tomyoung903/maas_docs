// Validation only. No launch-time estimate is produced by this module.
const ratio=(a,b)=>({n:b-a,d:b+a})
const cmp=(x,y)=>x.n*y.d-y.n*x.d
const largest=(x,y)=>cmp(x,y)>=0?x:y
const requireThat=(a,t)=>{if(!a)throw Error(t)}
export function flatten(s){
  requireThat([0,1].includes(s.initialA)&&s.order.length===41&&s.A.length===41&&s.B.length===41,"Incomplete history")
  const obs=[]
  for(const [j,a] of s.order.entries()){
    requireThat(a===0||a===1,"Invalid order")
    for(const input of [a,1-a]){
      const burst=(input?s.A:s.B)[j]
      requireThat(burst.length===6&&burst.every(v=>Number.isInteger(v)&&v>0&&v<1e6),"Invalid observations")
      for(const [l,t]of burst.entries())obs.push({j:j+1,l:l+1,input,t})
    }
  }
  return obs
}
export function advance(k,old,g){
  if(k===1)return 0
  if(k===2)return 1-g
  if(k===3)return g?(old===2?1:0):(old===0?1:2)
  throw Error("State count")
}
function group(sequence,start,k){
  let state=start
  const map=new Map()
  for(const e of sequence){
    const a=e.input,key=[a,state].join(":")
    if(!map.has(key))map.set(key,{a,state,samples:[]})
    map.get(key).samples.push(e)
    state=advance(k,state,a)
  }
  return Array.from(map.values(),u=>{
    const vs=u.samples.map(x=>x.t),l=Math.min(...vs),h=Math.max(...vs)
    return {...u,l,h,bound:ratio(l,h)}
  }).sort((x,y)=>x.a-y.a||x.state-y.state)
}
function separate(values,k){
  // Greedy from the right. A smaller right endpoint can never leave more
  // room for the next point. All comparisons are exact integer products.
  const v=Array.from(new Set(values)).sort((x,y)=>y-x)
  if(v.length<=k)return {bound:{n:0,d:1},points:[]}
  function pick(r){
    const out=[]
    for(const t of v){
      if(!out.length||cmp(ratio(t,out.at(-1)),r)>=0)out.push(t)
      if(out.length>k)break
    }
    return out
  }
  const candidates=[]
  for(let i=1;i<v.length;i++)for(let j=0;j<i;j++)candidates.push(ratio(v[i],v[j]))
  candidates.sort(cmp)
  let l=0,h=candidates.length
  while(h-l>1){
    const m=(l+h)>>1
    if(pick(candidates[m]).length>k)l=m
    else h=m
  }
  return {bound:candidates[l],points:pick(candidates[l]).reverse()}
}
function census(obs,k){
  // Test every initial state too. No fitted estimates or transition table
  // ever leave this feasibility check.
  const slots=k*2,table=new Uint8Array(slots),n=k**slots
  const lows=new Float64Array(slots),highs=new Float64Array(slots)
  let exact={n:1,d:1},count=0
  for(let code=0;code<n;code++){
    let q=code
    for(let j=0;j<slots;j++){table[j]=q%k;q=Math.floor(q/k)}
    for(let start=0;start<k;start++){
      lows.fill(Infinity)
      highs.fill(0)
      let state=start
      for(const {input,t}of obs){
        const j=state+input*k
        lows[j]=Math.min(lows[j],t)
        highs[j]=Math.max(highs[j],t)
        state=table[j]
      }
      let worst={n:0,d:1}
      for(let j=0;j<slots;j++)if(highs[j])worst=largest(worst,ratio(lows[j],highs[j]))
      if(cmp(worst,exact)<0){exact=worst;count=0}
      if(cmp(worst,exact)===0)count++
    }
  }
  return {exact,count,total:n*k}
}
export function limit(s,k){
  requireThat([1,2,3].includes(k),"State count")
  const obs=flatten(s)
  const cells=group(obs,s.initialA?k-1:0,k),feasible=cells.map(g=>g.bound).reduce(largest)
  const [b,a]=[0,1].map(j=>separate(obs.filter(x=>x.input===j).map(x=>x.t),k))
  const winner=cmp(b.bound,a.bound)>=0?0:1
  const {bound,points}=winner?a:b
  requireThat(cmp(bound,feasible)<=0,"Inconsistent bounds")
  const {exact,count,total}=census(obs,k)
  requireThat(cmp(bound,exact)<=0&&cmp(exact,feasible)<=0,"Invalid enumeration")
  return {cells,feasible,bound,points,winner,sharp:cmp(bound,feasible)===0,exact,count,total}
}
export function agree(x,y){return cmp(x,y)===0}
export function lru(trace,c,init=[],passes=3){
  requireThat(Array.isArray(trace)&&trace.length>0&&Number.isInteger(c)&&c>=0&&Number.isInteger(passes)&&passes>0,"Invalid stack")
  requireThat(new Set(init).size===init.length&&init.length<=c,"Initial state")
  let tags=init.slice()
  return Array.from({length:passes},()=>{
    const before=tags.slice(),hits=[]
    for(const k of trace){
      hits.push(tags.includes(k))
      tags=[k,...tags.filter(x=>x!==k)].slice(0,c)
    }
    return {before,hits,end:tags.slice()}
  })
}
