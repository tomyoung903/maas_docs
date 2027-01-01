// Replay one 16-way static RRIP set. No calibration or timing input.
export function run(ages,requests,tags=null){
  if(ages.length!==16||!ages.every(v=>Number.isInteger(v)&&v>=0&&v<=3))throw Error('Invalid ages')
  const a=[...ages],b=tags?[...tags]:ages.map((v,j)=>16+j)
  if(b.length!==16||new Set(b).size!==16)throw Error('Invalid tags')
  const trace=[],bits=[]
  let bitMask=0
  for(const tag of requests){
    let slot=b.indexOf(tag)
    const hit=slot!==-1
    let delta=0
    if(!hit){
      const max=Math.max(...a)
      slot=a.indexOf(max)
      delta=3-max
      for(let q=0;q<16;q++)a[q]+=delta
    }
    bitMask|=1<<slot
    const old=b[slot]
    b[slot]=tag
    a[slot]=hit?0:2
    bits.push(Number(hit))
    trace.push({tag,old,slot,hit,delta,bitMask,tags:[...b],ages:[...a]})
  }
  return {bits,trace,ages:a,tags:b}
}
export const range=(n,start=0)=>Array.from({length:n},(_,i)=>i+start)
export const word=n=>range(n).map(i=>i%16)
export const test=range(16,32).concat(range(16,32),48,32)
export function witness(n){
  const fixed=range(16).fill(3)
  const other=fixed.slice()
  other[15]=(n===45||n===61)?1:0
  const a=run(fixed,word(n)),b=run(other,word(n))
  const x=run(a.ages,test,a.tags),y=run(b.ages,test,b.tags)
  return {a,b,x,y,fixed,other,first:x.bits.findIndex((v,i)=>v!==y.bits[i])}
}
export function rotation(n,j){
  const p=((16-j-n)%16+16)%16
  const ages=range(16).map(i=>!p||i<p?2:3)
  const tags=range(16,17+n)
  const state=run(ages,range(n,17).reverse(),tags)
  const expose=run(state.ages,range(16).concat(range(16),16),state.tags)
  return {p,ages,tags,state,expose,answers:range(16).map(i=>Number(expose.tags.includes(i)))}
}
