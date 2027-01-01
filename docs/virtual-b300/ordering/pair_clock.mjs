// Replay compact sector streams against four separately specified memory hypotheses.
// Installation time, data readiness and the issue eligibility of a warp are distinct.
import {ok} from './order_dictionary.mjs'
const round=t=>Math.floor((t+14984)/14985)
const target=1036288
const zeros=n=>new Float64Array(n)
export const codes=['C0','C1','R0','R1']
export const sources=codes.flatMap(x=>['a','b','c'].map(y=>x+y))
export function memory(z,capacity,mode){
  ok(codes.includes(mode)&&z.extent<=2**25&&capacity>=0&&capacity<=target)
  const lanes=mode[0]==='C'?1:240, floors=+mode[1], price=127*lanes
  const stamp=new Uint32Array(capacity?z.extent:0),rank=new Uint32Array(capacity?z.extent/4:0)
  const queue=new Uint32Array(capacity?z.reads+1:0)
  const lanesDue=zeros(lanes),load=zeros(lanes)
  let origin=0,head=1,end=0,remaining=0,evictions=0,invalidated=0
  let requests=0,miss=0,pending=0,ready=0,writes=0
  let hitFloor=0,missFloor=0,extra=0,serviceFloor=0,last=0
  function loadTag(line){
    if(!rank[line]){
      if(remaining===capacity){
        while(rank[queue[head]]!==head){ok(head<end);head++}
        const victim=queue[head++];rank[victim]=0
        stamp.fill(0,victim*4,victim*4+4)
        evictions++
      }else remaining++
    }
    rank[line]=++end;queue[end]=line
  }
  function visit(u,a,t){
    const word=z.data[u.ptr++],scatter=word>>>30&1,base=word&33554431,write=word>>>31
    requests++
    ok(a.count===(word>>>25&31)+1&&(a.kind==='store')===!!write)
    let done=t
    for(let j=0;j<a.count;j++){
      const sector=scatter&&j?z.data[u.ptr++]:base+j
      if(write){
        writes++
        if(capacity&&stamp[sector]){invalidated++;stamp[sector]=0}
      }else{
        if(capacity)loadTag(sector>>>2)
        if(capacity&&stamp[sector]){
          const dt=stamp[sector]-origin
          if(dt<=t)ready++;else pending++
          const before=Math.max(dt,t),after=Math.max(before,t+floors*294)
          if(before<after){hitFloor++;extra+=after-before}
          done=Math.max(done,after)
          continue
        }
        miss++
      }
      // All sector indices are below 2^25. The 32-bit-shifted term is zero.
      const i=lanes===1?0:(sector^(sector>>>8)^(sector>>>16)^(sector>>>24))%240
      load[i]++
      const credit=lanesDue[i]=Math.max(lanesDue[i],t*14985)+price
      const before=round(credit),after=write?before:Math.max(t+434*floors,before)
      if(before<after){missFloor++;extra+=after-before}
      done=Math.max(done,after)
      if(!write&&capacity)stamp[sector]=origin+after
    }
    last=Math.max(last,done)
    return done
  }
  function cross(time){
    const c=Math.max(...lanesDue)
    ok(last<=time&&c<=time*14985&&Number.isSafeInteger(c+14984)&&origin+time<2**32,'drain')
    serviceFloor+=round(c);last=0;origin+=time;lanesDue.fill(0)
  }
  function audit(){
    ok(miss+pending+ready===z.reads&&z.writes===writes&&requests===z.requests&&invalidated===0)
    ok(load.reduce((s,x)=>s+x,0)===miss+writes)
    const peak=Math.max(...load),used=load.filter(x=>x>0).length
    ok(serviceFloor<=origin&&serviceFloor*14985>=price*peak)
    return {calls:requests,ready,pending,miss,writes,sectors:writes+miss,invalidated,remaining,evictions,entry:0,
      lanes,floors,serviceFloor,hitFloor,missFloor,extra,peak,used}
  }
  return {visit,cross,audit}
}
function older(a,b){
  return a.t===b.t?(a.age===b.age?(a.sm===b.sm?a.id<b.id:a.sm<b.sm):a.age<b.age):a.t<b.t
}
// One candidate per SM. Expiring blocks do not admit new work within a wave.
function push(h,x){
  let i=h.length
  while(i>0){const j=(i-1)>>1;if(!older(x,h[j]))break;h[i]=h[j];i=j}
  h[i]=x
}
function pop(h){
  const first=h[0],tail=h.pop()
  if(h.length){
    let i=0
    while(2*i+1<h.length){
      let j=2*i+1
      if(j+1<h.length&&older(h[j+1],h[j]))j++
      if(!older(h[j],tail))break
      h[i]=h[j];i=j
    }
    h[i]=tail
  }
  return first
}
function channel(port,a){return a.slot===7?0:a.slot===8?1+port:5+port*7+a.slot}
function makeCores(z,wave){
  return wave.map((ids,sm)=>({
    sm,ports:zeros(4),pipes:zeros(33),
    blocks:Array.from({length:ids.length/z.per},()=>({post:0,count:0})),
    units:ids.map((key,i)=>({key,id:i,port:i%4,group:Math.floor(i/z.per),
      seq:z.code[z.path[key]],pc:0,ptr:z.addr[key],gates:zeros(8),wait:false,ready:0,age:0}))
  }))
}
function release(c,u,a){
  const blockGate=a.kind==='drain'?c.blocks[u.group].post:0
  return Math.max(u.ready,c.pipes[channel(u.port,a)],c.ports[u.port],blockGate)
}
function offer(heap,c,t){
  let time=Infinity,age=Infinity,id=Infinity
  for(const u of c.units){
    if(u.wait||u.pc===u.seq.length)continue
    const at=Math.max(t,release(c,u,u.seq[u.pc]))
    if(at<time||(at===time&&u.age<age)){id=u.id;time=at;age=u.age}
  }
  if(time<Infinity)push(heap,{sm:c.sm,id,t:time,age})
}
function fire(z,c,u,t,mem){
  const a=u.seq[u.pc++],b=c.blocks[u.group]
  ok(a&&!u.wait&&t>=release(c,u,a),'grant')
  const local=t+a.lag
  c.ports[u.port]=t+1;c.pipes[channel(u.port,a)]=local
  const done=a.count?Math.max(local,mem.visit(u,a,t)):local
  if(a.kind==='copy')b.post=Math.max(b.post,done)
  if(a.dst<6)u.gates[a.dst]=Math.max(u.gates[a.dst],done)
  if(a.src<6)u.gates[a.src]=Math.max(u.gates[a.src],local)
  u.ready=t+a.gap;u.age=t+1
  if(u.pc<u.seq.length){
    const mask=u.seq[u.pc].wait
    for(let i=0;i<6;i++)if(mask&(1<<i))u.ready=Math.max(u.ready,u.gates[i])
  }
  if(a.kind==='barrier'){
    u.wait=true
    if(++b.count===z.per){
      const j=u.group*z.per
      for(let i=j;i<j+z.per;i++){
        const v=c.units[i]
        ok(v.wait,'barrier')
        v.wait=false;v.ready=Math.max(v.ready,t+1)
      }
      b.count=0
    }
  }
  return done
}
function drain(cores,z){
  for(const c of cores){
    for(const u of c.units)ok(u.pc===u.seq.length&&u.ptr===z.addr[u.key+1]-1&&!u.wait,'warp retirement')
    for(const b of c.blocks)ok(!b.count,'CTA retirement')
  }
}
function makeRun(z,capacity,rule){
  return {mem:memory(z,capacity,rule),rule,ticks:0,issues:0,tail:0,
    checks:{maxShift:0,shifted:0,sumShift:0,shorter:0,equal:0,longer:0,maxLate:0,late:0,sumLate:0,earlierEnd:0,laterEnd:0,toTags:target}}
}
function logRun(run,t,d,i){
  run.mem.cross(d)
  ok(i>0&&d>t)
  run.issues+=i;run.tail+=d-t-1;run.ticks+=d
}
function summarize(z,run){
  const {ticks,tail,issues}=run
  ok(issues===z.issues)
  return {ticks,ns:Math.ceil(ticks*125/254),tail,issues,
    bytes:32*(z.reads+z.writes),barriers:z.barriers,...run.mem.audit()}
}
function makeOrder(z,wave){
  let size=0
  for(const ids of wave)for(const id of ids)size+=z.code[z.path[id]].length
  return {size,route:new Uint16Array(size),t:new Uint32Array(size),done:new Uint32Array(size)}
}
function record(z,wave,src,script,observe){
  const cores=makeCores(z,wave),heap=[]
  for(const c of cores)offer(heap,c,0)
  let last=0,due=0,i=0
  while(heap.length){
    const e=pop(heap),t=e.t,c=cores[e.sm],u=c.units[e.id]
    ok(t>=last)
    const done=fire(z,c,u,t,src.mem)
    script.t[i]=t;script.done[i]=done;script.route[i]=e.sm*64+e.id
    if(observe)observe(i,t,done,e.sm,e.id,u.pc-1)
    i++;last=t;due=Math.max(due,done)
    offer(heap,c,t)
  }
  drain(cores,z)
  ok(i===script.size)
  logRun(src,last,due,i)
  return due
}
function replay(z,wave,dst,script,orig,tracking,observe){
  const cores=makeCores(z,wave),q=dst.checks
  let last=0,due=0
  for(let i=0;i<script.size;i++){
    const who=script.route[i],sm=who>>>6,id=who&63,c=cores[sm],u=c.units[id]
    const t=Math.max(last,release(c,u,u.seq[u.pc]))
    const done=fire(z,c,u,t,dst.mem)
    const delta=script.t[i]-t
    if(delta>0){q.maxShift=Math.max(q.maxShift,delta);q.sumShift+=delta;q.shifted++}
    if(delta<0){q.maxLate=Math.max(q.maxLate,-delta);q.sumLate-=delta;q.late++}
    if(done<script.done[i])q.earlierEnd++
    if(done>script.done[i])q.laterEnd++
    if(tracking){
      if(dst.rule[1]==='0'){tracking[i*2]=t;tracking[i*2+1]=done}
      else ok(t>=tracking[i*2]&&done>=tracking[i*2+1],'floor')
    }
    if(observe)observe(i,t,done,sm,id,u.pc-1)
    last=t;due=Math.max(due,done)
  }
  drain(cores,z)
  logRun(dst,last,due,script.size)
  if(due<orig)q.shorter++
  else if(due===orig)q.equal++
  else q.longer++
  return due
}
export function checkFields(actual,want,prefix){
  ok(Object.keys(want).length===Object.keys(actual).length,'field count '+prefix)
  for(const [k,v] of Object.entries(actual)){
    if(want[k]!==v)throw Error([prefix,k,'expected',want[k],'computed',v].join(' '))
  }
}
export function experiment(z,cut,key,rules=codes,observer=null,want=null){
  ok(cut>=1&&cut<=target&&sources.includes(key)&&new Set(rules).size===rules.length)
  const cap=key[2]==='a'?target:key[2]==='b'?cut-1:0
  const src=makeRun(z,cap,key.slice(0,2)),dst=rules.map(r=>makeRun(z,target,r))
  const complete=rules.join()===codes.join(),waves=[]
  for(let wi=0;wi<z.waves.length;wi++){
    const wave=z.waves[wi],script=makeOrder(z,wave),floor=complete?new Uint32Array(2*script.size):null
    const base=src.issues
    const a=record(z,wave,src,script,observer?.(wi,base,key))
    const result={size:script.size,source:a}
    for(const y of dst){
      const d=replay(z,wave,y,script,a,floor,observer?.(wi,base,key+y.rule))
      result[y.rule]=d
      if(y.rule===src.rule){
        ok(d<=a&&!y.checks.late&&!y.checks.laterEnd)
        if(cap===target)ok(d===a&&!y.checks.shifted&&!y.checks.earlierEnd)
      }
    }
    waves.push(result)
  }
  const models={[key]:summarize(z,src)}
  for(const y of dst){
    const label=key+y.rule
    models[label]=summarize(z,y)
    models[label+'Check']=y.checks
    ok(models[label].miss<=models[key].miss)
    ok(models[label].miss===models[key+rules[0]].miss)
  }
  if(want)for(const [name,v] of Object.entries(models))checkFields(v,want[name],name)
  return {models,waves}
}

// The section above is the portable cross_clock.mjs verbatim. Below,
// compare two orders in lockstep by grant ordinal within each wave.
// SM and warp IDs are local model coordinates, not physical identifiers.
export function pair(z,cut,choice,progress){
  ok(cut>=1&&cut<=target&&['short','stream'].includes(choice))
  const base=makeRun(z,target,'C0'),proposal=makeRun(z,choice==='stream'?0:cut-1,'C0'),lift=makeRun(z,target,'C0')
  const waves=[]
  let seen=0,first=null,sample=[],changed=0,earlier=null,shift=null
  const pulse=(k,offset,n)=>i=>{
    if(progress&&!(i%262144))progress((3*offset+k*n+i)/(3*z.issues))
  }
  for(let wi=0;wi<z.waves.length;wi++){
    const wave=z.waves[wi],s=makeOrder(z,wave),v=makeOrder(z,wave)
    const a=record(z,wave,base,s,pulse(0,seen,s.size))
    const b=record(z,wave,proposal,v,pulse(1,seen,v.size))
    let at=-1
    for(let j=0;j<s.size;j++){
      if(s.route[j]!==v.route[j]){
        if(changed===0){
          first={ix:seen+j,wi,old:s.t[j],oldSM:s.route[j]>>>6,oldLane:s.route[j]&63,
                 t:v.t[j],sm:v.route[j]>>>6,lane:v.route[j]&63}
          at=j
        }
        changed++
      }
    }
    if(wi===0&&at===-1)at=0
    const note=pulse(2,seen,s.size)
    const local=[]
    const end=replay(z,wave,lift,v,b,null,(i,t,d,sm,lane,pc)=>{
      note(i)
      if(at>=0&&i>=at-3&&i<=at+4)
        local.push({ix:seen+i,wi,old:s.t[i],oldSM:s.route[i]>>>6,oldLane:s.route[i]&63,oldEnd:s.done[i],
                   sm,lane,pc,t:v.t[i],done:v.done[i],early:t,end:d})
      if(!earlier&&d<v.done[i])earlier={ix:seen+i,wi,sm,lane,pc,before:v.done[i],after:d}
      if(!shift&&t<v.t[i])shift={ix:seen+i,wi,sm,lane,pc,before:v.t[i],after:t}
    })
    if(local.length)sample=local
    ok(end<=b&&!lift.checks.late&&!lift.checks.laterEnd)
    waves.push({wi,count:s.size,native:a,source:b,replay:end})
    seen+=s.size
  }
  const native=summarize(z,base),source=summarize(z,proposal),replayed=summarize(z,lift)
  ok(native.miss===replayed.miss&&source.miss>=replayed.miss)
  return {native,source,replayed,waves,checks:lift.checks,changed,first,sample,earlier,shift}
}
export function matchPair(result,row,choice){
  const {native,source,replayed,checks,waves,changed,first}=result
  ok(native.ticks===row.native&&native.issues===row.issues&&native.miss===row.miss)
  ok(waves.length===row.waves&&source.ticks===row[choice+'Source'])
  ok(replayed.ticks===row[choice]&&replayed.miss===row[choice+'Miss'])
  ok(checks.shifted===row[choice+'Earlier']&&checks.maxShift===row[choice+'Shift'])
  ok((changed===0)===(first===null)&&(!changed?native.ticks===replayed.ticks:true),'order result')
}
