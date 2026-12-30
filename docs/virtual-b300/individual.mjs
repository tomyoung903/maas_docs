// Four unmeasured programs. A clock-by-clock arbiter independent of the
// event queues in Rolling.lean, Individual.lean and split_return.cpp.
// A group can either wait for a common result or use one delivery per SM.
import {parseMachine} from './chip.mjs?v=61'
import {programs as norms} from './writes.mjs'
const demand=(ok,label)=>{if(!ok)throw Error(label)}
export function read(mult,norm){
  const pairs=parseMachine(mult)
  demand(pairs.length===2&&pairs.every((v,i)=>v.grid===[256,4096][i]&&v.w===4&&v.programs.length===1&&v.programs[0].length===58),'multiplication path')
  const all=[...pairs,...norms(norm)]
  for(const p of all){
    demand(p.clock===2032000&&p.rate===7672320000,'clock or bandwidth')
    for(const path of p.programs){
      demand(path.at(-1).op==='exit','missing exit')
      for(const o of path)demand(['alu','barrier','load','store','shared','exit'].includes(o.op),'unexpected async op')
    }
  }
  return all
}

export function run(p,lag=0,posted=false,grouped=false,mask=0){
  demand(Number.isInteger(lag)&&lag>=0&&lag<8192&&Number.isInteger(mask)&&mask>=0&&mask<128,'settings')
  const {waves,w,clock,rate}=p,norm=w!==4
  grouped=norm&&grouped
  posted=!norm&&posted
  const programs=norm?p.programs.map(path=>{
    let i=0
    return path.map(o=>o.op!=='store'||((128|mask)>>(i++%8)&1)?o:{...o,external:false})
  }):p.programs
  const start=[0,0,0],end=[0,0,0],normalGrants=[]
  const waveSize=wave=>wave.reduce((n,g)=>n+g.copies*g.ids.length/w,0)
  const cutoff=waves.length>1?waveSize(waves[1]):0
  let lastIssue=0,drain=0,local=0,firstStore=-1,lastRead=0,priorBytes=0,priorCredit=0,late=0,ops=0,prefix=0,prefixOps=0
  let initial=0,total=0,grants=0,bytes=0,bars=0,link=0,finish=0,reused=0
  let first=0,closed=0,opened=0,next=0,firstSM=-1
  const sms=[],traffic=[]
  for(const wave of waves)for(const {copies,ids} of wave)total+=(grouped?1:copies)*ids.length/w
  for(const {copies,ids} of waves[0])for(let r=0;r<(grouped?1:copies);r++){
    const n=ids.length/w
    const s={copies:grouped?copies:1,id:sms.length,loads:n,left:n,resources:new Int32Array(37),slots:[],warps:[],
      ordinary:[null,null,null,null],memory:[null,null,null,null]}
    for(let b=0;b<n;b++)s.slots.push({slot:b,wave:0,first:0,begin:0,end:0,left:w,at:0,fresh:false,live:true})
    for(let j=0;j<ids.length;j++)s.warps.push({
      core:s,base:s.slots[Math.floor(j/w)],j,prev:0,pc:0,path:programs[ids[j]],port:j%4,
      age:0,blocked:false,ready:0,signals:new Int32Array(6)})
    initial+=n
    sms.push(s)
  }
  const older=(a,b)=>!b||a.age<b.age||(a.age===b.age&&a.j<b.j)
  function issue(x,t){
    const {core,base,path,port,signals}=x,o=path[x.pc++]
    const unit=o.bytes?32:o.p===8?33+port:8*port+o.p
    demand(core.resources[unit]<=t&&!x.blocked&&base.live,'invalid grant')
    let done=t+o.work
    core.resources[unit]=done
    if(firstStore<0&&o.op==='store'){
      firstStore=t;priorBytes=bytes;priorCredit=link
      prefix=grants;prefixOps=ops
      // Ordinary grants are independent of the link. Recover their exact
      // rank only once, at the first store of the entire launch.
      for(const n of normalGrants)if(n.prev>x.age||(n.prev===x.age&&
          (n.core.id>core.id||(n.core.id===core.id&&n.j>x.j)))){
        prefix-=n.core.copies;prefixOps--
      }
    }
    if(firstStore<0&&!o.bytes){x.prev=x.age;normalGrants.push(x)}
    lastIssue=t;grants+=core.copies;ops++
    if(!base.first)base.first=t+1
    if(base.fresh&&!next){next=t;firstSM=core.id}
    if(o.external){
      bytes+=o.bytes*core.copies
      if(o.bytes){
        link=Math.max(link,t*rate)+clock*o.bytes*core.copies
        demand(Number.isSafeInteger(link),'link overflow')
        done=Math.max(done,Math.ceil(link/rate))
      }
    }
    if(o.op==='load'){
      lastRead=t
      if(firstStore>=0)late+=core.copies
      done+=lag
    }
    drain=Math.max(drain,done)
    end[base.wave]=Math.max(end[base.wave],done)
    const release=o.op==='store'?t+o.work:done
    local=Math.max(local,release)
    if(o.read<6)signals[o.read]=Math.max(signals[o.read],t+o.work)
    if(o.write<6)signals[o.write]=Math.max(signals[o.write],done)
    base.end=Math.max(base.end,posted?release:done)
    x.age=t+1
    x.ready=t+o.gap
    if(x.pc<path.length){
      let bits=path[x.pc].mask
      for(let h=0;bits;h++,bits>>=1)if(bits&1)x.ready=Math.max(x.ready,signals[h])
    }else base.left--
    if(o.op==='barrier'){
      x.blocked=true;bars++
      if(++base.at===w){
        for(let j=0;j<w;j++){
          const other=core.warps[base.slot*w+j]
          demand(other.blocked,'barrier missing participant')
          other.blocked=false
          other.ready=Math.max(t+1,other.ready)
        }
        base.at=0
      }
    }
  }
  for(let t=0;;t++){
    demand(t<1000000,'simulation limit')
    traffic.length=0;normalGrants.length=0
    for(const s of sms){
      if(!s.left)continue
      for(const b of s.slots){
        if(!b.live||b.left||b.end>t)continue
        demand(!b.at&&b.end===t&&b.first>0,'premature release')
        if(!first)first=t
        if(!b.fresh)closed=t
        finish++
        if(initial+reused===total){b.live=false;s.left--;continue}
        b.wave=reused<cutoff?1:2
        if(!start[b.wave])start[b.wave]=t
        reused++;opened=t;s.loads++
        b.fresh=true;b.first=0;b.begin=t;b.end=0;b.left=w
        for(let k=0;k<w;k++){
          const x=s.warps[w*b.slot+k]
          demand(x.pc===x.path.length&&!x.blocked,'warp still executing')
          x.pc=0;x.age=x.ready=t;x.signals.fill(0)
        }
      }
      if(!s.left)continue
      // A port has at most one grant. Among its ready instructions choose
      // one ordinary and one memory candidate, then resolve the shared pipe.
      const normal=s.ordinary,mem=s.memory
      normal.fill(null);mem.fill(null)
      for(const x of s.warps){
        if(x.pc===x.path.length||x.ready>t||x.blocked)continue
        const h=x.port,o=x.path[x.pc],unit=o.bytes?32:o.p===8?33+h:8*h+o.p
        if(s.resources[unit]>t)continue
        const list=o.bytes?mem:normal
        if(older(x,list[h]))list[h]=x
      }
      let request=null
      for(let k=0;k<4;k++){
        const x=mem[k]
        if(x&&older(x,normal[k])&&older(x,request))request=x
      }
      for(let k=0;k<4;k++)if(normal[k]&&k!==request?.port)issue(normal[k],t)
      if(request)traffic.push(request)
    }
    traffic.sort((a,b)=>a.age-b.age||a.core.id-b.core.id)
    for(const x of traffic)issue(x,t)
    if(finish===total){
      const service=Math.ceil(link/rate)
      demand(firstStore>=0&&Math.max(local,service)===drain&&drain>=t,'unresolved transfer')
      if(norm){
        const missing=mask===0?p.grid*4096:0
        const floor=Math.ceil((Math.max(firstStore*rate,priorCredit)+clock*(bytes-priorBytes+missing))/rate)
        return {ticks:drain,tail:drain-lastIssue-1,bytes,grants,firstStore,lastRead,priorBytes,
                priorCredit,floor,service,local,late,prefix,prefixOps,ops}
      }
      const overlap=end[0]+end[1]+end[2]-start[1]-start[2]-drain
      return {ticks:drain,service,release:t,first,next,opened,aEnd:end[0],bStart:start[1],bEnd:end[1],
              cStart:start[2],cEnd:end[2],overlap}
    }
  }
}
