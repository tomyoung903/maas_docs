// Per-lane JS counterpart to Flight.Ring and Flight.Ring.Clock.
// Predictions require only the program, its resource classes and launch geometry.
import {scalar,collect,pop,read,markStep,need,marks,comb,B,U,full} from './radix.mjs?v=59'

const zeros=n=>new Float64Array(n)
const array=(n,f)=>Array.from({length:n},(_,j)=>f(j))
const bit=(v,i)=>v>>>i&1
const word=([a,b,c])=>(a+b+c)>>>0
const ext=([a,b,d])=>(a+d>>>0)+U*((b+Math.floor((a+d)/U)-(d>=U/2?1:0))>>>0)
const key=(a,b)=>a+'_'+b
const sharedOps=new Set(['Tlds','Tsts','Tmatrix','Tread','Tor','Tand'])
const laneOps=new Set(['Tlds','Tglobal','Tout','Tmatrix','Tsts','Tasync','Tput','Tget','Tpred','Tall','Tunequal'])
const posts=new Set(['Tload','Tsignal','Tcommit','Tnext','TasyncBar'])
const same=(a,b)=>a.length===b.length&&a.every((v,i)=>b[i]===v)
const noop=new Set(['Tdrop','Tstore','Tmma','Tflush','Tdep','Tprefetch'])
function mask(S,w,inst){
  const x=S.warps[w]
  let m=0,g=0
  for(let l=0;l<32;l++)if(x.pcs[l]===x.pc){
    const b=read(S.r,(w*32+l)*B,inst.g)
    need(b===0||b===1,'unknown predicate at '+x.pc)
    m=(m|1<<l)>>>0
    if(b)g=(g|1<<l)>>>0
  }
  return [m,g]
}
function args(S,w,l,i){
  const k=B*(32*w+l)
  return i.args.map((id,j)=>{
    const v=read(S.r,k,id)
    need(v>=0||i.op==='Tput'&&j===4,'operand '+w+' '+i.pc+' '+j)
    return v
  })
}
function uniform(S,w,g,i){
  let values=null
  for(let l=0;l<32;l++)if(bit(g,l)){
    const v=args(S,w,l,i)
    if(!values)values=v
    else need(same(v,values),'nonuniform register at '+i.pc)
  }
  return values||[]
}
function write(S,w,mask,i,vs){
  for(let l=0;l<32;l++)if(bit(mask,l)){
    const k=(32*w+l)*B
    for(let j=0;j<i.out.length;j++)if(i.out[j]<400)S.r[k+i.out[j]]=vs[j]??-1
  }
}
function scalarStep(S,w,i,x,m,g,held=false){
  const {op,args,out}=i,k=32*w*B
  if(marks.has(op))markStep(S,w,i,x,x.pc,m,g)
  else if(comb.has(op))collect(i,S.r,k,g)
  else if(op==='stop')need(!g,'unreachable stop')
  else if(op==='kill')write(S,w,g,i,[])
  else if(op==='sync')need(g===0||g===full,'partial warp')
  else if(op!=='jump'&&op!=='jumpAny'&&op!=='exit'&&op!=='skip'){
    for(let l=0;l<32;l++)if(bit(g,l))scalar(i,S.r,k+l*B,S.tmp)
  }
  for(let l=0;l<32;l++)if(bit(m,l)){
    let to=x.pc+1
    if(op==='jumpAny'&&g)to=read(S.r,k,args[0])
    else if((op==='jump'||op==='exit')&&bit(g,l)){
      const pred=args.length?read(S.r,k+l*B,args[op==='jump'?1:0]):1
      need(pred>=0,'branch predicate')
      if(pred)to=op==='exit'?S.end:read(S.r,k+l*B,args[0])
    }
    need(to>=0&&(to>x.pc||m===full||held),'partial back edge')
    x.pcs[l]=to
  }
}
function perLane(S,w,i,g,n){
  const {op}=i
  let first=null,all=true
  const declared=new Map()
  for(let l=0;l<32;l++)if(bit(g,l)){
    const v=args(S,w,l,i),a=word(v),d=[]
    if(op==='Tglobal'||op==='Tout'){
      const j=ext(v)
      need(j%(op==='Tout'?2:4)===0,'global alignment')
      n.info.push(j);if(op==='Tglobal')d.push(0x3f800000)
    }else if(op==='Tasync'){
      const j=ext(v.slice(1)),q=word(v.slice(4)),size=v[0]
      need(size&&size%4===0&&j%size===0&&q%size===0,'copy alignment')
      n.info.push(j,q)
      for(let b=0;b<size;b+=4)S.mem.set(q+b,0x3f800000)
    }else if(op==='Tget'||op==='Tput'){
      const len=v[3],p=2**36+w*32*len+32*a+4*l
      need(!(a%4)&&a+4<=len,'stack extent')
      n.info.push(p)
      if(op==='Tget')d.push(S.mem.get(p)??-1)
      else if(v[4]<0){S.mem.delete(p);n.ch++}
      else S.mem.set(p,v[4])
    }else if(op==='Tpred'){
      for(const b of v.slice(1))d.push(bit(v[0],b))
    }else if(op==='Tall')all=all&&v[0]===1
    else if(op==='Tunequal'){
      if(first===null)first=v[0]
      need(first===v[0],'mixed barrier')
    }else{
      n.info.push(a)
      if(op==='Tlds'){
        need(!(a%v[3]),'shared alignment')
        for(let j=0;j<i.out.length;j++)d.push(S.mem.get(a+4*j)??(a+4*j===92?0:-1))
      }else if(op==='Tsts'){
        need(a%v[3]===0&&(!declared.has(a)||declared.get(a)===v[4]),'store disagreement')
        declared.set(a,v[4]);S.mem.set(a,v[4])
      }else need(op==='Tmatrix','invalid lane op')
    }
    if(i.out.length)write(S,w,1<<l,i,d)
  }
  if(op==='Tall')write(S,w,full,i,[+all])
  if(op==='Tunequal')write(S,w,g,i,[0,first])
}
function pay(S,n,a,count,charge,paid){
  const c=S.cells.get(a)
  need(c&&count<=c.left&&paid<=charge+c.bytes,'phase debit')
  n.ep=c.epoch+1;n.ch=a
  c.left-=count;c.bytes+=charge-paid
  if(!c.left&&!c.bytes){c.epoch++;c.left=c.count}
}
function service(S,w,i,x,g,n,force){
  if(laneOps.has(i.op))return perLane(S,w,i,g,n)
  const v=uniform(S,w,g,i),a=word(v),lanes=pop(g)
  n.info=v
  switch(i.op){
    case 'Tbar':case 'Tarrive':{
      const [j,size]=v
      const c=S.gates.get(j)||{size,bits:0,epoch:0}
      need(g===full&&size>0&&size%32===0&&size===c.size&&!bit(c.bits,w),'named barrier')
      n.ch=j;n.ep=c.epoch+1;c.bits|=1<<w
      if(32*pop(c.bits)===size){c.epoch++;c.bits=0}
      S.gates.set(j,c)
      if(i.op==='Tbar')x.wait=[j,n.ep]
      break
    }
    case 'TregGet':case 'TregGive':{
      const [target,start,threads]=v,prev=x.limit??start,held=S.regs??(start*threads)
      need(g===full&&target%8===0&&start%8===0&&target<=256&&held>=32*prev&&held<=65536,'register pool')
      const request=held+32*(target-prev),ok=request<=65536
      if(i.op==='TregGet')write(S,w,g,i,[+ok])
      else need(target<=prev&&ok,'invalid release')
      if(ok){S.regs=request;x.limit=target}
      n.info=[...v,prev,held,+ok];break
    }
    case 'Tinit':{
      const count=2**20-v[3]/2
      need(v[3]%2===0&&count>0&&count<2**20&&v[4]===v[3]*1024&&!(a%8)&&!S.cells.has(a),'mbarrier init')
      S.cells.set(a,{count,left:count,bytes:0,epoch:0})
      n.ch=a;n.info=[count];break
    }
    case 'TasyncBar':pay(S,n,a,lanes,0,0);n.info=[lanes,0];break
    case 'Tsignal':pay(S,n,a,lanes,v[3]*lanes,0);n.info=[lanes,v[3]];break
    case 'Ttry':case 'Twait':{
      const c=S.cells.get(a),phase=c.epoch%2!==(v[3]>>>31),ok=phase&&!force
      need(ok||S.poll&&i.op==='Ttry','premature wake')
      n.ep=c.epoch+ +!phase;n.ch=a;n.info=[v[3],+ok]
      write(S,w,g,i,[+ok]);break
    }
    case 'Tnext':{
      pay(S,n,v[1],0,0,16)
      for(let j=0;j<4;j++)S.mem.set(v[0]+4*j,0)
      n.info=[v[0]];break
    }
    case 'Tload':{
      need(v[6]===0xfe00&&v[5]%128===0,'tile descriptor')
      const size=S.p.params[v[5]%512===128?1:2]
      pay(S,n,v[1],0,0,size)
      n.info=[v[0],...v.slice(2),size];break
    }
    case 'Tcommit':need(!v[1],'multicast');pay(S,n,v[0],1,0,0);n.info=[];break
    case 'Talloc':need(!S.alloc&&lanes===1&&v[0]&&v[0]<=16,'allocation');S.alloc=true;write(S,w,g,i,[1,0]);break
    case 'Tfree':need(S.alloc,'tensor release');S.alloc=false;break
    case 'Treduction':write(S,w,g,i,[v[0]]);break
    case 'Tread':write(S,w,g,i,[]);break
    case 'Tor':case 'Tand':{
      const old=S.mem.get(a)||0,r=v.at(-1)
      S.mem.set(a,(i.op==='Tor'?r|old:r&old)>>>0);break
    }
    default:need(noop.has(i.op),'unsupported '+i.op)
  }
}
function first(S){
  let pick=null,done=0
  for(let w=0;w<S.warps.length;w++){
    const x=S.warps[w],pc=x.pc
    if(pc===S.end){need(!x.marks.some(Boolean),'unclosed mark');done++;continue}
    if(x.wait&&S.gates.get(x.wait[0]).epoch<x.wait[1])continue
    const i=S.program[pc]
    need(!!i,'no instruction at '+pc)
    const {op}=i,port=w%4,unit=op==='Tread'?33:i.size?32:8*port+i.pipe
    let t=Math.max(S.stamp,x.ready,S.port[port],S.units[unit]),force=false
    if(x.wait)t=Math.max(t,S.bar.get(key(...x.wait)))
    if(op==='Twait'||op==='Ttry'||op==='Tdep'){
      if(!x.next)x.next=uniform(S,w,mask(S,w,i)[1],i)
      const v=x.next
      if(op==='Tdep'){
        if(v.length===2&&!v[0]&&S.stores.length>v[1])t=Math.max(t,S.stores.at(-1-v[1]))
      }else if(v.length){
        const a=word(v),c=S.cells.get(a),poll=S.poll&&op==='Ttry'
        need(c&&v.length===4,'unknown phase')
        if(c.epoch%2===(v[3]>>>31)){
          if(!poll)continue
        }else{
          const time=S.post.get(key(a,c.epoch))||0
          if(poll)force=t<time
          else t=Math.max(t,time)
        }
      }
    }
    if(!pick||t<pick.t||t===pick.t&&x.age<pick.age)pick={w,pc,unit,port,t,age:x.age,force}
  }
  need(pick||done===S.warps.length,'no runnable warp')
  return pick
}
function sectors(xs,size,stride=1){
  const distinct=new Set()
  for(let j=0;j<xs.length;j+=stride){
    const a=xs[j]
    for(let q=Math.floor(a/32);q<=Math.floor((a+size-1)/32);q++)distinct.add(q)
  }
  return 32*distinct.size
}
function step(S,pick,log){
  const {w,t,pc,unit,port,force}=pick,x=S.warps[w],i=S.program[pc]
  const {op,size,ctrl}=i,[m,g]=mask(S,w,i)
  const n={ch:0,ep:0,info:[]}
  x.wait=null;x.next=null
  if(op[0]==='T'){
    for(let j=0;j<32;j++)if(bit(m,j))x.pcs[j]=pc+1
    if(g)service(S,w,i,x,g,n,force)
  }else scalarStep(S,w,i,x,m,g)
  x.pc=Math.min(...x.pcs)
  let local=0,request=0,start=t
  if(g){
    if(op==='Tglobal'||op==='Tout'||op==='Tput'||op==='Tget')request=local=sectors(n.info,size)
    if(op==='Tasync')request=local=sectors(n.info,size,2)
    if(op==='Tload')request=n.info.at(-1)
    if(op==='Tstore')request=S.p.params[3]
    if(sharedOps.has(op))local=size*pop(g)
  }
  let bytes=request*S.copies
  if(request&&S.p.edge){
    const [rows,height]=S.p.edge,[nx,ny]=S.p.grid
    need(height>0&&rows>0&&nx===Math.ceil(rows/height)&&S.copies===nx*ny,'boundary extent')
    const left=op==='Tload'&&n.info[4]===128||op==='Tasync'&&size!==4
    const right=op==='Tload'&&n.info[4]===384||op==='Tasync'&&size===4
    if(left){
      const each=op==='Tload'?128:4
      const live=Math.min(height,rows-S.coord[0]*height)
      need(request===(op==='Tload'?height:live)*each,'row panel')
      bytes=rows*each*(S.share?1:ny)
      if(op==='Tasync')local=height*each
    }else if(right){
      need(request===(op==='Tload'?128*128:32),'column panel')
      bytes=request*ny*(S.share?1:nx)
    }else if(op==='Tstore'){
      need(request===8192&&request%height===0,'tile store')
      bytes=rows*(request/height)*ny
    }else need(op==='Tput'||op==='Tget','uncategorized grid request')
  }
  const quantum=Math.max(i.work,Math.ceil(local/(op==='Tread'?512:128)))
  const portEnd=t+quantum
  let done=portEnd
  if(bytes&&S.stream){
    S.credit=Math.max(S.credit,t*S.rate)+bytes*S.khz
    need(Number.isSafeInteger(S.credit),'link precision')
    done=Math.max(done,Math.ceil(S.credit/S.rate))
  }
  if(g){
    const token=key(n.ch,n.ep)
    if(op==='Tload'||op==='Tstore'){
      start=Math.max(S.fabric,t);S.fabric=start+Math.ceil(request/128)
      done=Math.max(done,S.fabric)
      if(op==='Tstore')S.stores.push(done)
      S.transfers.push([start,S.fabric,t,done,w,request,op,n.ch,n.ep,pc])
    }
    if(op==='Tasync')x.scale=Math.max(x.scale,done)
    if(op==='TasyncBar')done=Math.max(done,x.scale)
    if(op==='Tmma'){
      start=Math.max(S.matrix,t);done=S.matrix=start+S.price
      S.atoms.push([start,done,t,done,w,0,op,n.ch,n.ep,pc])
    }
    if(op==='Tcommit')done=Math.max(S.matrix,t+1)
    if(posts.has(op))S.post.set(token,Math.max(S.post.get(token)||0,done))
    if(op==='Tbar'||op==='Tarrive')S.bar.set(token,t+1)
    if(op==='Ttry'&&n.info.at(-1)===0)S.misses.push([t,w,n.ch,n.ep])
    if(op==='Twait'||op==='Ttry')S.tests++
  }
  const wr=ctrl>>5&7,rd=ctrl>>8&7
  need(wr!==6&&rd!==6,'scoreboard')
  if(wr<6)x.gates[wr]=Math.max(x.gates[wr],done)
  if(rd<6)x.gates[rd]=Math.max(x.gates[rd],portEnd)
  let release=t+Math.max(1,ctrl&15)
  const waits=S.program[x.pc]?.ctrl>>>11
  for(let j=0;j<6;j++)if(bit(waits,j))release=Math.max(release,x.gates[j])
  x.ready=release;x.age=t+1
  S.stamp=t;S.drain=Math.max(S.drain,done);S.port[port]=t+1;S.units[unit]=portEnd;S.bytes+=bytes;S.grants++
  S.activity[w].push(t)
  if(log)log([w,pc,m,g,n.ch,n.ep,t,done,release,request,portEnd,...n.info])
}
export function ring(p,stream=true,poll=true,log=null,coord=[0,0,0],share=false){
  const [sms,khz,bus,mem]=p.geometry,[copies,,,,ops,dense]=p.params
  const price=Number((BigInt(ops)*BigInt(sms)*BigInt(khz)*1000n+BigInt(dense)-1n)/BigInt(dense))
  const threads=p.block[0],w=threads/32
  need(copies<=sms&&copies>0&&Number.isInteger(w)&&w<=32,'cohort')
  const program=p.program.map(([op,pipe,work,size,ctrl,g,n,...a],pc)=>({pc,op,pipe,work,size,ctrl,g,out:a.slice(0,n),args:a.slice(n)}))
  const r=new Float64Array(B*threads).fill(-1)
  for(let tid=0;tid<threads;tid++)r.set([tid,0,0,...coord,tid%32,2**(tid%32)-1],tid*B+400)
  const S={p,stream,poll,coord,share,program,copies,price,khz,rate:2*mem*bus/8,r,tmp:zeros(12),
    warps:array(w,()=>({pc:0,pcs:new Uint32Array(32),marks:[],age:0,ready:0,scale:0,gates:zeros(6)})),
    cells:new Map(),gates:new Map(),mem:new Map(),bar:new Map(),post:new Map(),
    end:program.length+1,port:zeros(4),units:zeros(37),stamp:0,drain:0,fabric:0,matrix:0,credit:0,
    stores:[],transfers:[],atoms:[],activity:array(w,()=>[]),misses:[],bytes:0,grants:0,tests:0}
  for(;;){
    const e=first(S)
    if(!e)break
    need(S.grants<100000,'step budget')
    try{step(S,e,log)}catch(err){throw Error('warp '+e.w+' pc '+e.pc+' tick '+e.t+' · '+err.message)}
  }
  need(!S.alloc&&[...S.gates.values()].every(c=>!c.bits)&&[...S.cells.values()].every(c=>c.left===c.count&&!c.bytes),'incomplete protocol')
  const ticks=Math.max(S.stamp+1,S.drain),ns=Math.ceil(ticks*1000000/khz)
  const summary=[ticks,ns,S.grants,S.bytes,S.misses.length,price,S.matrix,S.fabric]
  return {summary,ticks,ns,w,grid:copies,issues:S.grants*copies,request_bytes:S.bytes,tests:S.tests,
    transfers:S.transfers,atoms:S.atoms,activity:S.activity,misses:S.misses,conditions:['tensor']}
}
export async function getRings(){
  const r=await fetch('./ring-code.json?v=59')
  if(!r.ok)throw Error('Missing tensor programs')
  return r.json()
}
export {zeros,array,bit,word,ext,key,mask,args,uniform,write,scalarStep,service,sectors}
