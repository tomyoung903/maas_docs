// Clock-by-clock execution of the seven multi-wave programs. All blocks
// within a program have the same vector of warp paths. Only memory requests
// can conflict across SMs. No timing observations are read here.
import {parseMachine} from './chip.mjs?v=61'
const demand=(ok,label)=>{if(!ok)throw Error(label)}
export function readPrograms(bytes){
  const launches=parseMachine(bytes)
  for(const {programs,waves,w,grid,clock,rate} of launches){
    demand(waves.length>1&&grid>0&&grid<=65536,'expected a multi-wave grid')
    demand(clock>0&&rate>0&&w%4===0,'unsupported geometry')
    const labels=waves[0][0].ids
    for(const wave of waves)for(const row of wave)
      demand(row.ids.every((v,i)=>v===labels[i%w]),'nonuniform waiting line')
    for(const path of programs){
      demand(path.at(-1).op==='exit','missing exit')
      for(const o of path)demand(['alu','barrier','load','store','shared','exit'].includes(o.op),'unexpected async op')
    }
  }
  return launches
}

function execute(p,waves,stream,log){
  const {programs,w,clock,rate}=p
  let initial=0,total=0,grants=0,bytes=0,bars=0,link=0,finish=0,reused=0
  let first=0,closed=0,opened=0,next=0,firstSM=-1
  const sms=[],traffic=[]
  for(const wave of waves)for(const {copies,ids} of wave)total+=copies*ids.length/w
  for(const {copies,ids} of waves[0])for(let r=0;r<copies;r++){
    const n=ids.length/w
    const s={id:sms.length,loads:n,left:n,resources:new Int32Array(37),slots:[],warps:[],
      ordinary:[null,null,null,null],memory:[null,null,null,null]}
    for(let b=0;b<n;b++)s.slots.push({slot:b,first:0,begin:0,end:0,left:w,at:0,fresh:false,live:true,items:[]})
    for(let j=0;j<ids.length;j++)s.warps.push({
      core:s,base:s.slots[Math.floor(j/w)],j,pc:0,path:programs[ids[j]],port:j%4,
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
    grants++
    if(!base.first)base.first=t+1
    if(base.fresh&&!next){next=t;firstSM=core.id}
    if(o.external){
      bytes+=o.bytes
      if(stream&&o.bytes){
        link=Math.max(link,t*rate)+clock*o.bytes
        demand(Number.isSafeInteger(link),'link overflow')
        done=Math.max(done,Math.ceil(link/rate))
      }
    }
    if(o.read<6)signals[o.read]=Math.max(signals[o.read],t+o.work)
    if(o.write<6)signals[o.write]=Math.max(signals[o.write],done)
    base.end=Math.max(base.end,done)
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
    traffic.length=0
    for(const s of sms){
      if(!s.left)continue
      for(const b of s.slots){
        if(!b.live||b.left||b.end>t)continue
        demand(!b.at&&b.end===t&&b.first>0,'premature release')
        if(log)b.items.push({begin:b.begin,grant:b.first-1,end:t})
        if(!first)first=t
        if(!b.fresh)closed=t
        finish++
        if(initial+reused===total){b.live=false;s.left--;continue}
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
      const loads=sms.map(s=>s.loads)
      return {ticks:t,issues:grants,bytes,barriers:bars,ctas:total,reuses:reused,
        first_end:first,initial_end:closed,next_issue:next,last_open:opened,loads,
        firstSM,timeline:log?sms.map(s=>s.slots.map(b=>b.items)):null}
    }
  }
}

export function schedule(p,stream=true,log=true){
  const a=execute(p,p.waves,stream,log)
  const b=p.waves.map(wave=>execute(p,[wave],stream,false))
  const total=k=>b.reduce((n,x)=>n+x[k],0)
  for(const k of ['issues','bytes','barriers','ctas'])demand(total(k)===a[k],'changed workload')
  const ns=t=>Math.ceil(t*1000000/p.clock)
  return {...a,serial:total('ticks'),serial_ns:ns(total('ticks')),ns:ns(a.ticks),cuts:b.map(x=>x.ticks)}
}
