// A paired-block warp executor. Inputs are per-warp operands and control flow,
// with no global order, wait outcomes, warp clocks or reference durations.
function require(ok,why){if(!ok)throw Error('Pair controller: '+why)}
const ceil=(a,b)=>Math.floor(a/b)+(a%b?1:0)
export const opcodes='issue poll waitIfLate skipIfReady copy send depend group expect complete matrix commit barrier arrive post fence initialize signal'.split(' ')
const FAR=0x7fffffff,REMOTE=16777216
const all=x=>Number.isSafeInteger(x)&&x>=0
export function decodeFeed(source,layout){
  const routes=new Map()
  for(const [pc,b,k,d] of layout){
    require([pc,b,k,d].every(all)&&k>0&&k<=4&&d>0,'layout')
    const id=pc*16385+b
    require(!routes.has(id),'unique route')
    routes.set(id,[k,d])
  }
  const i=source.indexOf('\n')
  require(source.startsWith('D ')&&i>1,'header')
  const header=JSON.parse(source.slice(2,i))
  const [sms,khz,bus,mem,dense,copies]=header
  require(header.length===6&&sms===148&&khz===2032000&&bus===7680&&mem===3996000&&dense===2250000000000000,'chip')
  require(all(copies)&&copies>=1&&copies*2<=sms,'replicas')
  const {rows,chunks,warps}=JSON.parse(source.slice(i+1))
  require(warps.length===16&&rows.length>0&&rows.length<65536&&chunks.length>0,'tables')
  const items=rows.map(row=>{
    const [pc,unit,work,ctrl,kind,a,b,local,external]=row
    const k=opcodes.indexOf(kind),wr=(ctrl>>5)&7,rd=(ctrl>>8)&7
    require(row.length===9&&[pc,unit,work,ctrl,a,b,local,external].every(all)&&k>=0,'row')
    require(pc<65536&&(unit<8||unit===32||unit===33)&&work>0&&work<=32&&ctrl<131072&&wr!==6&&rd!==6,'control')
    require(local<=16384&&external<=4096&&external%32===0&&a<=2*REMOTE&&b<=2**24,'operands')
    const [type,beats]=routes.get(pc*16385+local)||[0,0]
    // Type 1 = shared reads and atomics, 2 = writes, 3 = direct copies,
    // 4 = the paired matrix engine. Disabled events make no requests.
    const request=k===10?4:unit===32&&local>0?(k===4?3:external?0:type):0
    require(request===type||(!local&&k!==10),'matching service')
    require(!(local&&unit===32&&!external)||request!==0,'shared metadata')
    if(request===4)require((a===524288&&beats===32)||(a===1048576&&beats===48),'tensor size')
    if(request&&request!==4)require(beats===ceil(local,128),'bank demand')
    const duration=Math.max(work,ceil(local,unit===33?512:128))
    const partition=unit===33?Math.max(work,ceil(local,256)):duration
    const routed=request>0&&request<4?request:0
    return {pc,unit,k,a,b,duration,partition,beats,routed,external,wr,rd,mask:ctrl>>11,gap:Math.max(1,ctrl&15)}
  })
  require(chunks.every(g=>g.length&&g.length<=64&&g.every(x=>all(x)&&x<items.length)),'chunk')
  let count=0
  const paths=warps.map(list=>{
    require(list.length&&list.every(c=>all(c)&&c<chunks.length),'path')
    let size=0
    for(const c of list)size+=chunks[c].length
    count+=size;require(count<=5000000,'program size')
    const ids=new Uint16Array(size);let j=0
    for(const c of list){ids.set(chunks[c],j);j+=chunks[c].length}
    return ids
  })
  return {paths,items,copies,count}
}
// Windows are sorted by start and disjoint. A request can run inside a
// gap only when it fits in full. An interval ending exactly at a start fits.
export function earliest(x,d,starts,ends,first=0){
  for(let i=first;i<starts.length;i++){
    if(x+d<=starts[i])break
    if(x<ends[i])x=ends[i]
  }
  return x
}
export const modes=['apart','reads','stores','together','sequential']
export function runFeed(input,stream,partition,mode,trace=null,audit=null,network=null){
  const level=modes.indexOf(mode)
  require(level>=0&&typeof stream==='boolean'&&typeof partition==='boolean','mode')
  let blockedCount=0,maxBlocked=0,sumBlocked=0
  const busy=[0,0],requests=[0,0],starts=[],ends=[]
  let first=0,stall=0,blocks=0,frontier=0,readTicks=0,coreTicks=0
  const owner=(w,r)=>r.k===5?Math.floor(r.a/REMOTE):w.r
  const {paths,items,copies}=input
  const ws=paths.map((path,j)=>({j,path,pc:0,r:j>>3,port:(j>>3)*4+(j&3),
    ready:0,age:0,batch:0,groups:[],cluster:0,blocked:false,signals:new Int32Array(6),poll:-1}))
  const posts=new Map(),barriers=new Map(),unit=new Int32Array(74),port=new Int32Array(8)
  function init(ch,n,epoch){
    require(!posts.has(ch)&&n>0,'initialize phase')
    posts.set(ch,{n,left:n,epoch,arrived:0,finish:0,debt:0})
  }
  init(72,1,1);init(72+REMOTE,1,0)
  let stamp=0,drain=0,credit=0,count=0,bytes=0,miss=0,matrix=0,ops=0,tensor=0,retired=0
  function pay(ch,arrivals,charge,end){
    const s=posts.get(ch)
    require(s&&s.arrived<=stamp,'post before phase')
    s.left-=arrivals;s.debt+=charge;s.finish=Math.max(s.finish,end)
    require(s.left>=0&&(s.left>0||s.debt>=0),'invalid arrival')
    if(s.left===0&&s.debt===0){
      s.epoch++;s.arrived=s.finish;s.left=s.n;s.finish=0
    }
  }
  function arrive(w,a,t){
    let q=barriers.get(a.a)
    if(!q){q={size:a.b,epoch:0,at:0,contributors:0,waiting:0};barriers.set(a.a,q)}
    const bit=1<<w.j
    require(q.size===a.b&&q.size<=16&&!(q.contributors&bit),'duplicate barrier')
    q.contributors|=bit;q.waiting++
    if(a.k===12)w.blocked=a.a+1
    if(a.k===14){w.cluster++;require(w.cluster===q.epoch+1,'cluster order')}
    if(q.waiting===q.size){
      for(let j=0;j<16;j++)if(q.contributors&(1<<j)){
        const z=ws[j]
        if(z.blocked===a.a+1){z.blocked=false;z.ready=Math.max(z.ready,t+1)}
      }
      q.waiting=0;q.contributors=0;q.epoch++;q.at=t+1
    }
  }
  while(retired<16){
    while(first<ends.length&&ends[first]<=stamp)first++
    let time=FAR,age=FAR,w=null,a=null,index=-1,delay=0
    for(let j=0;j<16;j++){
      const v=ws[j]
      if(v.blocked||v.pc===v.path.length)continue
      const rec=items[v.path[v.pc]],k=rec.k
      const resource=37*v.r+(rec.unit<8?8*(j&3)+rec.unit:rec.unit===33&&partition?33+(j&3):rec.unit)
      let t=Math.max(stamp,v.ready,unit[resource],port[v.port])
      if(k===2&&v.poll===0){
        const s=posts.get(rec.a)
        require(s,'unknown wait')
        if((s.epoch&1)===rec.b)continue
        t=Math.max(t,s.arrived)
      }else if(k===15){
        const q=barriers.get(rec.a)
        require(v.cluster&&q,'cluster wait')
        if(q.epoch<v.cluster)continue
        t=Math.max(t,q.at)
      }else if(k===6&&v.groups.length>rec.a)t=Math.max(t,v.groups[v.groups.length-1-rec.a])
      let behind=0
      if(rec.routed&&rec.routed<=level){
        const f=owner(v,rec)
        const base=Math.max(t,busy[f])
        t=earliest(base,rec.beats,starts,ends,first)
        behind=t-base
      }
      if(t<time||t===time&&v.age<age){time=t;age=v.age;w=v;a=rec;index=resource;delay=behind}
    }
    require(w&&time>=stamp&&time<1000000000,'deadlock or tick overflow')
    stamp=time
    const t=stamp,local=t+(partition?a.partition:a.duration),n=a.external*copies
    if(a.routed&&a.routed<=level){
      const f=owner(w,a)
      require(f<2&&t>=busy[f]&&t===earliest(t,a.beats,starts,ends,first),'scalar contention')
      require((a.beats===1||a.beats===4)&&delay>=0&&delay<=47+a.beats,'gap theorem')
      sumBlocked+=delay;blockedCount+=Number(delay>0);maxBlocked=Math.max(maxBlocked,delay)
      busy[f]=t+a.beats
      requests[f]+=a.beats
      if(audit)audit(f,t,busy[f],a.pc,a.routed,w.j)
    }
    let done=local,next=w.pc+1
    if(network?.shared && a.routed===1 && a.wr<6){
      done=Math.max(done,t+29)
      network.sharedRead()
    }
    if(network&&n){
      done=Math.max(done,network.serve(w.j,a.pc,t,a.external))
    }else if(stream&&n){
      credit=Math.max(credit,t*479520)+n*127
      require(Number.isSafeInteger(credit),'link overflow')
      done=Math.max(done,ceil(credit,479520))
    }
    bytes+=n
    switch(a.k){
      case 0:break
      case 1:{
        const s=posts.get(a.a)
        require(s&&a.b<2,'phase probe')
        w.poll=Number((s.epoch&1)!==a.b&&s.arrived<=t)
        if(!w.poll)miss++
        break
      }
      case 2:require(w.poll!==-1,'conditional wait');break
      case 3:
        require(w.poll!==-1&&a.a>0,'branch control')
        if(w.poll)next+=a.a
        w.poll=-1
        break
      case 4:w.batch=Math.max(w.batch,done);break
      case 5:pay(a.a,0,-4,done);break
      case 6:break
      case 7:w.groups.push(Math.max(w.batch,done,w.groups[w.groups.length-1]||0));w.batch=0;break
      case 8:pay(a.a,0,a.b,done);break
      case 9:done=Math.max(w.batch,done);w.batch=0;pay(a.a,0,-a.b,done);break
      case 10:{
        require(!w.r&&a.a>0&&a.a<=8388608,'matrix operation')
        matrix++;ops+=a.a
        const ready=Math.max(t,tensor),start=Math.max(ready,busy[0],busy[1])
        const price=ceil(a.a*148*2032,4500000000),end=start+a.beats
        stall+=start-ready;blocks+=Number(start!==ready)
        readTicks+=a.beats;coreTicks+=price
        require(start>=ready&&price>=a.beats&&a.beats>0,'matrix collision')
        require(!ends.length||start>=ends[ends.length-1]+4,'reservation order')
        starts.push(start);ends.push(end)
        frontier=Math.max(frontier,starts.length-first)
        tensor=mode==='sequential'?end+price:Math.max(end,start+price)
        if(audit)audit(2,start,end,a.pc,4,w.j)
        done=tensor
        break
      }
      case 11:
        require(!w.r,'commit owner')
        done=Math.max(t+1,tensor)
        pay(a.a,1,0,done);pay(a.a+REMOTE,1,0,done);break
      case 12:case 13:case 14:arrive(w,a,t);break
      case 15:break
      case 16:init(a.a,a.b,0);break
      case 17:{
        const c=a.b&255
        require(c>0,'signal')
        pay(a.a,c,c*(a.b>>8),done)
        break
      }
      default:throw Error('Unknown paired operation')
    }
    drain=Math.max(drain,done)
    unit[index]=local;port[w.port]=t+1
    if(a.rd<6)w.signals[a.rd]=Math.max(w.signals[a.rd],local)
    if(a.wr<6)w.signals[a.wr]=Math.max(w.signals[a.wr],done)
    require(next<=w.path.length,'branch destination')
    w.age=t+1;w.pc=next
    let latch=t+a.gap
    if(next<w.path.length){
      for(let mask=items[w.path[next]].mask;mask;mask&=mask-1){
        latch=Math.max(latch,w.signals[31-Math.clz32(mask&-mask)])
      }
    }else retired++
    w.ready=Math.max(w.ready,latch)
    if(trace)trace(count,w.j,a.pc,t,done,latch,a.external,local,w.poll+1,next)
    count++
  }
  require(ws.every(z=>!z.batch&&!z.blocked&&z.cluster===2),'unfinished cluster')
  for(const [ch,q]of barriers)require(q.waiting===((ch===14||ch===30)?3:0),'unfinished arrival')
  for(const p of posts.values())require(p.n===p.left&&!p.debt,'unfinished transaction')
  const ticks=Math.max(stamp+1,drain)
  require(starts.length===matrix&&readTicks<=coreTicks&&requests.every(x=>x+readTicks<=ticks),'bank lower bound')
  return {head:[ticks,ceil(ticks*1000,2032),count,bytes,miss,matrix,tensor,ops],
    requests,readTicks,coreTicks,stall,blocks,frontier,blockedCount,maxBlocked,sumBlocked}
}
