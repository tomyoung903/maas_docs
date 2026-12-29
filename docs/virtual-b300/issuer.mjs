// A port of Arbiter.lean and PackCtrl.lean. All time-like inputs are
// hypothetical issue ticks. The functions have no I/O and no measured inputs.
const check=(v,hi=1e6)=>{if(!Number.isSafeInteger(v)||v<0||v>hi)throw new RangeError('outside the integer domain');return v}
const slot=x=>{if(x===6)throw Error('reserved scheduling slot');return x===7?null:x}
export function unpack(v){
  check(v,262143)
  return {gap:Math.max(1,v&15),yieldBit:!!(v&16),write:slot((v>>>5)&7),read:slot((v>>>8)&7),
    mask:(v>>>11)&63,global:!!(v&131072)}
}
export function simulate(words,w,load,setup,latch){
  if(!check(w,16)||!words.length)throw Error('empty port')
  check(load);check(setup);check(latch)
  const jobs=words.map(unpack)
  const open=Array.from({length:w},(_,id)=>({id,pc:0,ready:0,slots:[0,0,0,0,0,0]}))
  const issued=[]
  let tick=0
  while(open.length){
    const warp=open.shift()
    tick=Math.max(tick,warp.ready)
    const j=jobs[warp.pc],s=warp.slots
    issued.push({tick,id:warp.id,pc:warp.pc,ready:warp.ready})
    if(j.write!==null)s[j.write]=Math.max(s[j.write],tick+(j.global?load:setup))
    if(j.read!==null)s[j.read]=Math.max(s[j.read],tick+latch)
    if(++warp.pc<jobs.length){
      const mask=jobs[warp.pc].mask
      warp.ready=tick+j.gap
      for(let bit=0;bit<6;bit++)if(mask&(1<<bit))warp.ready=Math.max(warp.ready,s[bit])
      const i=open.findIndex(h=>h.ready>warp.ready)
      open.splice(i<0?open.length:i,0,warp)
    }
    tick++
  }
  return {tick,issued,idle:tick-issued.length}
}

// The longest forbidden rotation is determined by the nearest use of a
// scheduling slot. Each new signal must wait until its own next read, even
// when a more recent instruction subsequently updates the same slot.
export function conditions(words){
  const jobs=words.map(unpack),next=Array(6).fill(Infinity)
  const need={gap:1,load:Infinity,setup:Infinity,latch:Infinity}
  for(let i=jobs.length-1;i>=0;i--){
    const j=jobs[i],k=j.global?'load':'setup'
    if(i+1<jobs.length)need.gap=Math.max(need.gap,j.gap)
    if(j.write!==null)need[k]=Math.min(need[k],next[j.write]-i)
    if(j.read!==null)need.latch=Math.min(need.latch,next[j.read]-i)
    for(let bit=0;bit<6;bit++)if(j.mask&(1<<bit))next[bit]=i
  }
  return need
}
export function requiredWarps(need,load,setup,latch){
  return Math.max(need.gap,Math.ceil(load/need.load),Math.ceil(setup/need.setup),Math.ceil(latch/need.latch))
}
// Try a fixed order, delaying its next grant until all of that warp's
// constraints are met. A certificate consists only of early grant locations.
// Both schedules are executed from scratch for the supplied cost vector.
export function follow(words,w,load,setup,latch,early=[]){
  if(!check(w,16)||!words.length)throw Error('empty port')
  check(load);check(setup);check(latch)
  const jobs=words.map(unpack),W=Array.from({length:w},()=>({pc:0,gap:0,slots:Array(6).fill(0)}))
  const grants=Array.from({length:w*jobs.length},(_,i)=>-1)
  if(early.length>grants.length)throw Error('too many locations')
  for(let i=0;i<grants.length;i++){
    const p=check(early[i]??i,grants.length-1)
    if(grants[p]!==-1)throw Error('duplicate grant')
    grants[p]=i
  }
  let tick=0
  const issued=[]
  for(const grant of grants){
    const id=grant%w,state=W[id],s=state.slots,pc=state.pc++
    if(pc!==Math.floor(grant/w))throw Error('out of order')
    const j=jobs[pc]
    let ready=state.gap
    for(let bit=0;bit<6;bit++)if(j.mask&(1<<bit))ready=Math.max(ready,s[bit])
    tick=Math.max(tick,ready)
    issued.push({tick,id,pc,ready})
    state.gap=tick+j.gap
    if(j.write!==null)s[j.write]=Math.max(s[j.write],tick+(j.global?load:setup))
    if(j.read!==null)s[j.read]=Math.max(s[j.read],tick+latch)
    tick++
  }
  return {tick,issued,idle:tick-issued.length}
}

export function explore(input,mode,w,load,setup,latch){
  const program=input[mode],need=conditions(program),args=[program,w,load,setup,latch]
  const cyclic=follow(...args),staggered=follow(...args,input[w]||[]),first=simulate(...args)
  const n=program.length*w
  const floor=Math.max(n,mode==='reuse'?96+31*w:167+17*w)
  const cycleFits=w>=requiredWarps(need,load,setup,latch)
  const theorem=w>=4&&load<=w*need.load&&setup<=(w<7?Math.min(w*need.setup,8):w*need.setup)&&latch<=w*need.latch
  if(cycleFits!==(cyclic.idle===0)||theorem&&staggered.idle!==0||Math.min(staggered.tick,cyclic.tick,first.tick)<floor)
    throw Error('certificate check failed')
  return {cyclic,staggered,first,n,floor,cycleFits,theorem}
}
