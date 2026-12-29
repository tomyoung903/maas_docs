// Paired-block instruction interpreter. All operands and control flow
// are evaluated from static virtual code, independently of the GPU samples.
import {read,pop,need,B,U,full} from './radix.mjs?v=59'
import {zeros,array,bit,word,ext,key,mask,args,uniform,write,scalarStep,service,sectors} from './ring.mjs?v=61'

const remote=2**24
const posts=new Set(['Cload','Tsignal','Ccommit','Csend','Aexpect','Acomplete'])
const memory=new Set(['Tglobal','Aglobal','Astore','Tget','Tput'])
const shared=new Set(['Tlds','Tsts','Cwrite','Tread','Atwrite','Tor','Tand','Cxor','Csend'])
const matrixPort=o=>o==='Tread'||o==='Atwrite'
const rankOf=(S,w)=>Math.floor(w/S.per)
const fence=(S,p)=>S.program[p]?.op==='sync'||S.mla&&S.program[p]?.op==='join'
function give(S,n,a,count,bill,credit){
  const c=S.cells.get(a)
  need(c&&count<=c.left,'phase debit')
  const net=c.bytes+bill-credit
  need(net>=0||count<c.left,'early credit exceeds final balance')
  if(credit&&net<0)S.early++
  n.ep=c.epoch+1;n.ch=a
  c.left-=count;c.bytes=net
  if(!c.left&&!c.bytes){c.epoch++;c.left=c.count}
}
function special(S,w,i,x,g,n){
  const op=i.op,params=S.p.params
  for(let l=0;l<32;l++)if(bit(g,l)){
    const v=args(S,w,l,i),a=v[0]
    let d
    if(op==='Acopy'){
      const src=ext(v.slice(1)),q=word(v.slice(4)),pred=v[7]
      need((a===4||a===16)&&q%a===0&&src%a===0&&pred<=1,'copy')
      if(a===4){
        const page=(src-params[2])/4
        need(!pred||page>=0&&page<params[0]*params[7],'page table')
        S.mem.set(q,pred?page:0)
      }
      n.info.push(src,q,pred)
    }else if(op==='Aglobal'||op==='Astore'){
      const src=ext(v)
      need(!(src%4),'word alignment')
      if(op==='Aglobal'){
        need(src>=params[1]&&src<params[1]+4*params[0],'sequence')
        d=params[6]
      }
      n.info.push(src)
    }else if(op==='Aregular')d=0
    else if(op==='AjumpTable'){
      need(!(a%4)&&1+a/4<v.length,'dispatch')
      d=v[1+a/4];n.info.push(a)
    }else if(op==='Abrx'){
      need(a%16===0&&a/16<S.program.length,'branch')
      x.pcs[l]=a/16;n.info.push(a/16)
    }else if(op==='Ahalf'){
      need(v[1]===0x3f000000&&a<U/2&&(!a||a>=2**24),'normal half')
      d=Math.max(0,a-2**23)
    }else if(op==='Azero'){
      need(a>0,'clz');d=Math.clz32(a)
    }else if(op==='Areverse'){
      d=0;for(let j=0;j<32;j++)d=2*d+bit(a,j)
    }else if(op==='i2srp'){
      need(a>0&&a<2**31&&!(a&(a-1)),'power of two')
      d=(127+31-Math.clz32(a))*2**23
    }else if(op==='abs')d=a>=2**31?U-a:a
    else need(op==='Agroup','unknown extension '+op)
    if(i.out.length)write(S,w,1<<l,i,[d])
  }
}
function apply(S,w,i,x,g,n,force){
  const o=i.op,r=rankOf(S,w),lanes=pop(g)
  if(o==='Tbar'||o==='Tarrive'){
    need(i.args[0]>=2048&&i.args[0]%4===0,'named barrier id')
    return service(S,w,{...i,args:[i.args[0]+r*64,...i.args.slice(1)]},x,g,n,force)
  }
  if(o==='Cwrite')return service(S,w,{...i,op:'Tmatrix'},x,g,n,force)
  if(o[0]==='T'&&o!=='Tsignal'&&o!=='Tfree')return service(S,w,i,x,g,n,force)
  if(o==='Agroup'||o[0]==='A'&&!['Acomplete','Aexpect','Amma','Atwrite'].includes(o)||o==='abs'||o==='i2srp')
    return special(S,w,i,x,g,n)
  const v=uniform(S,w,g,i),a=word(v)
  n.info=v
  switch(o){
    case 'Tsignal':give(S,n,a,lanes,v[3]*lanes,0);n.info=[lanes,v[3]];break
    case 'Aexpect':case 'Acomplete':
      give(S,n,a,0,o==='Aexpect'?lanes:0,o==='Acomplete'?lanes:0);n.info=[lanes];break
    case 'Cpost':{
      const f=S.gates.get(64)||{epoch:0,bits:0}
      need(g===full&&!bit(f.bits,w)&&x.cluster===f.epoch,'cluster epoch')
      n.ch=64;n.ep=++x.cluster;n.info=[r];f.bits|=1<<w
      if(pop(f.bits)===S.warps.length){f.epoch++;f.bits=0}
      S.gates.set(64,f);break
    }
    case 'Cwait':
      need(g===full,'partial wait');n.ch=64;n.ep=x.cluster;n.info=[r];break
    case 'Cload':{
      const [dest,slot,col,row,z,desc,tag,mc]=v
      const size=desc===64?S.p.params[1]:desc===256?S.p.params[2]:[448,640].includes(desc)?512:0
      need(tag===0xfe00&&slot<remote&&Math.floor(dest/remote)===r&&size&&mc===(desc===640?3*65536:0),'copy descriptor')
      const bill=(mc?2:1)*size
      give(S,n,slot,0,0,bill)
      n.info=[dest,col,row,z,desc,mc,bill,size];break
    }
    case 'Ccommit':{
      const [slot,offset,mc]=v
      need(!r&&!offset&&slot<remote&&mc===3,'peer target')
      const peer={}
      give(S,n,slot,1,0,0);give(S,peer,remote+slot,1,0,0)
      need(n.ep===peer.ep,'peer epoch')
      n.info=[mc];break
    }
    case 'Csend':{
      const [dest,b,value]=v
      need(!r&&lanes===1&&dest===remote+(S.mla?1024+0x34800:1144)&&b===remote+72,'peer allocation')
      give(S,n,b,0,0,4);S.mem.set(dest,value);n.info=[dest,value];break
    }
    case 'Cxor':
      need(lanes===1&&a===remote*r+80,'allocator bit')
      S.mem.set(a,(S.mem.get(a)^v[3])>>>0);break
    case 'Tfree':
      need(!S.sm[r].released&&S.alloc,'release')
      S.sm[r].released=true;S.alloc=!S.sm[1-r].released;break
    default:need(['Amma','Cscale','Atwrite'].includes(o),'bad op '+o)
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
    const {op}=i,r=rankOf(S,w),port=4*r+w%S.per%4,unit=37*r+(matrixPort(op)?33:i.size?32:8*(port%4)+i.pipe)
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
        const retired=S.mla?x.committed:S.sm[r].stores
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
function extent(S,o,v){
  const [,,,,,,m,n,k]=S.p.params
  const span=(a,p,q)=>Math.max(0,Math.min(a-p,q))
  const [,x,y,z,desc]=v
  if(o==='Tstore'){
    need(z===832&&desc===65024,'output descriptor')
    return S.padded?S.p.params[3]:2*span(m,y,128)*span(n,x,32)
  }
  if(S.padded)return v[7]
  if(desc===64||desc===256)return span(desc===64?m:n,y,128)*span(k,x,128)
  need(!x,'scale position')
  return y*128<(desc===448?m:n)&&z*128<k?512:0
}
function price(S,flops){
  const [sms,khz]=S.p.geometry
  const peak=2n*BigInt(S.p.params[5])
  return Number((BigInt(flops)*BigInt(sms)*BigInt(khz)*1000n+peak-1n)/peak)
}
function step(S,pick,log){
  const {w,t,pc,unit,port,force}=pick,x=S.warps[w],i=S.program[pc]
  const {op,size,ctrl}=i,[m,g]=mask(S,w,i)
  const n={ch:0,ep:0,info:[]}
  const r=rankOf(S,w),sm=S.sm[r]
  x.wait=null;x.next=null
  if(['T','C','A'].includes(op[0])||op==='abs'||op==='i2srp'){
    for(let j=0;j<32;j++)if(bit(m,j))x.pcs[j]=pc+1
    if(g)apply(S,w,i,x,g,n,force)
  }else{
    const held=op==='jump'&&x.pcs.some(j=>j<pc)
    if(held)need(x.pcs.every(j=>j===pc||j<pc&&fence(S,j)),'unparked lane')
    scalarStep(S,w,i,x,m,g,held)
  }
  x.pc=Math.min(...x.pcs)
  if(fence(S,x.pc)&&x.pcs.some(j=>j!==x.pc))x.pc=Math.min(...x.pcs.filter(j=>j!==x.pc))
  let local=0,request=0,start=t
  if(g){
    if(memory.has(op))request=local=sectors(n.info,size)
    if(op==='Acopy'){
      request=sectors(n.info.filter((x,j)=>j%3===0&&n.info[j+2]),size)
      local=pop(g)*size
    }
    if(op==='Cload'||op==='Tstore')request=extent(S,op,n.info)
    if(shared.has(op))local=size*pop(g)
  }
  const bytes=request*S.copies
  const quantum=Math.max(i.work,Math.ceil(local/(matrixPort(op)?512:128)))
  const portEnd=t+quantum
  let done=portEnd
  if(bytes&&S.stream){
    S.credit=Math.max(S.credit,t*S.rate)+bytes*S.khz
    need(Number.isSafeInteger(S.credit),'link precision')
    done=Math.max(done,Math.ceil(S.credit/S.rate))
  }
  if(g){
    const token=key(n.ch,n.ep)
    if(op==='Cload'||op==='Tstore'){
      const volume=op==='Cload'?n.info[6]:S.p.params[3]
      start=Math.max(sm.fabric,t);sm.fabric=start+Math.ceil(volume/128)
      done=Math.max(done,sm.fabric)
      if(op==='Tstore')sm.stores.push(done)
      S.transfers.push([start,sm.fabric,t,done,w,request,op,n.ch,n.ep,pc,volume,op==='Cload'?6*(n.ep-1)+(n.ch-1024)/8:-2])
    }
    if(op==='Cscale'){
      need(!r,'scale owner');S.scales=Math.max(S.scales,t)+4
      done=Math.max(done,S.scales)
    }
    if(op==='Acopy'){
      x.pending=Math.max(x.pending,done)
      S.transfers.push([t,portEnd,t,done,w,request,op,n.ch,n.ep,pc,local,w%S.per===7?-1:x.committed.length-12])
    }
    if(op==='Agroup'){
      x.committed.push(Math.max(x.committed.at(-1)||0,x.pending,done))
      x.pending=0
    }
    if(op==='Acomplete'){done=Math.max(done,x.pending);x.pending=0}
    if(op==='Tmma'||op==='Amma'){
      need(!r,'matrix owner')
      const d=n.info[6],ops=op==='Tmma'?S.p.params[4]:2*16*(d>>>24&31)*8*(d>>>17&63)*16
      need(ops>0,'matrix shape')
      start=Math.max(S.matrix,S.scales,t)
      done=S.matrix=start+price(S,ops);S.work+=ops
      S.atoms.push([start,done,t,done,w,0,op,n.ch,n.ep,pc,ops,op==='Tmma'?Math.floor(S.atoms.length/4):S.atoms.length<36?Math.floor(S.atoms.length/4):9+Math.floor((S.atoms.length-36)/2)])
    }
    if(op==='Ccommit')done=Math.max(S.matrix,t+1)
    if(posts.has(op)){
      const last=Math.max(S.post.get(token)||0,done)
      S.post.set(token,last)
      if(op==='Ccommit')S.post.set(key(remote+n.ch,n.ep),last)
    }
    if(op==='Tbar'||op==='Tarrive'||op==='Cpost')S.bar.set(token,t+1)
    if(op==='Ttry'&&n.info.at(-1)===0)S.misses.push([t,w,n.ch,n.ep])
    if(op==='Twait'||op==='Ttry')S.tests++
    if(op==='Astore')S.writes.push([t,done,w,request,pc])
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
export function cluster(p,mode='stream',poll=true,log=null,coord=[0,0,0]){
  const [sms,khz,bus,mem]=p.geometry,[copies]=p.params
  const threads=p.block[0],per=threads/32,w=2*per,mla=per===8
  need(['stream','local','padded'].includes(mode)&&(!mla||mode!=='padded'),'memory policy')
  need(p.cluster[0]===2&&2*copies<=sms&&copies>0&&(mla||per===6),'launch geometry')
  const program=p.program.map(([op,pipe,work,size,ctrl,g,n,...a],pc)=>({pc,op,pipe,work,size,ctrl,g,out:a.slice(0,n),args:a.slice(n)}))
  const r=new Float64Array(B*threads*2).fill(-1)
  for(let t=0;t<2*threads;t++)r.set([t%threads,0,0,coord[0]+Math.floor(t/threads),coord[1],coord[2],t%32,2**(t%32)-1],t*B+400)
  const S={p,stream:mode!=='local',padded:mode==='padded',poll,program,copies,mla,per,khz,rate:2*mem*bus/8,r,tmp:zeros(12),
    warps:array(w,()=>({pc:0,pcs:new Uint32Array(32),marks:[],age:0,ready:0,pending:0,committed:[],gates:zeros(6),cluster:0})),
    sm:array(2,()=>({fabric:0,stores:[],released:false})),
    cells:new Map(),gates:new Map(),mem:new Map(),bar:new Map(),post:new Map(),
    end:program.length+1,port:zeros(8),units:zeros(74),stamp:0,drain:0,scales:0,matrix:0,credit:0,
    work:0,transfers:[],atoms:[],writes:[],activity:array(w,()=>[]),misses:[],bytes:0,grants:0,tests:0,early:0}
  for(let j=0;j<2;j++){
    const k=j*remote
    S.cells.set(k+72,{count:1,left:1,bytes:0,epoch:1-j})
    S.mem.set(k+80,0);S.mem.set(k+92,0)
  }
  for(;;){
    const e=first(S)
    if(!e)break
    need(S.grants<200000,'step budget')
    try{step(S,e,log)}catch(err){throw Error('warp '+e.w+' pc '+e.pc+' tick '+e.t+' · '+err.message)}
  }
  for(const [k,c]of S.gates)if(c.bits){
    need(mla&&k<32&&!program.some(i=>i.op==='Tbar'&&(i.args[0]<2048||i.args[0]===2048+4*(k%16))),'partial barrier')
  }
  need(!S.alloc&&S.sm.every(x=>x.released)&&S.warps.every(x=>!x.pending)&&[...S.cells.values()].every(c=>c.left===c.count&&!c.bytes),'incomplete protocol')
  const ticks=Math.max(S.stamp+1,S.drain),ns=Math.ceil(ticks*1000000/khz)
  const summary=[ticks,ns,S.grants,S.bytes,S.misses.length,mla?S.atoms.length:price(S,p.params[4]),S.matrix,mla?S.work:Math.max(...S.sm.map(x=>x.fabric))]
  return {summary,ticks,ns,w,grid:copies,issues:S.grants*copies,request_bytes:S.bytes,tests:S.tests,work:S.work,
    transfers:S.transfers,atoms:S.atoms,activity:S.activity,misses:S.misses,writes:S.writes,early:S.early,
    conditions:mla?['tensor','paired','regular']:['tensor','paired']}
}
export async function getClusters(){
  const r=await fetch('./cluster-code.json?v=61')
  if(!r.ok)throw Error('Missing paired programs')
  return r.json()
}
