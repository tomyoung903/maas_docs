/* Four independent partitions per SM, one resident CTA, a shared memory port.
   Time is in integer issue ticks. The two service queues retain exact fractional
   ticks. No wall times, labels, residuals or kernel-specific coefficients enter. */
export const D=1077046875, L2=48719232, H=146050000
export const nanos=t=>Math.ceil(t*125/254)
const units=['float','integer','uniform','convert','special','exchange','control','unused','memory','joined','ex','rc','sq']
function check(g,s){if(!g)throw Error(s)}
const integer=(x,a,b)=>Number.isSafeInteger(x)&&x>=a&&x<=b
function count(n){check(integer(n,1,148),'One to 148 blocks required')}
export function compile(src,rule){
  let reads=0
  const q=src.path.map(([u,type,h,c,tag],i)=>{
    const [name,work,delay]=tag?rule[tag-1]:[units[u],h,h]
    const unit=units.indexOf(name),parents=src.parents[i]
    check(unit>=0&&integer(c,0,131071)&&integer(work,1,16)&&integer(delay,1,42),'Bad instruction')
    check(parents.every(a=>integer(a,0,i-1)),'Bad producer index')
    const wr=(c>>>5)&7,rd=(c>>>8)&7
    check(wr!==6&&rd!==6&&integer(type,0,3)&&(unit===8)===(type===1||type===2),'Bad fields')
    check((i===src.path.length-1)===(type===3)&&(i===src.path.length-2)===(type===2),'Expected store, exit')
    check(unit!==8||(work===4&&delay===4),'Bad memory occupancy')
    return {unit,type,work,delay,parents,wr,rd,wait:c>>>11,gap:Math.max(1,c&15),index:type===1?reads++:-1}
  })
  check(reads===src.arity&&integer(reads,1,3),'Bad read count')
  return {q,reads}
}

/* Packet service is replayed in chronological order after resolving the local
   clocks. Reject the entire reconstruction if a read would miss its chosen
   response time, a source would be late, or the credit assumption fails. */
export function sm(program,readPolicy,smId=0,trace=false){
  const {q,reads}=program, pack=[], store=[], events=[]
  const slots=Array.from({length:4},(_,w)=>({next:w,age:w,pc:0,gate:[0,0,0,0,0,0],unit:Array(13).fill(0),ends:[]}))
  let mem=0,last=0,drain=0,first=Infinity,previous=0,peak=0,out=[]
  for(let j=0;j<4*q.length;++j){
    let best=Infinity,age=Infinity,lane=4
    for(let w=0;w<4;w++){
      const a=slots[w],op=q[a.pc]
      if(!op)continue
      const at=Math.max(a.next,op.unit===8?mem:a.unit[op.unit])
      if(at<best||(at===best&&a.age<age)){best=at;age=a.age;lane=w}
    }
    const a=slots[lane],op=q[a.pc],t=best
    check(previous<=t,'Local time regressed')
    previous=t
    const occupied=t+op.work
    let ready=t+op.delay
    if(op.unit===8){
      mem=occupied
      let miss=true
      if(op.type===1){
        const r=readPolicy(smId,lane,op.index)
        check(integer(r.delay,294,434)&&typeof r.miss==='boolean','Bad read choice')
        miss=r.miss
        ready=t+r.delay
        out=out.filter(d=>d>t)
        out.push(ready)
        peak=Math.max(peak,16*out.length)
        check(peak<=347,'Credit overflow')
        last=t;first=Math.min(first,t)
      }else store.push(t)
      pack.push({at:t,age,lane,smId,ready,miss,read:op.type===1})
    }else a.unit[op.unit]=occupied
    if(op.wr<6)a.gate[op.wr]=Math.max(a.gate[op.wr],ready)
    if(op.rd<6)a.gate[op.rd]=Math.max(a.gate[op.rd],occupied)
    if(trace)events.push({at:t,lane,pc:a.pc,unit:units[op.unit],ready,type:op.type})
    a.ends.push(ready)
    a.next=t+op.gap;a.age=t+1
    drain=Math.max(drain,ready)
    const n=q[++a.pc]
    if(n){
      for(let k=0;k<6;k++)if((n.wait>>>k)&1)a.next=Math.max(a.next,a.gate[k])
      for(const p of n.parents)check(a.ends[p]<=a.next,'RAW dependency not covered')
    }
  }
  check(store.length===4&&pack.length===4*reads+4&&drain>=store[3]+4,'Unexpected local drain')
  return {drain,store,pack,peak,first,last,previous,events}
}
const identical=new WeakSet()
export function uniform(a,b=a,miss=true){
  const fn=(s,w,i)=>({delay:i?b:a,miss})
  identical.add(fn)
  return fn
}
export function randomChoices(seed,mode='free'){
  check(integer(seed,0,4294967295)&&['free','edges','routes','checker'].includes(mode),'Bad pattern')
  return (s,w,i)=>{
    let x=(seed^Math.imul(1+((s*4+w)*3+i),0x9e3779b1))>>>0
    x=Math.imul(x^(x>>>16),0x7feb352d)
    x=Math.imul(x^(x>>>15),0x846ca68b)
    x=(x^(x>>>16))>>>0
    const miss=mode==='checker'?!!((s+w+i+seed)%2):!!(x&1)
    const d=mode==='free'?((x>>>1)%141):mode==='edges'?((x&2)?140:0):miss?140:0
    return {delay:294+d,miss}
  }
}

export const start=s=>Math.floor(s/4)
export function simulate(program,n,policy,options={}){
  count(n)
  check(!options.constant||identical.has(policy),'Shortcut requires uniform()')
  const packet=[],blocks=[]
  let local=0,peak=0,lastIssue=0,first=Infinity,last=0,hold=0,reads=0,stores=0
  let common
  for(let i=0;i<n;i++){
    const b=options.constant&&common?common:sm(program,policy,i,i===options.trace)
    if(options.constant)common=b
    const base=start(i)
    const x={...b,id:i,base,done:b.drain+base}
    blocks.push(x)
    peak=Math.max(peak,b.peak)
    local=Math.max(local,x.done)
    lastIssue=Math.max(lastIssue,b.previous+base)
    first=Math.min(first,b.first+base)
    last=Math.max(last,b.last+base)
    for(const p of b.pack){
      packet.push({...p,smId:i,at:p.at+base,age:p.age+base,ready:p.ready+base})
      if(p.read){reads++;hold+=16*(p.ready-p.at)}
      else stores++
    }
  }
  const sign=options.reverse?-1:1
  packet.sort((a,b)=>a.at-b.at||sign*(a.age-b.age||a.smId-b.smId||a.lane-b.lane))
  let l=0,h=0,wait=0,slack=Infinity,through=0,firstStore=Infinity
  for(const p of packet){
    l=Math.max(l,p.at*D)+L2
    if(p.miss)h=Math.max(h,l)+H
    const end=p.miss?h:l,due=Math.ceil(end/D)
    check(Number.isSafeInteger(end),'Inexact queue time')
    p.served=due
    if(p.read){
      check(due<=p.ready,'Response floor missed')
      slack=Math.min(slack,p.ready-due)
      wait+=due-p.at
      through+=Number(p.miss)
    }else{
      firstStore=Math.min(firstStore,p.at)
      const b=blocks[p.smId]
      b.done=Math.max(b.done,due)
      p.ready=Math.max(p.ready,due)
    }
  }
  const tick=Math.max(...blocks.map(b=>b.done)),retire=Math.min(...blocks.map(b=>b.done))
  check(last<firstStore&&tick===Math.max(local,Math.ceil(h/D)),'Read and store phases collided')
  return {tick,nanos:nanos(tick),local,bus:Math.ceil(h/D),firstStore,slack,through,packet,blocks,
    counters:[tick,4*n*program.q.length,reads,stores,n,0,retire,lastIssue,first,last,peak,h,l,null,hold,wait]}
}

export function clock(stores,n){
  count(n)
  const [a,b,c,d]=stores
  check(stores.length===4&&[[4,8,12],[12,16,20],[8,16,20],[8,12,16]].some(
    ([u,v,w])=>b===a+u&&c===a+v&&d===a+w),'Clock reduction requires an endpoint profile')
  const at=b-a,after=3*n+Math.max(0,n-4*at)
  const local=d+4+start(n-1)
  const bus=b+Math.ceil((L2+H*after)/D)
  return {tick:Math.max(local,bus),local,bus,at,after}
}
export function endpoints(p,n){
  return [294,434].map(d=>{
    const b=sm(p,uniform(d,d,d===434))
    return {...clock(b.store,n),store:b.store}
  })
}
export function gridReference(stores,n){
  count(n)
  const at=[]
  for(let i=0;i<n;i++)for(const t of stores) at.push(t+start(i))
  at.sort((a,b)=>a-b)
  const final=at.at(-1)+4
  let l=0,h=0,top=final
  const demand=new Map()
  for(let i=0;i<at.length;i++){
    const t=at[i]
    l=Math.max(l,t*D)+L2;h=Math.max(l,h)+H
    if(i!==0&&at[i-1]===t)continue
    const when=t-stores[0]
    const cost=t+Math.ceil((L2+(at.length-i)*H)/D)
    demand.set(when,cost)
    top=Math.max(top,cost)
  }
  check(Math.max(final,Math.ceil(h/D))===top,'Suffix criterion failed')
  return {tick:top,final,demand}
}
