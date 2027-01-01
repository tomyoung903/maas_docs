// Executable browser port of Fabric.lean. Input contains no operator names,
// implementation IDs, timings, calibration factors or reference answers.
const check=(ok,s)=>{if(!ok)throw new Error('Bad machine input · '+s)}
const nat=v=>{const x=Number(v);check(Number.isSafeInteger(x)&&x>=0&&v!=='','natural');return x}
const kinds=['alu','load','store','copy','shared','barrier','drain','exit','publish','publish1','phase','phase1']
const pipes=['fp','sfu','exchange','integer','conversion','uniform','control','memory','tensor']
export function unpack(line){
  const [pipe,op,ds,bs,xs]=line
  const p=pipes.indexOf(pipe),d=nat(ds),b=nat(bs),x=nat(xs)
  check(p>=0&&kinds.includes(op)&&d>0&&d<=(p===8?32:8)&&b<=(op==='copy'?16384:op==='shared'?4096:1024)&&((p===7)===(b>0)),'instruction')
  const a=x>>5&7,r=x>>8&7
  check(x<131072&&a!==6&&r!==6,'control')
  const wait=op==='phase'?0:op==='phase1'?1:-1,send=op==='publish'?0:op==='publish1'?1:-1
  return {p,op,wait,send,bytes:b,external:op==='load'||op==='store'||op==='copy',work:Math.max(d,Math.ceil(b/128)),
          gap:Math.max(1,x&15),write:a,read:r,mask:x>>11}
}
export function parseMachine(text){
  const rows=text.trim().split(/\r?\n/)
  let i=0
  const row=()=>rows[i++].split(' ')
  function take(mark){
    const [a,...args]=row()
    check(a===mark,'expected '+mark)
    return args.map(nat)
  }
  const [sms,clock,bus,mem]=take('B'),rate=mem*2*Math.floor(bus/8)
  check(sms&&clock&&rate,'chip')
  const launches=[]
  while(i<rows.length){
    const [w,grid,k,h,cluster=0]=take('K'),programs=[],waves=[]
    check(!cluster||([2,4].includes(cluster)&&h===1&&w===8),'exchange layout')
    let seen=0
    check(w>0&&w<=32&&grid&&k&&h,'shape')
    for(let j=0;j<k;j++){
      const [n]=take('P'),path=[]
      for(let a=0;a<n;a++){
        const fields=row()
        check(fields.length===(cluster?6:5),'fields')
        const instr=unpack(fields)
        if(cluster)instr.action=fields[5]
        path.push(instr)
      }
      check(path.length,'empty path')
      programs.push(path)
    }
    for(let j=0;j<h;j++){
      const [n]=take('W'),groups=[]
      let active=0
      for(let a=0;a<n;a++){
        const [copies,...ids]=take('G')
        check(copies>0&&ids.length&&ids.length<=64&&ids.length%w===0&&ids.every(x=>x<k),'cohort')
        groups.push({copies,ids})
        active+=copies
        seen+=copies*(ids.length/w)
      }
      check(active>0&&active<=sms,'residency')
      waves.push(groups)
    }
    check(grid===seen,'grid')
    launches.push({sms,clock,bus,mem,rate,w,grid,programs,waves,cluster})
  }
  return launches
}

export function simulate(input,mode='stream',observe=null,protocol=null){
  check(!!protocol===!!input.cluster,'wrong protocol')
  check(!protocol&&['local','stream','hot','cold','bothHot','bothCold','deferHot','deferCold'].includes(mode),'mode')
  const isHot=mode.toLowerCase().endsWith('hot'),defer=mode.startsWith('defer'),l2=defer||mode.startsWith('both')
  const floor=mode==='stream'||mode==='local'?0:isHot?294:434
  let hbm=0
  check(input.clock===2032000&&input.rate===7672320000&&input.sms===148,'B300 configuration')
  const {sms,clock,rate,programs,w,waves}=input
  let issues=0,bytes=0,barriers=0,ticks=0,events=0,tail=0
  const series=[]
  for(const wave of waves){
    let left=0,expected=0
    const groups=wave.map(({copies,ids})=>{
      const warps=ids.map((k,i)=>{
        const path=programs[k]
        left+=path.length
        expected+=path.length*copies
        return {path,i,pc:0,ready:0,age:0,port:i%4,block:Math.floor(i/w),blocked:false,slots:[0,0,0,0,0,0]}
      })
      const blank=()=>Array(ids.length/w).fill(0)
      return {warps,copies,ports:[0,0,0,0],units:Array(37).fill(0),copiesDue:blank(),arrivals:blank(),posted:[blank(),blank()],candidate:null}
    })
    let last=0,drain=0,queue=0,visits=0,traffic=0,charged=0,cache=0
    // A grant changes only one group's queues, scoreboard and occupied
    // resources. All other candidates were already at or after the winning
    // tick. Raising last to that tick preserves their order, even on ties.
    const refresh=a=>{
      let best=null,at=Infinity,age=Infinity,index=0
      for(const b of a.warps){
        if(b.blocked||b.pc>=b.path.length)continue
        const j=b.path[b.pc],res=j.bytes?32:j.p===8?33+b.port:b.port*8+j.p
        let tick=Math.max(last,b.ready,a.ports[b.port],a.units[res])
        if(j.op==='drain')tick=Math.max(tick,a.copiesDue[b.block])
        if(j.wait>=0){
          const ready=a.posted[j.wait][b.block]
          if(!ready)continue
          tick=Math.max(tick,ready)
        }
        if(tick<at||tick===at&&b.age<age){best=b;at=tick;age=b.age;index=res}
      }
      a.candidate=best
      a.tick=at
      a.age=age
      a.index=index
    }
    groups.forEach(refresh)
    while(left--){
      let g,v,t=Infinity,age=Infinity,unit=0
      for(const a of groups)if(a.tick<t||a.tick===t&&a.age<age){
        g=a;v=a.candidate;t=a.tick;age=a.age;unit=a.index
      }
      check(v,'deadlock')
      const j=v.path[v.pc++],done=t+j.work,b=j.external?j.bytes*g.copies:0
      let end=done
      if(b>0 && mode!=='local'){
        const store=j.op==='store'
        if(!store)end=Math.max(end,t+floor)
        if(store ? !defer : !isHot){
          charged+=b
          queue=Math.max(queue,t*479520)+b*127
          check(Number.isSafeInteger(queue),'queue overflow')
          end=Math.max(end,Math.ceil(queue/479520))
        }
        if(l2){
          cache=Math.max(cache,t*1437500)+b*127
          check(Number.isSafeInteger(cache),'cache overflow')
          end=Math.max(end,Math.ceil(cache/1437500))
        }
      }
      if(j.write<6)v.slots[j.write]=Math.max(v.slots[j.write],end)
      if(j.read<6)v.slots[j.read]=Math.max(v.slots[j.read],done)
      v.ready=t+j.gap
      const next=v.path[v.pc]
      if(next)for(let k=0;k<6;k++)if((next.mask>>k)&1)v.ready=Math.max(v.ready,v.slots[k])
      v.age=t+1
      g.ports[v.port]=t+1
      g.units[unit]=done
      if(j.op==='copy')g.copiesDue[v.block]=Math.max(g.copiesDue[v.block],end)
      if(j.send>=0){
        check(g.copiesDue[v.block]&&!g.posted[j.send][v.block],'copy publication')
        g.posted[j.send][v.block]=Math.max(t+1,g.copiesDue[v.block])
      }
      if(observe)observe(groups.indexOf(g),v.i,t,end,j.op,b)
      if(j.op==='barrier'){
        v.blocked=true
        barriers+=g.copies
        if(++g.arrivals[v.block]===w){
          g.arrivals[v.block]=0
          for(const x of g.warps)if(x.block===v.block){
            x.blocked=false
            x.ready=Math.max(x.ready,t+1)
          }
        }
      }
      last=t
      if(protocol){
        const remoteEnd=protocol.step(groups,g,v,j,t)
        drain=Math.max(drain,remoteEnd)
        // Other SMs can become eligible as a consequence of this grant.
        if(j.action==='enroll'||j.action.startsWith('send'))groups.forEach(refresh)
        else refresh(g)
      }else refresh(g)
      drain=Math.max(drain,end)
      events++
      visits+=g.copies
      traffic+=b
    }
    if(protocol)protocol.credit=queue
    const duration=Math.max(last+1,drain)
    check(expected===visits&&visits<=4*sms*(last+1)&&groups.every(g=>g.arrivals.every(v=>v===0)),'port or barrier')
    check(duration>=Math.ceil(charged*127/479520),'link')
    check(!l2||duration>=Math.ceil(traffic*127/1437500),'second link')
    hbm+=charged
    series.push({start:ticks,duration,visits,traffic})
    issues+=visits
    bytes+=traffic
    ticks+=duration
    tail+=duration-last-1
  }
  return {mode,waves:waves.length,issues,request_bytes:bytes,hbm,barriers,issue_floor:Math.ceil(issues/(4*sms)),
    link_floor:Math.ceil(hbm*127/479520),events,ticks,after_issue:tail,ns:Math.ceil(ticks*1e6/clock),series}
}
