// A reproducible routing hypothesis. No launch identification, per-shape
// costs, device samples, or trace of the ordering chosen by another clock.
import {decodeFeed,runFeed,opcodes} from './dispatch.mjs'
const require=(ok,why)=>{if(!ok)throw Error('Route: '+why)}
const natural=x=>Number.isSafeInteger(x)&&x>=0
export const objects=['KV','Lengths','Log-sum-exp','Output','Query','RoPE','Page table','Local frame']
export const tags=1036288, scale=239760, word=2032
export const primary=Object.freeze({ways:240,pattern:2,salt:0,capacity:tags,omit:0})
export function shape(b,t){
  require(Number.isInteger(b)&&b%2===0&&b>=2&&b<=74,'batch must be even, 2 through 74')
  require(Number.isInteger(t)&&t>=1&&t<=8192,'length must be 1 through 8192')
  return Math.ceil(t/128)
}
export const asset=q=>'tile-'+String(q).padStart(2,'0')+'.bin'
export async function digest(u){
  const bytes=new Uint8Array(await globalThis.crypto.subtle.digest('SHA-256',u))
  return Array.from(bytes,x=>x.toString(16).padStart(2,'0')).join('')
}
// Build the eight relative address spaces and untimed instructions.
export function decodeTile(z,b,t){
  const q=shape(b,t),u=Math.ceil(t/256)
  require(z.version===1&&z.q===q&&z.warps.length===16&&z.wire.length===16,'bad template')
  const stride=[294912*u,4,512,131072,131072,16384,16*u,36864]
  require(z.stride.length===8&&stride.every((x,i)=>x===z.stride[i]),'strides')
  const routes=new Map(),chunks=z.chunks,warps=z.warps
  const rows=z.code.map(r=>{
    require(r.length===11&&r.every(natural),'instruction')
    const [pc,unit,work,ctrl,k,x,y,local,global,type,cost]=r
    if(type){
      const key=pc*16385+local, prior=routes.get(key)
      if(prior)require(prior[2]===type&&prior[3]===cost,'conflicting layout')
      else routes.set(key,[pc,local,type,cost])
    }
    return [pc,unit,work,ctrl,opcodes[k],x,y,local,global]
  })
  const source='D [148,2032000,7680,3996000,2250000000000000,'+b+']\n'+JSON.stringify({rows,chunks,warps})
  const program=decodeFeed(source,[...routes.values()])
  const patterns=z.patterns.map(a=>{
    const [obj,write,...locations]=a
    require(a.every(natural)&&obj<8&&write<=1&&(!write||[2,3,7].includes(obj)),'object')
    require(locations.length>0&&locations.length<=32&&locations[0]<256,'sector count')
    require(stride[obj]%32===0||locations.length===1,'subsector stride')
    let prev=-1
    for(const p of locations){
      require(p<2**32&&(p>>>8)>prev&&(p&255),'sector order')
      prev=p>>>8
      for(let k=0;k<8;k++){
        const m=(p&255)<<((k*stride[obj]/4)&7)
        require(m<=255||m%256===0,'crossing sector')
      }
    }
    return {obj,write,vec:Uint32Array.from(locations)}
  })
  const wire=z.wire.map((list,j)=>{
    require(list.length%3===0,'requests')
    const prev=Array(8).fill(0),out=[]
    let slot=0
    for(let i=0;i<list.length;i+=3){
      const pc=list[i],key=list[i+1],inc=list[i+2]
      require(natural(pc)&&natural(key)&&key<patterns.length&&Number.isSafeInteger(inc),'request id')
      const {obj,write,vec}=patterns[key]
      const first=prev[obj]+=inc
      const last=vec[vec.length-1],extent=8*(first+(last>>>8))+32-Math.clz32(last&255)
      require(natural(first)&&extent<=stride[obj]/4,'sector address')
      const path=program.paths[j]
      while(slot<path.length&&!program.items[path[slot]].external)slot++
      require(slot<path.length,'extra requests')
      const row=program.items[path[slot++]]
      require(row.pc===pc&&row.external===32*vec.length,'operand volume')
      out.push({obj,write,pc,first,vec})
    }
    const path=program.paths[j]
    while(slot<path.length)require(!program.items[path[slot++]].external,'missing request')
    return out
  })
  return {program,stride,wire,b,t,q}
}
// Canonical round trip to the same text input read by both native implementations.
export function canonical(z,b){
  const out=[b+' '+z.code.length]
  for(const r of z.code)out.push(r.join(' '))
  out.push(String(z.chunks.length))
  for(const ps of [z.chunks,z.warps])for(const a of ps)out.push(a.length+' '+a.join(' '))
  out.push('H '+b+' '+z.stride.join(' '))
  z.wire.forEach((list,j)=>{
    out.push('W '+j+' '+list.length/3)
    const last=Array(8).fill(0)
    for(let i=0;i<list.length;i+=3){
      const [obj,w,...v]=z.patterns[list[i+1]]
      const a=last[obj]+=list[i+2]
      out.push([list[i],obj,w,v.length,...v.map(k=>k+256*a)].join(' '))
    }
  })
  return new TextEncoder().encode(out.join('\n')+'\n')
}
const bit32=4294967296
// JavaScript's integer XOR discards the high word. Retain it in the
// modulus, since the upper 6 bits survive this particular address fold.
export function channel(x,pattern,ways){
  if(pattern===1)return Math.floor(x/4)%ways
  if(pattern===0)return x%ways
  const high=Math.floor(x/bit32)
  const low=(x^Math.floor(x/256)^Math.floor(x/65536)^Math.floor(x/16777216)^high)>>>0
  return (high*bit32+low)%ways
}
export const rules = Object.freeze(Array.from({length:24},(_,k)=>''+Math.floor(k/12)+(Math.floor(k/4)%3)+((k>>1)&1)+(k&1)).concat(['2210','2211','3210','3211','4210','4211']))
export function makePath(input,rule='1210',mask=15){
  require(Number.isInteger(mask)&&mask>=0&&mask<16,'address group mask')
  require(rules.includes(rule),'unknown rule')
  const [inputs,frame,shared,merge]=Array.from(rule,Number)
  const options={}
  const {ways,pattern,salt,capacity,omit}={...primary,...options}
  require([1,240,256].includes(ways)&&[0,1,2].includes(pattern)&&[0,1].includes(salt),'mapping')
  require(natural(capacity)&&capacity<=tags&&natural(omit)&&omit<65536,'memory options')
  const {stride,wire,b}=input
  let lines=0
  const start=stride.map(s=>{
    const p=lines*4
    lines+=Math.ceil(s*b/128)
    return p
  })
  // The target always uses the original tag space. Disjoint inputs in
  // the precursor are assigned a different tag space, at the same lanes.
  const bits=[2,4,8,8,1,1,4,0]
  const before=start.map((v,i)=>v+(bits[i]&&!(bits[i]&mask)?4*lines:0))
  const bases=stride.map((_,i)=>(i===7?2**36:salt?(1024-i)*bit32+0x60000100+256*((37*i)%127):(i+1)*bit32+0x10000000)/32)
  // An explicit tag-to-slot map lets the largest shape run in bounded memory.
  // Slot zero denotes an absent line. Ready time zero denotes an invalid sector.
  const allocated=mask===15?lines:2*lines
  const cap=Math.min(capacity,allocated)
  const lookup=new Uint32Array(cap?allocated:0),tag=new Uint32Array(cap+1)
  const ready=new Uint32Array((cap+1)*4)
  const older=new Uint32Array(cap+1),newer=new Uint32Array(cap+1)
  const free=new Float64Array(ways),commands=new Uint32Array(ways)
  const cursor=new Uint32Array(16)
  const marks=new Uint8Array(4096),owner=new Uint8Array(4096),stack=new Uint8Array(1152)
  let newest=0,oldest=0,used=0,origin=0,stats=null
  function touch(line){
    let id=lookup[line]
    if(id){
      if(id===newest)return id
      const prev=newer[id],next=older[id]
      older[prev]=next
      if(next)newer[next]=prev
      else oldest=prev
    }else{
      if(used===cap){
        id=oldest
        lookup[tag[id]]=0
        oldest=newer[id]
        if(oldest)older[oldest]=0
        else newest=0
        const j=id*4
        ready[j]=ready[j+1]=ready[j+2]=ready[j+3]=0
        stats.evict++
      }else id=++used
      tag[id]=line
      lookup[line]=id
    }
    newer[id]=0
    older[id]=newest
    if(newest)newer[newest]=id
    else oldest=id
    newest=id
    return id
  }
  function reset(){
    stack.fill(0);marks.fill(0);owner.fill(0);cursor.fill(0);free.fill(0);commands.fill(0)
    stats={entry:used,hit:0,held:0,miss:0,writes:0,partial:0,evict:0,revoke:0,requests:0,
           privateReads:0,privateWrites:0,privateInst:0,fullStores:0,fused:0,chargedMiss:0,
           raisedMiss:0,hiddenMiss:0,lagSum:0,sharedLoads:0,omitted:0,sumWait:0,traffic:Array(8).fill(0)}
  }
  function serve(j,pc,t,bytes){
    const req=wire[j][cursor[j]++]
    require(req&&req.pc===pc&&req.vec.length*32===bytes,'memory order')
    const {obj,vec,write,first}=req
    const step=stride[obj]/4,base=bases[obj],begin=(origin?start:before)[obj]
    const skip=(omit>>>(obj+8*write))&1
    const now=t*scale
    stats.requests++
    let done=t
    if(obj===7&&frame===2){
      require(vec.length===4,'private request')
      for(const p of vec){
        const s=first+(p>>>8)
        require((p&255)===255&&stack[s]===(write?0:j+1),'private sector ownership')
        stack[s]=j+1
      }
      stats.privateInst++
      if(write)stats.privateWrites+=b*vec.length
      else{stats.privateReads+=b*vec.length;done+=47}
      stats.sumWait+=done-t
      return done
    }
    if(merge&&obj===3){
      require(write&&vec.length===32,'partial output')
      for(const p of vec){
        const mask=p&255,s=first+(p>>>8)
        require(!(mask&(mask-1))&&!(marks[s]&mask)&&(!marks[s]||owner[s]===j),'word ownership')
        marks[s]|=mask;owner[s]=j
      }
    }
    const policy=obj===7?Number(frame===1):inputs
    const hit=policy?(policy===3?434:294):0
    const fill=policy?(policy===2?294:434):0
    for(let z=0;z<b;z++){
      const words=z*step,shift=words&7,off=(words>>>3)+first
      for(let h=0;h<vec.length;h++){
        const p=vec[h],mask=(p&255)<<shift
        const relative=off+(p>>>8)+(mask>255)
        const address=begin+relative,line=address>>>2,k=address&3
        let idx=0
        if(write){
          if(merge&&obj===3){
            if(marks[first+(p>>>8)]<255){stats.fused++;continue}
            stats.fullStores++
          }
          stats.writes++
          if(!(merge&&obj===3)&&mask!==255&&mask!==65280)stats.partial++
          if(cap&&lookup[line]){
            idx=lookup[line]*4+k
            if(ready[idx]){ready[idx]=0;stats.revoke++}
          }
        }else{
          if(cap){
            idx=touch(line)*4+k
            const when=ready[idx]
            if(when){
              if(when>origin+t+1){stats.held++;done=Math.max(done,when-origin-1)}
              else stats.hit++
              if(hit)done=Math.max(done,t+hit)
              continue
            }
          }
          stats.miss++
        }
        if(skip){
          stats.omitted++
          if(cap&&!write)ready[idx]=origin+t+1
          continue
        }
        stats.traffic[obj]++
        const lane=channel(base+relative,pattern,ways)
        commands[lane]++
        const end=free[lane]=Math.max(now,free[lane])+word*ways
        let at=Math.ceil(end/scale)
        if(!write&&fill){
          const originTick=policy===4?Math.ceil((end-word*ways)/scale):t
          const raised=Math.max(at,originTick+fill)
          stats.chargedMiss++
          if(raised>at)stats.raisedMiss++
          else stats.hiddenMiss++
          stats.lagSum+=raised-at
          at=raised
        }
        done=Math.max(done,at)
        if(cap&&!write)ready[idx]=origin+at+1
      }
    }
    stats.sumWait+=done-t
    return done
  }
  function close(ticks,volume){
    require(wire.every((w,j)=>w.length===cursor[j]),'incomplete stream')
    const total=commands.reduce((a,b)=>a+b,0)
    require(total+stats.omitted===stats.miss+stats.writes&&
      (stats.held+stats.hit+stats.miss+stats.writes+stats.fused+stats.privateReads+stats.privateWrites)*32===volume,'conservation')
    require(used<=cap&&free.every(x=>Number.isSafeInteger(x)&&x<=ticks*scale),'unfinished service')
    if(merge)require(marks.every(m=>m===255)&&stats.fullStores===b*4096&&stats.fused===7*stats.fullStores,"incomplete grouping")
    origin+=ticks
    require(origin<1000000000,'clock limit')
    return {...stats,exit:used,maxTraffic:Math.max(...commands)}
  }
  return {reset,serve,close,shared,sharedRead(){stats.sharedLoads++}}
}
export function run(input,network,trace=null,lock=null){
  network.reset()
  const r=runFeed(input.program,true,true,'together',trace,lock,network)
  const [ticks,ns,issues,volume,polls,matrices,tensor,ops]=r.head
  const info=network.close(ticks,volume)
  return {ticks,ns,issues,volume,polls,matrices,tensor,ops,sm0:r.requests[0],sm1:r.requests[1],
    read:r.readTicks,math:r.coreTicks,waits:r.blocks,waiting:r.stall,...info}
}
