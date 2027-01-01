// The query observes just a single key k. Each stack lists newer tags first.
// The returned word excludes the final observation of k.
function check(b,m){if(!b)throw Error(m)}
export function observable(c,k,s){
  const j=s.indexOf(k)
  return j>=0&&j<c?s.slice(0,j).sort((x,y)=>x-y):null
}
export function challenge(c,k,a,b){
  check(Number.isSafeInteger(c)&&c>=0&&c<=1048576,'Capacity must be between 0 and 1,048,576.')
  for(const s of [a,b]){
    check(Array.isArray(s)&&s.every(x=>Number.isSafeInteger(x)&&x>=0)&&Number.isSafeInteger(k)&&k>=0,'Use nonnegative integer tags.')
    check(s.length===new Set(s).size,'A recency list must have distinct tags.')
  }
  const left=observable(c,k,a),right=observable(c,k,b)
  if(left===null||right===null)return left===right?null:[]
  const n=Math.max(left.length,right.length)
  const seq=[]
  if(left.length===right.length){
    const set=new Set(right),pivot=left.find(x=>!set.has(x))
    if(pivot===undefined)return null
    seq.push(pivot)
  }
  const taken=new Set([k,...a,...b])
  for(let j=0;seq.length<c-n;j++)if(!taken.has(j))seq.push(j)
  return seq
}
// Keys newer than the oldest live home are grouped by adjacent home
// positions. The order within a group of other keys is immaterial.
export function canonical(c,s,home){
  const result=[],group=[]
  for(let i=0;i<Math.min(c,s.length);i++){
    const k=s[i]
    if(!home(k))group.push(k)
    else{
      group.sort((x,y)=>x-y)
      for(const j of group)result.push(j)
      result.push(k)
      group.length=0
    }
  }
  return result
}
export function relevant(arity,side){
  return key=>((key-1)&1)===side&&(((key-1)>>>1)%(arity+1))!==arity
}
export function normalize(arity,state){
  return state.map((s,i)=>Uint32Array.from(canonical(s.length,s,relevant(arity,i))))
}
export function traces(c,k,s,tr){
  const cache=s.slice(0,c)
  const out=[]
  function observe(tag){
    out.push({tag,stack:[...cache],hit:cache.includes(k)})
  }
  observe(null)
  for(const t of tr){
    const j=cache.indexOf(t)
    if(j!==-1)cache.splice(j,1)
    cache.unshift(t)
    if(cache.length>c)cache.pop()
    observe(t)
  }
  return out
}
