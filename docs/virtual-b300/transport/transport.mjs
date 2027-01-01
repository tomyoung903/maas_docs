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
  const queue=new Uint32Array(capacity?z.reads+capacity+1:0)
  const lanesDue=zeros(lanes),load=zeros(lanes)
  let entry=0,baseTime=0,origin=0,head=1,end=0,remaining=0,evictions=0,invalidated=0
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
    ok(miss+pending+ready===z.reads&&z.writes===writes&&requests===z.requests)
    ok(load.reduce((s,x)=>s+x,0)===miss+writes)
    const peak=Math.max(...load),used=load.filter(x=>x>0).length
    ok(serviceFloor<=origin-baseTime&&serviceFloor*14985>=price*peak)
    return {calls:requests,ready,pending,miss,writes,sectors:writes+miss,invalidated,remaining,evictions,entry,
      lanes,floors,serviceFloor,hitFloor,missFloor,extra,peak,used}
  }
  function begin(){
    ok(last===0&&lanesDue.every(a=>a===0),'work in flight')
    let n=0
    // Keep the latest touch of each resident line in oldest-first order.
    // Compact before the next launch. No measured hit fraction is used.
    for(let j=head;j<=end;j++){
      const a=queue[j]
      if(rank[a]!==j)continue
      queue[++n]=a;rank[a]=n
    }
    ok(n===remaining&&n<=capacity)
    head=1;end=n;entry=remaining;baseTime=origin
    requests=miss=pending=ready=writes=evictions=invalidated=0
    hitFloor=missFloor=extra=serviceFloor=0
    load.fill(0)
  }
  return {visit,cross,audit,begin}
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
function launch(z,mem,observer){
  mem.begin()
  let ticks=0,tail=0,issues=0
  const waves=[]
  for(let w=0;w<z.waves.length;w++){
    const cores=makeCores(z,z.waves[w]),heap=[]
    for(const c of cores)offer(heap,c,0)
    const start=issues
    let last=0,due=0
    while(heap.length){
      const e=pop(heap),t=e.t,c=cores[e.sm],u=c.units[e.id]
      ok(t>=last)
      const d=fire(z,c,u,t,mem)
      if(observer)observer(issues,w,ticks+t,e.sm,e.id,u.pc-1,ticks+d)
      last=t;due=Math.max(due,d);issues++
      offer(heap,c,t)
    }
    drain(cores,z)
    ok(issues>start&&due>last)
    waves.push([issues-start,last,due])
    mem.cross(due)
    ticks+=due;tail+=due-last-1
  }
  ok(issues===z.issues)
  return {waves,stats:{ticks,ns:Math.ceil(125*ticks/254),tail,issues,barriers:z.barriers,
     bytes:32*(z.reads+z.writes),...mem.audit()}}
}
export function pair(z,mode,observer){
  const mem=memory(z,target,mode)
  const a=launch(z,mem,observer?.('a'))
  const b=launch(z,mem,observer?.('b'))
  ok(a.stats.remaining===b.stats.entry)
  return {a,b}
}
export function check(got,want,key){
  ok(Object.keys(got).length===Object.keys(want).length,key)
  for(const [k,v] of Object.entries(got)){
    if(want[k]!==v)throw Error([key,k,'JS',v,'reference',want[k]].join(' '))
  }
}
