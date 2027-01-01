// Virtual B300. Per-load routes, grant order and partition counts.
// Inputs are instruction codes, geometry, occupancy and a read bitmap.
// A late request can finish before an earlier one, so keep releases sorted.
export function check(x,msg){if(!x)throw new Error('Vector model: '+msg)}
const SM=148, DEN=1077046875, HBM=146050000, L2=48719232
const MAX=2147483647, MOD=4294967296
const {max,min,floor,ceil}=Math
export function config(size,args){
  check(Number.isInteger(size)&&size>=1&&size<=32768,'1 to 32,768 blocks')
  check(Number.isInteger(args)&&args>=1&&args<=3,'operand count')
  const volume=size*2048*(1+args), hit=volume<=132644864?1:0
  return {D:[2,hit,1,347,1],W:[2,hit,1,347,0],DS:[1,0,0,0,1],S:[1,0,0,0,0],
    DF:[2,1,1,347,1],DC:[2,0,1,347,1]}
}
// The two distributors do not borrow slots from one another.
// Replacements reserve at retirement, even when warp staging must wait.
class Distributors{
  constructor(enabled){
    this.enabled=enabled
    this.count=[0,0];this.even=0;this.lower=0
    this.free=[0,0]
    this.local=new Int32Array(SM)
    this.initialEnd=0;this.refillStart=MAX;this.staged=0;this.replaced=0
    this.deferred=0;this.delay=0;this.localDelay=0;this.sig=11n
  }
  open(sm,slot,ordinal,first){
    const t=sm.now,id=sm.id,d=this.enabled?(id&1):0
    if(!(id&1))this.even++
    if(id<74)this.lower++
    let grant
    if(first){
      grant=this.enabled?floor(this.count[d]/2):0
      this.count[d]++
      this.initialEnd=max(this.initialEnd,grant)
    }else{
      grant=max(t,this.free[d])
      this.replaced++
      this.refillStart=min(this.refillStart,grant)
    }
    check(grant>=t,'handoff before reservation')
    this.free[d]=grant+2*this.enabled
    if(grant>t)this.deferred++
    this.delay+=grant-t
    const start=max(grant,this.local[id])
    this.localDelay+=start-grant
    this.local[id]=start+4*this.enabled
    this.staged=max(this.staged,start+3*this.enabled)
    this.sig=BigInt.asUintN(64,this.sig*1000033n+BigInt((id+1)*1000000033+ordinal*100003+grant*1009+start))
    sm.open(slot,ordinal,start,this.enabled)
  }
  receipt(){
    const {count,initialEnd,refillStart,staged,replaced,deferred,delay,localDelay,sig}=this
    return {left:count[0],right:count[1],initialEnd,refillStart:replaced?refillStart:0,staged,replaced,
      deferred,delay,localDelay,launchSig:sig.toString()}
  }
}
function compile(path,arity){
  const n=path.length
  check(n>=3&&n<=512,'path length')
  const ops=[],ports=new Int32Array(n*4)
  let reads=0,writes=0
  for(let i=0;i<n;i++){
    const [u,k,d,a]=path[i],wr=(a>>5)&7,rd=(a>>8)&7
    check(path[i].length===4&&path[i].every(Number.isSafeInteger)&&u>=0&&u<=8&&k>=0&&k<4&&
      (u===8)===(k===1||k===2)&&(k===3)===(i+1===n)&&d>0&&d<=8&&
      (u!==8||d===4)&&a>=0&&a<131072&&rd!==6&&wr!==6,'instruction '+i)
    const waits=[]
    for(let b=0;b<6;b++)if(a&(2048<<b))waits.push(b)
    ops.push({k,d,stream:reads,gap:max(1,a&15),wr,rd,waits})
    for(let p=0;p<4;p++)ports[4*i+p]=u===8?32:8*p+u
    if(k===1)reads++
    if(k===2)writes++
  }
  check(reads===arity&&writes===1,'operand traffic')
  return {n,ops,ports}
}
class Processor{
  constructor(id){
    this.id=id
    this.warp=new Int32Array(64)
    this.age=new Int32Array(64)
    this.ready=new Int32Array(64)
    this.gates=new Int32Array(64*6)
    this.remaining=new Int32Array(16)
    this.last=new Int32Array(16)
    this.block=new Int32Array(16)
    this.port=new Int32Array(4)
    this.pipe=new Int32Array(33)
    this.release=new Int32Array(256)
    this.head=0;this.tail=0;this.hi=0;this.lo=17
    this.now=0;this.size=0;this.at=0;this.order=0;this.index=0
  }
  open(b,i,start,step){
    const w=b*4
    this.remaining[b]=4;this.last[b]=0;this.block[b]=i
    this.warp.fill(0,w,w+4)
    for(let j=0;j<4;j++)this.age[w+j]=this.ready[w+j]=start+j*step
    this.gates.fill(0,6*w,6*(w+4))
    this.size=max(this.size,b+1)
  }
  discard(t){while(this.head<this.tail&&this.release[this.head&255]<=t)++this.head}
  note(w,t,end){
    const q=this.lo*1000003+(w+1)*1000000000039+t*10000019+end
    check(Number.isSafeInteger(q),'signature integer range')
    this.hi=(Math.imul(this.hi,1000003)+floor(q/MOD))>>>0
    this.lo=q>>>0
  }
  choose(program,limit){
    const {ports,n,ops}=program
    this.discard(this.now)
    const gate=this.tail-this.head<limit?0:this.release[this.head&255]
    let at=MAX,order=MAX,idx=-1
    for(let b=0;b<this.size;b++){
      if(this.remaining[b]===0){
        const r=this.last[b]
        if(r&&(r<at||(r===at&&order>0))){at=r;order=0;idx=b}
        continue
      }
      for(let w=4*b;w<4*b+4;w++){
        const i=this.warp[w]
        if(i===n)continue
        const o=1+this.age[w]
        let t=max(this.ready[w],this.port[w&3],this.now)
        if(t>at || (t===at&&o>=order))continue
        t=max(t,this.pipe[ports[i*4+(w&3)]])
        if(ops[i].k===1)t=max(t,gate)
        if(t<at || (t===at&&o<order)){at=t;order=o;idx=w}
      }
    }
    this.at=at;this.index=idx;this.order=order
    return idx>=0
  }
}
function less(a,b){
  return a.at<b.at||(a.at===b.at&&(a.order<b.order||(a.order===b.order&&a.id<b.id)))
}
// Repair the winner's path. All other entries are immutable until they win.
function sift(q,i){
  const a=q[i],n=q.length
  for(let j=2*i+1;j<n;j=2*i+1){
    if(j+1<n&&less(q[j+1],q[j]))j++
    if(!less(q[j],a))break
    q[i]=q[j];i=j
  }
  q[i]=a
}
export function play(program,mask,ordered=false,trace=null,packets=null){
  const {path,tiles,arity,cap}=program
  const r=config(tiles,arity).DC
  check(Number.isInteger(mask)&&mask>=0&&mask<(1<<arity),'read mask')
  if(packets)check(packets.length===4*tiles*(arity+1),'packet log length')
  let sent=0
  const perLoad=Array.from({length:arity},()=>[0,0,0,0,0])
  check(r&&Number.isInteger(cap)&&cap>=1&&cap<=16,'rule or occupancy')
  const [links,,latency,window,step]=r,limit=window?floor(window/16):256
  const code=compile(path,arity)
  const count=min(tiles,SM),sm=Array.from({length:count},(_,i)=>new Processor(i))
  const front=new Distributors(step)
  let allocated=min(cap*SM,tiles)
  for(let i=0;i<allocated;i++)front.open(sm[i%SM],floor(i/SM),i,true)
  const z={ticks:0,issues:0,reads:0,stores:0,exits:0,refills:0,first:0,lastGrant:0,
    firstRead:0,lastRead:0,peak:0,hbm:0,l2:0,signature:'',hold:0,readWait:0,ns:0}
  function retire(s){
    const b=s.index,t=s.at
    check(s.now<=t&&s.remaining[b]===0&&s.last[b]===t,'retire')
    s.now=t
    s.note(64+b,t,s.block[b])
    if(z.exits++===0)z.first=t
    z.ticks=max(z.ticks,t)
    s.last[b]=0
    if(allocated<tiles){front.open(s,b,allocated++,false);z.refills++}
  }
  function memory(s,op,at,end,w){
    const load=op.k===1,hits=(mask&(1<<op.stream))===0
    if(packets){
      const ordinal=s.block[w>>2]
      packets[sent++]=(ordinal<<12)|(op.stream<<10)|((w&3)<<8)|s.id
    }
    let f=at*DEN
    if(links===2)f=z.l2=max(z.l2,f)+L2
    if(!load||!hits)f=z.hbm=max(z.hbm,f)+HBM
    check(Number.isSafeInteger(f)&&Number.isSafeInteger(f+DEN-1),'service integer range')
    const ready=floor((f+DEN-1)/DEN)
    end=max(ready,end)
    if(!load){z.stores++;return end}
    if(!z.reads++)z.firstRead=at
    z.lastRead=at
    if(latency)end=max(end,(latency===1?at:ready)+(hits?294:434))
    s.discard(at)
    check(s.tail-s.head<limit,'read window')
    let i=s.tail++
    while(i>s.head&&s.release[(i-1)&255]>end){
      s.release[i&255]=s.release[(i-1)&255]
      i--
    }
    s.release[i&255]=end
    const src=perLoad[op.stream]
    if(src[0]++===0)src[1]=at
    src[2]=at;src[3]+=ready-at;src[4]+=end-at
    z.peak=max(z.peak,16*(s.tail-s.head))
    z.hold+=16*(end-at);z.readWait+=ready-at
    return end
  }
  function issue(s){
    const at=s.at,w=s.index,p=w&3,i=s.warp[w],b=w>>2
    const op=code.ops[i],local=at+op.d,pipe=code.ports[i*4+p]
    const end=pipe===32?memory(s,op,at,local,w):local
    if(trace&&s.id===0&&s.block[b]===0&&(w&3)===0)trace.push([i,at,end,local])
    const a=w*6,gs=s.gates
    if(op.wr<6)gs[a+op.wr]=max(gs[a+op.wr],end)
    if(op.rd<6)gs[a+op.rd]=max(gs[a+op.rd],local)
    s.now=at;s.warp[w]=i+1;s.age[w]=at+1;s.port[p]=at+1;s.pipe[pipe]=local
    s.last[b]=max(s.last[b],end)
    let bound=at+op.gap
    if(i+1<code.n){
      const wait=code.ops[i+1].waits
      for(let j=0;j<wait.length;j++)bound=max(bound,gs[a+wait[j]])
    }else s.remaining[b]--
    s.ready[w]=bound
    s.note(w,at,end)
    z.lastGrant=max(z.lastGrant,at);z.issues++
  }
  function advance(s){
    while(s.choose(code,limit)){
      if(ordered||!s.order||code.ports[4*s.warp[s.index]+(s.index&3)]===32)return true
      issue(s)
    }
    return false
  }
  const q=sm.filter(advance)
  for(let i=(q.length>>1)-1;i>=0;i--)sift(q,i)
  let previous=0
  while(q.length){
    const s=q[0]
    check(s.at>=previous&&s.at<MAX,'global time')
    previous=s.at
    if(s.order===0)retire(s);else issue(s)
    if(!advance(s)){
      const last=q.pop()
      if(!q.length)break
      q[0]=last
    }
    sift(q,0)
  }
  let signature=0n
  for(const s of sm){
    s.discard(z.ticks);check(s.tail===s.head,'unreleased reads')
    signature=BigInt.asUintN(64,signature*1000003n+(BigInt(s.hi)<<32n)+BigInt(s.lo))
  }
  z.signature=signature.toString()
  z.ns=ceil(125*z.ticks/254)
  check(z.exits===tiles&&z.issues===4*tiles*code.n&&z.reads===4*tiles*arity&&z.stores===4*tiles&&
    z.refills===max(0,tiles-SM*cap)&&z.ticks>z.lastGrant&&Number.isSafeInteger(z.hold)&&
    z.ticks*DEN>=max(z.hbm,z.l2),'final counters')
  const receipt=front.receipt()
  check(receipt.replaced===z.refills&&receipt.staged<z.ticks&&receipt.left+receipt.right===tiles-z.refills,
    'dispatch counters')
  check(perLoad.every(u=>u[0]===4*tiles&&u[1]<=u[2]),'load totals')
  check(!packets||sent===packets.length,'complete log')
  return {clock:z,front:receipt,perLoad,even:front.even,lower:front.lower}
}

// Each side holds half the reported capacity. Units are 1024 B per side.
export const units=64768
export function capacity(q,placement){
  const {arity:a,tiles:n,cap}=q
  config(n,a)
  check(Number.isInteger(cap)&&cap>=1&&cap<=16,'slot limit')
  const m=min(n,SM*cap)
  const initial=min(floor(m/2),74*floor(m/148)+max(0,m%148-74))
  const baseline=(1+a)*n<=units?'fit':'miss'
  const floorSize=(a+1)*n+a*initial,union=(2*a+1)*n
  const analytic=union<=units?'fit':floorSize>units?'miss':'unknown'
  const side=p=>{
    if(p==null)return {route:analytic}
    check(p>=initial&&n-p>=initial&&Number.isInteger(p),'partition counts')
    const sizes=[(a+1)*n+a*p,(a+1)*n+a*(n-p)]
    const route=union<=units?'fit':min(...sizes)>units?'miss':'unknown'
    check(analytic==='unknown'||route===analytic,'counts are incompatible with the analytic test')
    return {route,counts:[p,n-p],sizes}
  }
  return {baseline,analytic,union,initial,floorSize,alternate:side(placement?.even),consecutive:side(placement?.lower)}
}
export function predict(q,ordered=false,trace=null){
  const mask=(1<<q.arity)-1,early=capacity(q)
  const hit=early.analytic==='fit'
  const live=play(q,hit?0:mask,ordered,trace)
  const test=capacity(q,hit?null:live)
  const pick=key=>test[key].route==='unknown'?null:live.clock
  return {test,clock:pick('alternate'),control:pick('consecutive'),live}
}
