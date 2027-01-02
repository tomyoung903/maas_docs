// Integer arithmetic for the interactive examples. All times are model ticks.
// One reduced unit is 1/999 tick on one simulated service lane.
function nat(x,lo=0,hi=1e10){
  if(!Number.isSafeInteger(x)||x<lo||x>hi)throw Error("Input outside the supported integer range.")
  return x
}
export function reply(q,n){return Math.ceil((nat(q)+2032*nat(n,1,1e7))/999)}
export function boundary(q){return 999-(382*nat(q))%999}
export function skipped(k){
  const x=(999-2032*nat(k,1,999)%999)%999
  return {x,y:x+1,a:reply(x,k),b:reply(x+1,k)}
}
export function strategy(observe,e=0){
  nat(e,0,1e5)
  const steps=[]
  let lo=0,hi=Infinity,a=0,b=Infinity,total=0
  for(let i=0;i<11;i++){
    const cut=i?Math.floor((a+b)/2):null,n=i?boundary(cut):1
    const compare=i?reply(cut,n):null
    const y=nat(observe(n,i),0,2e7)
    total+=n
    const at=999*y-2032*n
    lo=Math.max(lo,at-998-999*e)
    hi=Math.min(hi,at+999*e)
    if(lo>hi)throw Error("These reports cannot come from a single lane state at this error bound.")
    if(!i){a=Math.max(0,at-998);b=Math.max(0,at)}
    else if(y<=compare)b=cut
    else a=cut+1
    if(a>b||lo<a-999*e||hi>b+999*e)throw Error("Decision invariant failed.")
    steps.push({n,y,lo,hi,a,b,cut,compare,total})
    if(a===b)return steps
  }
  throw Error("Eleven runs failed to give an estimate.")
}
export function trace(q,e=0,mode="exact"){
  nat(q,0,1e9)
  if(!["exact","high","low","alternate"].includes(mode))throw Error("Unknown reporting mode.")
  const rows=strategy((n,i)=>{
    const sign=mode==="high"?1:mode==="low"?-1:mode==="alternate"?(i%2?-1:1):0
    return Math.max(0,reply(q,n)+sign*e)
  },e)
  for(const s of rows)s.tick=reply(q,s.n)
  return rows
}
export function diagnostic(cap,e,u,d){
  nat(cap,3);nat(e);nat(u);nat(d)
  const gap=e>69?null:Math.max(0,cap-434)+4*e+u+1
  if(gap!==null&&d>=gap)return {gap,pass:true}
  const c=gap===null?3:cap
  const t=gap===null?0:Math.max(434+d,c)-2*e
  const r=gap===null?0:Math.min(Math.max(434,c)+2*e,t)
  function row(lag,residual){
    const hit=Math.max(294,residual-lag),miss=Math.max(434,c-lag)
    const report=Math.floor((hit+miss)/2)
    if(Math.max(Math.abs(hit-report),Math.abs(miss-report))>e)throw Error("Invalid witness.")
    return {lag,hit,miss,report}
  }
  if(Math.abs(r-t)>u)throw Error("Residual drift out of range.")
  return {gap,pass:false,c,r,t,rows:[row(0,r),row(d,t)]}
}
const labels=Array.from({length:16},(_,i)=>i+1)
function stack(r,replace){
  const a=labels.slice(0,15)
  if(replace)a[r-1]=16
  a.splice(r,0,0)
  return a
}
export function cache(first,second,different=false){
  nat(first,0,15);nat(second,0,15)
  if(different&&(!first||first!==second))throw Error("Choose the same positive age to swap a newer tag.")
  const a=stack(first,false),b=stack(second,different)
  const r=Math.max(first,second),older=first>second?a:b
  const prefix=older.slice(0,r)
  // An invalid tag is still present in the recency order. Read each
  // chosen tag once before testing the only initially live sector X.
  const plan=first===second&&!different?[]:labels.filter(x=>!prefix.includes(x))
  if(different)plan.sort((i,j)=>Number(j===r)-Number(i===r))
  const trail=[{tag:null,a:a.slice(),b:b.slice(),timeA:null,timeB:null}]
  function access(ids,k){
    const hit=k===0&&ids.includes(0)
    if(ids.includes(k))ids.splice(ids.indexOf(k),1)
    ids.unshift(k);ids.length=16
    return hit?294:434
  }
  if(plan.length){
    for(const tag of plan.concat(0)){
      const timeA=access(a,tag),timeB=access(b,tag)
      trail.push({tag,timeA,timeB,a:a.slice(),b:b.slice()})
    }
  }
  return trail
}
export function bits(count){return count<=1n?0:(count-1n).toString(2).length}
// Count classes by assigning invalid labels to gaps before visible live labels.
function choose(n,k){
  if(k<0||n<k)return 0n
  let x=1n
  for(let j=0;j<k;j++)x=x*BigInt(n-j)/BigInt(j+1)
  return x
}
export function observable(n,h){
  nat(n,16,2**32);nat(h,1,16)
  const d=17-h
  if(n===16)return 1n<<64n
  // Assign each live tag one nonempty four-sector mask. Of the L live
  // tags choose j visible ones in order. Place k named invalid tags in
  // the j gaps, with enough in the first gap to reach the age cutoff.
  let result=0n
  for(let L=0;L<=16;L++){
    let choices=L<=d?1n:0n,ordered=1n
    for(let j=1;j<=L;j++){
      ordered*=BigInt(L+1-j)
      const needed=d-(L-j)
      if(needed<0)continue
      for(let k=needed;k<=16-L;k++){
        let bins=0n
        for(let p=needed;p<=k;p++)bins+=choose(k,p)*BigInt(j-1)**BigInt(k-p)
        choices+=ordered*choose(n-L,k)*bins
      }
    }
    result+=choose(n,L)*15n**BigInt(L)*choices
  }
  return result
}
