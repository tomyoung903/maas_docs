// Zero-fill copies still occupy the memory pipe. Only payload sectors use the external link.
// Executable browser port of Fabric.lean. Input contains no operator names,
// implementation IDs, timings, calibration factors or reference answers.
const check=(ok,s)=>{if(!ok)throw new Error('Bad machine input · '+s)}
const nat=v=>{const x=Number(v);check(Number.isSafeInteger(x)&&x>=0&&v!=='','natural');return x}
const kinds=['alu','load','store','copy','shared','barrier','drain','exit','publish','publish1','phase','phase1']
const pipes=['fp','sfu','exchange','integer','conversion','uniform','control','memory','tensor']
export function unpack(line){
  const [pipe,op,ds,bs,xs]=line
  const p=pipes.indexOf(pipe),d=nat(ds),b=nat(bs),x=nat(xs)
  check(p>=0&&kinds.includes(op)&&d>0&&d<=(p===8?32:8)&&b<=(op==='copy'?16384:op==='shared'?4096:1024)&&((p===7)===(b>0||op==='copy')),'instruction')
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
  check(mode==='stream'||mode==='local','mode')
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
    let last=0,drain=0,queue=0,visits=0,traffic=0
    // A grant changes only one group's queues, scoreboard and occupied
    // resources. All other candidates were already at or after the winning
    // tick. Raising last to that tick preserves their order, even on ties.
    const refresh=a=>{
      let best=null,at=Infinity,age=Infinity,index=0
      for(const b of a.warps){
        if(b.blocked||b.pc>=b.path.length)continue
        const j=b.path[b.pc],res=j.p===7?32:j.p===8?33+b.port:b.port*8+j.p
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
      if(b&&mode==='stream'){
        queue=Math.max(queue,t*rate)+b*clock
        check(Number.isSafeInteger(queue),'queue overflow')
        end=Math.max(end,Math.ceil(queue/rate))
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
    check(mode==='local'||duration>=Math.ceil(traffic*clock/rate),'link')
    series.push({start:ticks,duration,visits,traffic})
    issues+=visits
    bytes+=traffic
    ticks+=duration
    tail+=duration-last-1
  }
  return {mode,waves:waves.length,issues,request_bytes:bytes,barriers,issue_floor:Math.ceil(issues/(4*sms)),
    link_floor:Math.ceil(bytes*clock/rate),events,ticks,after_issue:tail,ns:Math.ceil(ticks*1e6/clock),series}
}

// Preserve the same program, dependency fields and issue rule in each scenario.
export function matrixScenarios(input){
  const runs=[]
  let perPath=input.programs.map(path=>path.filter(op=>op.p===8).length)
  const issues=input.waves.reduce((n,w)=>n+w.reduce((s,g)=>s+g.copies*g.ids.reduce((u,i)=>u+perPath[i],0),0),0)
  if(!issues)return null
  const demand=4096*4*input.sms*input.clock*1000
  const dense=36e15/16
  for(const share of [0,1,2,4,8]){
    const period=share?Math.ceil(demand*share/dense):1
    const programs=input.programs.map(path=>path.map(op=>op.p===8?{...op,work:period}:op))
    const r=simulate({...input,programs},'stream')
    runs.push({period,ns:r.ns,ticks:r.ticks})
  }
  return {issues,runs}
}
