// Executable counterpart of the two- and four-CTA cluster machines.
// Each worker has its own registers, barriers, issue slots and tensor owners.
// Workers compete for the next grid coordinate and one external transfer queue.
import {pop,need,B,U,full} from './radix.mjs?v=59'
import {zeros,array,bit,word,key,mask,args,uniform,write,scalarStep,service,sectors} from './ring.mjs?v=82'

const remote=2**24
const here=(r,a)=>remote*r+(a%remote)
const rankOf=(s,w)=>Math.floor(w/s.per)
const memory=new Set(['Tglobal','Tget','Tput'])
const shared=new Set(['Tlds','Tsts','Tmatrix','Tread','Tor','Tand','Cxor','Csend'])
const span=(len,start,count)=>Math.max(0,Math.min(len-start,count))
const destination=(s,mask)=>s.ranks.filter(r=>bit(mask,r))
const coords=(G,z)=>[G.cx*(z%G.nx),G.cy*Math.floor(z/G.nx)]

function payment(S,n,list,count,charge,credit){
  let phase=0
  for(const a of list){
    const c=S.cells.get(a)
    need(c&&count<=c.left,'phase debit')
    const net=c.bytes+charge-credit
    need(net>=0||count<c.left,'early credit exceeds final balance')
    const e=c.epoch+1
    need(!phase||phase===e,'inconsistent epochs')
    phase=e
    n.keys.push(key(a,e))
    c.left-=count;c.bytes=net
    if(!c.left&&!c.bytes){c.epoch++;c.left=c.count}
  }
  need(phase,'no receivers')
  n.ep=phase;n.ch=list[0]
}

function apply(S,w,i,x,g,n,force,old){
  const {op}=i,r=rankOf(S,w),peer=r^1,leader=r&~1,lanes=pop(g),P=S.p,G=S.global
  if(op==='Tsignal'){
    const buckets=new Map()
    for(let l=0;l<32;l++)if(bit(g,l)){
      const v=args(S,w,l,i),a=word(v),cost=v[3],j=key(a,cost)
      if(!buckets.has(j))buckets.set(j,{a,cost,k:0})
      buckets.get(j).k++
    }
    for(const {a,cost,k}of buckets.values()){
      payment(S,n,[a],k,k*cost,0)
      n.info.push(a,n.ep,k,cost)
    }
    n.ch=n.info[0];n.ep=n.info[1];return
  }
  if(op[0]==='T'&&op!=='Tfree'){
    let inst=i
    if(op==='Tbar'||op==='Tarrive'){
      need(i.args[0]>=2048&&i.args[0]%4===0,'barrier id')
      inst={...i,args:[i.args[0]+r*64,...i.args.slice(1)]}
    }
    S.alloc=S.allocations[r>>1];S.regs=S.sm[r].regs
    service(S,w,inst,x,g,n,force)
    S.allocations[r>>1]=S.alloc;S.sm[r].regs=S.regs
    if(op==='TasyncBar')n.keys.push(key(n.ch,n.ep))
    return
  }
  const v=uniform(S,w,g,i),a=word(v)
  n.info=v
  switch(op){
    case 'Tfree':
      need(!S.sm[r].released&&S.allocations[r>>1],'release')
      S.sm[r].released=true;S.allocations[r>>1]=!S.sm[peer].released;break
    case 'Cpiece':case 'Ckeep':{
      need(i.out.length===1&&(op==='Ckeep'||g===full),'partial word')
      const j=i.out[0],low=v[0]&65535
      for(let l=0;l<32;l++)if(bit(g,l)){
        const k=(32*w+l)*B+j,u=S.r[k]
        S.r[k]=op==='Ckeep'?(u>=0?u&65535:old??-1):(u>=0?((u&0xffff0000)|low)>>>0:-1)
      }
      if(op==='Cpiece')x.low.set(j,low)
      break
    }
    case 'Cdivide':{
      const [f,b]=v,shift=b===0x3f800000?0:b===0x3f000000?1:P.width===64&&b===0x3e800000?2:-1
      need(f<=0x45800000&&(!f||!shift||shift>0&&f>=0x3f800000),'floating division')
      write(S,w,g,i,[f?f-shift*2**23:0]);break
    }
    case 'Cpost':{
      const c=S.gates.get(64)||{epoch:0,bits:0}
      need(g===full&&!bit(c.bits,w)&&x.cluster===c.epoch,'cluster phase')
      n.ch=64;n.ep=++x.cluster;n.info=[r];c.bits|=1<<w
      if(pop(c.bits)===S.warps.length){c.epoch++;c.bits=0}
      S.gates.set(64,c);break
    }
    case 'Cwait':
      need(g===full&&x.cluster>0,'partial cluster wait')
      n.ch=64;n.ep=x.cluster;n.info=[r];break
    case 'Cnext':{
      const [dst,b]=v
      need(!r&&b<remote&&dst<remote&&!S.rejected,'ticket source')
      payment(S,n,S.ranks.map(j=>here(j,b)),0,0,16)
      const ok=G.cursor<G.total,[tx,ty]=ok?coords(G,G.cursor++):[0,0]
      if(ok){S.tiles++;S.work.push([tx,ty])}else S.rejected=true
      for(const j of S.ranks){
        const d=here(j,dst)
        S.mem.set(d+8,(P.salt?U-2:0)+Number(ok))
        S.mem.delete(d+12)
        if(ok){S.mem.set(d,tx);S.mem.set(d+4,ty)}
        else{S.mem.delete(d);S.mem.delete(d+4)}
      }
      n.info=[dst,S.ranks.length,+ok,tx,ty];break
    }
    case 'Cload':{
      const [dst,b,u,y,z,desc,high,mc,d1,d2]=v
      need(Math.floor(b/remote)===leader&&Math.floor(dst/remote)===r&&high===0xfe00&&[128,384].includes(desc)&&!z,'descriptor')
      const bytes=desc===128?G.panelA:G.panelB
      const dest=mc?destination(S,mc>>>16):[r]
      need(dest.includes(r),'multicast')
      payment(S,n,dest.map(j=>here(j&~1,b)),0,0,bytes)
      n.ch=b;n.dest=dest;n.info=[dst,u,y,z,desc,mc,d1,d2,bytes];break
    }
    case 'Ccommit':{
      const [b,off,bits]=v,peers=destination(S,bits)
      need(r===leader&&!off&&peers.includes(r)&&bits<2**S.ranks.length,'commit')
      payment(S,n,peers.map(j=>here(j,b)),1,0,0)
      n.ch=b;n.info=[bits];break
    }
    case 'Csend':{
      const [dst,b,value]=v
      need(lanes===1&&r===leader&&Math.floor(dst/remote)===r+1&&b===here(r+1,72),'pair allocation')
      payment(S,n,[b],0,0,4);S.mem.set(dst,value);n.info=[dst,value];break
    }
    case 'Cxor':
      need(lanes===1&&a===here(r,80),'allocator bit')
      S.mem.set(a,(S.mem.get(a)^v[3])>>>0);break
    default:throw Error('unknown cluster op '+op)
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
    const {op}=i,r=rankOf(S,w),port=4*r+w%S.per%4,unit=37*r+(op==='Tread'?33:i.size?32:8*(port%4)+i.pipe)
    let t=Math.max(S.stamp,x.ready,S.port[port],S.units[unit]),force=false
    if(x.wait)t=Math.max(t,S.bar.get(key(...x.wait)))
    if(op==='Cwait'){
      need(x.cluster,'unmatched wait')
      if((S.gates.get(64)?.epoch||0)<x.cluster)continue
      t=Math.max(t,S.bar.get(key(64,x.cluster)))
    }
    if(op==='Twait'||op==='Ttry'||op==='Tdep'){
      if(!x.next)x.next=uniform(S,w,mask(S,w,i)[1],i)
      const v=x.next
      if(op==='Tdep'){
        const retired=S.sm[r].stores
        if(v.length===2&&!v[0]&&retired.length>v[1])t=Math.max(t,retired.at(-1-v[1]))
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
function extent(p,op,v){
  if(op==='Cload'){
    const [,u,y,,desc,,,,bytes]=v
    return span(desc===128?p.rows:p.cols,y,bytes/128)*span(p.terms,u,128)
  }
  const [,x,y,z,desc,tag]=v
  need(!z&&desc===1664&&tag===65024,'store header')
  const [row,col]=p.width===64?[x,y]:[y,x]
  return 2*span(p.rows,row,p.height/2)*span(p.cols,col,p.height/8)
}

function step(S,pick,log){
  const {w,t,pc,unit,port,force}=pick,x=S.warps[w],i=S.program[pc]
  const {op,size,ctrl}=i,[m,g]=mask(S,w,i)
  const n={ch:0,ep:0,info:[],keys:[],dest:null}
  const r=rankOf(S,w),sm=S.sm[r],G=S.global,p=S.p
  x.wait=null;x.next=null
  let old
  if(g&&x.low.size){
    old=x.low.get(i.out[0])
    for(const j of i.out)x.low.delete(j)
  }
  if(op[0]==='T'||op[0]==='C'){
    for(let j=0;j<32;j++)if(bit(m,j))x.pcs[j]=pc+1
    if(g)apply(S,w,i,x,g,n,force,old)
  }else{
    const held=op==='jump'&&m!==full&&x.pcs.some(j=>j<pc)
    if(held)need(x.pcs.every(j=>j===pc||j<pc&&S.program[j].op==='sync'),'unparked lane')
    scalarStep(S,w,i,x,m,g,held)
  }
  let pos=S.end
  for(let j=0;j<32;j++)pos=Math.min(pos,x.pcs[j])
  if(S.program[pos]?.op==='sync'){
    let other=S.end
    for(let j=0;j<32;j++)if(x.pcs[j]!==pos)other=Math.min(other,x.pcs[j])
    if(other<S.end)pos=other
  }
  x.pc=pos
  let local=0,bytes=0
  if(g){
    if(memory.has(op))bytes=local=sectors(n.info,size)
    if(op==='Tasync')bytes=local=sectors(n.info,size,2)
    if(op==='Cload'||op==='Tstore')bytes=extent(p,op,n.info)
    if(shared.has(op))local=size*pop(g)
  }
  const quantum=Math.max(i.work,Math.ceil(local/(op==='Tread'?512:128)))
  const portEnd=t+quantum
  let done=portEnd
  if(bytes&&G.stream){
    const panel=G.panels&&op==='Cload'?[n.info[4],...n.info.slice(1,4)].join(','):null
    if(panel&&G.panels.has(panel)){
      const paid=G.panels.get(panel)
      S.joins++;if(t<paid)S.pending++
      done=Math.max(done,paid)
    }else{
      G.credit=Math.max(G.credit,t*G.rate)+bytes*G.khz
      need(Number.isSafeInteger(G.credit),'link clock overflow')
      const paid=Math.ceil(G.credit/G.rate)
      done=Math.max(done,paid);S.external+=bytes
      if(panel)G.panels.set(panel,paid)
    }
  }
  if(g){
    if(op==='Cload'||op==='Tstore'){
      const count=op==='Cload'?n.info[8]:p.height*p.height/8
      const dest=n.dest||[r]
      let start=t
      for(const j of dest)start=Math.max(start,S.sm[j].fabric)
      const finish=start+Math.ceil(count/128)
      for(const j of dest)S.sm[j].fabric=finish
      done=Math.max(done,finish)
      if(op==='Tstore')sm.stores.push(done)
    }
    if(op==='Tasync')x.pending=Math.max(x.pending,done)
    if(op==='TasyncBar')done=Math.max(done,x.pending)
    if(op==='Tmma'){
      need(!(r&1),'matrix owner')
      S.matrix[r>>1]=Math.max(S.matrix[r>>1],t)+G.price
      done=S.matrix[r>>1];S.atoms++
    }
    if(op==='Ccommit')done=Math.max(S.matrix[r>>1],t+1)
    for(const token of n.keys)S.post.set(token,Math.max(S.post.get(token)||0,done))
    if(op==='Tbar'||op==='Tarrive'||op==='Cpost')S.bar.set(key(n.ch,n.ep),t+1)
    if(op==='Ttry'&&n.info.at(-1)===0)S.misses++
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
  if(log)log([S.index,w,pc,m,g,n.ch,n.ep,t,done,release,bytes,portEnd,...n.info])
}

function spawn(G,program,p,index){
  const [a,b]=coords(G,index),size=G.cx*G.cy
  const threads=p.block[0],per=threads/32,w=per*size
  const r=new Float64Array(B*threads*size).fill(-1)
  for(let t=0;t<size*threads;t++){
    const rank=Math.floor(t/threads)
    r.set([t%threads,0,0,a+rank%G.cx,b+Math.floor(rank/G.cx),0,t%32,2**(t%32)-1,rank],t*B+400)
  }
  const S={p,index,global:G,program,per,r,tmp:zeros(12),poll:G.poll,ranks:array(size,r=>r),
    warps:array(w,()=>({pc:0,pcs:new Uint32Array(32),marks:[],age:0,ready:0,pending:0,gates:zeros(6),cluster:0,wait:null,next:null,low:new Map()})),
    sm:array(size,()=>({fabric:0,stores:[],released:false,regs:undefined})),
    cells:new Map(),gates:new Map(),mem:new Map(),bar:new Map(),post:new Map(),
    end:program.length+1,port:zeros(4*size),units:zeros(37*size),stamp:0,drain:0,
    joins:0,pending:0,allocations:array(size/2,()=>false),matrix:zeros(size/2),alloc:false,regs:undefined,
    rejected:false,tiles:1,work:[[a,b]],external:0,atoms:0,misses:0,bytes:0,grants:0,pick:null}
  for(let j=0;j<size;j++){
    const k=j*remote
    S.cells.set(k+72,{count:1,left:1,bytes:0,epoch:1-j%2})
    S.mem.set(k+80,0);S.mem.set(k+92,0)
  }
  S.pick=first(S)
  return S
}
// The minimum key is (next tick, worker number). A worker can issue
// another instruction on the same tick before its successor can overtake it.
export function cooperative(p,mode='stream',poll=true,log=null){
  const [sms,khz,bus,mem]=p.geometry,[cx,cy]=p.cluster
  const nx=p.grid[0]/cx,ny=p.grid[1]/cy,size=cx*cy,total=nx*ny,n=Math.min(total,Math.floor(sms/size))
  const w=p.block[0]*size/32
  need([2,4].includes(size)&&Number.isInteger(nx)&&Number.isInteger(ny)&&n>0&&w<=32&&p.grid[2]===1,'geometry')
  need(['stream','local','cold'].includes(mode),'memory rule')
  const work=BigInt(p.height)*BigInt(p.width)*32n*BigInt(sms)*BigInt(khz)*1000n
  const dense=BigInt(p.dense),price=Number((work+dense-1n)/dense),short=p.width===64
  const G={cx,cy,nx,total,cursor:n,poll,khz,rate:2*mem*bus/8,credit:0,price,
    panelA:p.height*128/(short?2:size),panelB:8192/(short?size:1),
    stream:mode!=='local',panels:mode==='cold'?new Map():null}
  const program=p.program.map(([op,pipe,work,size,ctrl,g,n,...a],pc)=>({pc,op,pipe,work,size,ctrl,g,out:a.slice(0,n),args:a.slice(n)}))
  const ws=array(n,j=>spawn(G,program,p,j))
  const heap=Array.from(ws,({pick,index})=>pick.t*n+index).sort((a,b)=>a-b)
  let count=0,last=0
  while(heap.length){
    const k=heap[0],j=k%n,S=ws[j],pick=S.pick
    need(k>=last&&pick.t===Math.floor(k/n)&&++count<=200000*total,'global order')
    last=k
    try{step(S,pick,log);S.pick=first(S)}
    catch(e){throw Error('Worker '+j+' warp '+pick.w+' pc '+pick.pc+' at tick '+pick.t+' · '+e.message)}
    let v
    if(S.pick)v=S.pick.t*n+j
    else{
      need(!S.allocations.some(Boolean)&&S.rejected&&S.sm.every(sm=>sm.released),'worker did not retire')
      need([...S.gates.values()].every(g=>!g.bits)&&[...S.cells.values()].every(c=>c.left===c.count&&!c.bytes),'protocol incomplete')
      need(S.atoms===S.tiles*(size/2)*(p.terms/32),'matrix count')
      v=heap.pop()
      if(!heap.length)break
    }
    let at=0
    while(2*at+1<heap.length){
      let c=2*at+1
      if(c+1<heap.length&&heap[c+1]<heap[c])c++
      if(heap[c]>=v)break
      heap[at]=heap[c];at=c
    }
    heap[at]=v
  }
  const sum=field=>ws.reduce((n,q)=>n+q[field],0)
  const nsFor=t=>Math.ceil(t*1e6/khz)
  const workers=ws.map(q=>{
    const t=Math.max(q.stamp+1,q.drain)
    return [t,nsFor(t),q.grants,q.bytes,q.misses,price,Math.max(...q.matrix),Math.max(...q.sm.map(sm=>sm.fabric)),
      q.external,q.joins,q.pending,q.atoms,q.tiles]
  })
  const ticks=Math.max(...workers.map(a=>a[0])),ns=nsFor(ticks),logical=sum('bytes'),external=sum('external')
  need(G.cursor===total&&count===sum('grants')&&sum('tiles')===total&&sum('atoms')===total*(size/2)*(p.terms/32),'grid coverage')
  need(external<=logical&&external*khz<=G.credit&&G.credit<=ticks*G.rate,'link envelope')
  const summary=[n,ticks,ns,count,logical,external,sum('joins'),sum('pending'),G.credit,sum('atoms'),total]
  return {summary,workers,ticks,ns,w,grid:n,issues:count,request_bytes:logical,tiles:total,work:ws.map(q=>q.work),
    conditions:['cooperative']}
}
