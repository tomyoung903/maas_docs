// Browser and Node.js. No external libraries. All time inputs here are virtual.
// A second capacity is certified up to the first different memory completion.
// The original instruction order may be invalid beyond that point.
export const C=132644864, rawSHA='69284213cf6c4df5115b5552ef756a8866b7c58879dbf334a423e76a00689b52'
export const victimSHA='7eec282f653de32dc65ca18a0cb23ac1c8e001f782c2f98582ce255e11ff9108'
const sizes=[512,64,256,512],khz=2032000,rate=3996000*2*(7680/8)
export const names=['array','sequence length','page table','local stack']
const must=(ok,why)=>{if(!ok)throw Error(why)}
export async function sha(bytes){
  return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),x=>x.toString(16).padStart(2,'0')).join('')
}
export async function unpack(bytes) {
  must(bytes.byteLength===3152144 && await sha(bytes)===rawSHA,'Unexpected instruction trace')
  const raw=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength)
  const words=Uint32Array.from({length:bytes.byteLength/4},(_,i)=>raw.getUint32(i*4,true))
  const [magic,cap,g,n,keys,steps,ticks,ns]=words
  must(magic===0x31414c4d && cap===C && n+5*g+8===words.length,'Invalid packet header')
  const starts=new Uint32Array(g+1),offsets=new Uint32Array(g+1)
  let i=8,k=0,prev=-1,at=-1
  for(let j=0;j<g;j++){
    const id=words[i],t=words[i+1],end=words[i+2],due=words[i+3],count=words[i+4]
    must(id>prev && id<steps && at<=t && t<end && end<=due && due<=ticks && count>0,'Invalid grant')
    offsets[j]=i;starts[j]=k;prev=id;at=t
    k+=count;i+=count+5
  }
  starts[g]=k;offsets[g]=i
  must(i===words.length && k===n,'Truncated packets')
  return {words,g,n,keys,steps,ticks,ns,starts,offsets}
}
// The list contains all and only resident keys. Zero is the null link.
// Always allocate a complete packet. Only fully written dirty victims can leave.
export function replay(tape,capacity=C,base=null,retain=false){
  const {words,g,n,keys,ticks}=tape
  must(Number.isSafeInteger(capacity)&&capacity>=512 && capacity<=2**33,'Enter a whole number from 512 to 8,589,934,592 bytes.')
  if(base)must(base.valid && base.counts && base.capacity===C,'Reference replay required')
  const N=keys+1,next=new Int32Array(N),prev=new Int32Array(N),length=new Uint16Array(N),ready=new Uint32Array(N),dirty=new Uint8Array(N)
  const counts=retain?new Uint8Array(n):null
  const usedByGrant=retain?new Uint32Array(g):null,writeByGrant=retain?new Uint32Array(g):null
  const readsByGrant=retain?new Uint32Array(g):null,evictByGrant=retain?new Uint32Array(g):null
  let credit=0,read=0,stack=0,write=0,hit=0,allocated=0,pending=0,resident=0,used=0
  let evictions=0,oldest=0,newest=0,limit=Infinity,lo=0,lastLo=-1,lastHi=-1
  let i=8,k=0,group=0,first=null,change=null,fault=null
  function reserve(now,bytes){
    credit=Math.max(credit,now*rate)+bytes*khz
    const numerator=credit+rate-1
    must(Number.isSafeInteger(numerator) && numerator<2**52,'Credit overflow')
    return Math.floor(numerator/rate)
  }
  events:for(;group<g;group++){
    const event=words[i++],t=words[i++],service=words[i++],due=words[i++],count=words[i++]
    let done=service
    for(let j=0;j<count;j++){
      const a=words[i++],key=a>>>10,mask=(a>>>2)&255,tag=a&3,size=sizes[tag]
      must(key>0 && key<=keys,'Invalid packet identity')
      let countOut=0,oldDirty=0,dueAt=0,removed=0
      const start=used
      if(length[key]){
        must(size===length[key],'Packet size changed')
        oldDirty=dirty[key];dueAt=ready[key]
        if(!mask && oldDirty!==0 && oldDirty!==255){
          fault={event,k,group,why:'read of a partly written packet'};break events
        }
        const l=prev[key],r=next[key]
        if(l)next[l]=r;else oldest=r
        if(r)prev[r]=l;else newest=l
        hit+=size
        if(dueAt>t)pending+=size
      }else{
        while(used+size>capacity){
          const x=oldest,d=length[x]
          must(x>0 && d>0 && d<=used,'Bad eviction list')
          if(dirty[x]){
            if(dirty[x]!==255){fault={event,k,group,why:'eviction of a partly written packet'};break events}
            done=Math.max(done,reserve(Math.max(t,ready[x]),d))
            write+=d;removed+=d
          }
          if(used+size<limit){limit=used+size;lastHi=k}
          oldest=next[x]
          if(oldest)prev[oldest]=0;else newest=0
          length[x]=0;used-=d;resident--;evictions++;countOut++
        }
        if(!mask){
          dueAt=reserve(t,size);read+=size
          if(tag===3)stack+=size
        }
        used+=size;resident++;length[key]=size
        if(used>lo){lo=used;lastLo=k}
      }
      done=Math.max(done,dueAt)
      if(mask){if(!oldDirty)allocated+=size;dueAt=Math.max(dueAt,service)}
      dirty[key]=oldDirty|mask;ready[key]=dueAt
      prev[key]=newest;next[key]=0
      if(newest)next[newest]=key;else oldest=key
      newest=key
      if(retain){must(countOut<256,'Too many victims');counts[k]=countOut}
      if(base && !first && base.counts[k]!==countOut){
        first={k,event,group,tag,size,start,used,reference:base.counts[k],actual:countOut,removed}
      }
      k++
    }
    if(retain){
      usedByGrant[group]=used;writeByGrant[group]=write;readsByGrant[group]=read;evictByGrant[group]=evictions
    }
    if(done!==due){
      change={event,t,due,done,k,group}
      break
    }
  }
  const valid=!fault && !change && group===g
  if(valid){
    let total=0,remaining=0,entries=0
    for(let x=oldest;x;x=next[x]){
      must(entries++<keys && length[x]>0,'Final list inconsistent')
      if(dirty[x]!==0 && dirty[x]!==255){fault={event:tape.steps,k,group,why:'unfinished write at kernel exit'};break}
      if(dirty[x])remaining+=length[x]
      total+=length[x]
    }
    if(!fault)must(total===used && entries===resident && allocated===write+remaining && credit<=ticks*rate,'Final balance')
  }
  return {valid:valid&&!fault,capacity,k,group,lo,limit,lastLo,lastHi,first,change,fault,credit,
    evictions,read,stack,write,hit,allocated,pending,resident,used,counts,usedByGrant,writeByGrant,readsByGrant,evictByGrant}
}
export async function reference(tape){
  const v=replay(tape,C,null,true)
  must(v.valid && v.k===600023 && v.read===153634880 && v.write===274432 && v.hit===151088000 &&
       v.resident===259083 && v.used===C && v.allocated===2416640 && v.pending===1600 &&
       v.stack===272384 && v.evictions===45722 && v.lo===C && v.limit===C+64 &&
       v.lastLo===484106 && v.lastHi===484050 && await sha(v.counts)===victimSHA,'Reference trace mismatch')
  return v
}
