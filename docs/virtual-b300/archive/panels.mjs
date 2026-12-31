// Deterministic machine on integer clocks and atomic panel reservations.
// No symbol, operator name, dispatch score or measured time enters simulate.
export const L2 = 132644864
const link = 2*3996*(7680/8)
const core = 2032
const up = (a,b) => Math.ceil(a/b)
const check = (p,t) => {if(!p) throw Error(t)}
export function capacities([a,b]){
  for(const xs of [a,b]) check(xs.length===148 && new Set(xs).size===148 && xs.every(x=>Number.isInteger(x)&&x>=0&&x<148),'Invalid roster')
  const starts = new Set(b.slice(0,b.indexOf(a[1]))), groups=[]
  for(const x of a){
    if(starts.has(x)) groups.push([])
    groups.at(-1).push(x)
  }
  let pos=0
  for(let offset=0;offset<148;offset++) for(const group of groups){
    if(offset<group.length) check(group[offset]===b[pos++],'Unexpected placement pattern')
  }
  return groups.map(g=>g.length)
}
// An array of keys, with one sentinel at the end, holds the reservation list.
// A key retains its charge when evicted so a later refetch can be recognized.
class Ledger{
  constructor(size,limit){
    this.root=size
    this.limit=limit
    this.older=new Int32Array(size+1).fill(-1)
    this.newer=new Int32Array(size+1)
    this.older[size]=this.newer[size]=size
    this.cost=new Uint32Array(size)
    this.ready=new Float64Array(size)
    this.credit=0
    this.charged=0
    this.requested=0
    this.extra=0
    this.hits=0
    this.inflight=0
    this.peak=0
    this.used=0
    this.evictions=0
    this.transfers=0
  }
  remove(k){
    const a=this.older[k],b=this.newer[k]
    this.newer[a]=b
    this.older[b]=a
    this.older[k]=-1
    this.used-=this.cost[k]
  }
  reserve(time,key,bytes){
    this.requested+=bytes
    if(this.older[key]!==-1){
      ++this.hits
      if(this.ready[key]>time) ++this.inflight
      this.remove(key)
    }else{
      if(this.cost[key]) this.extra+=bytes
      this.credit=Math.max(this.credit,time*link)+bytes*core
      this.charged+=bytes
      this.ready[key]=up(this.credit,link)
      ++this.transfers
    }
    const top=this.older[this.root]
    this.newer[top]=key
    this.older[this.root]=key
    this.older[key]=top
    this.newer[key]=this.root
    this.cost[key]=bytes
    this.used+=bytes
    while(this.used>this.limit){
      this.remove(this.newer[this.root])
      ++this.evictions
    }
    this.peak=Math.max(this.peak,this.used)
    return this.ready[key]
  }
}
// Binary tournament tree. Ties go to the smaller worker number.
function tournament(time,n){
  let base=1
  while(base<n) base*=2
  const tree=new Int32Array(2*base)
  for(let i=0;i<base;i++) tree[i+base]=i<n?i:n
  const refresh=k=>{
    const a=tree[k*2],b=tree[k*2+1]
    tree[k]=time[a]<=time[b]?a:b
  }
  for(let k=base-1;k>0;k--) refresh(k)
  return {first:()=>tree[1],update:i=>{for(let k=(i+base)>>1;k;k>>=1) refresh(k)}}
}
export function simulate(args,groups,limit=L2){
  const [rows,cols,k,m,n,sm,gang,stages,scale,persistent,delta,direct,swap,blocks]=args
  check(args.length===14 && args.every(Number.isSafeInteger) && args.every(v=>v>=0),'Non-integer program')
  check(rows>0&&rows<=8192&&cols>0&&cols<=16384&&k>0&&k<=32768&&m>=16&&n>=64&&stages>=1&&stages<=32,'Program too large')
  check(delta>=32&&delta%32===0&&k%delta===0&&cols%(n*gang)===0&&sm>=1&&gang>=1&&scale<=2,'Bad tile')
  check(limit===Infinity || (Number.isSafeInteger(limit)&&limit>=0),'Invalid byte budget')
  check(groups.reduce((a,b)=>a+b,0)===148,'Incorrect SM count')
  const size=sm*gang, width=n*gang, sections=k/delta
  const nr=up(rows,m),nc=cols/width,tasks=nr*nc
  check(tasks*(sections+2)<=1200000,'Program exceeds browser event limit')
  const workers=Math.min(tasks,groups.reduce((s,v)=>s+Math.floor(v/size),0))
  check(workers>0&&blocks===size*(persistent?workers:tasks),'Inconsistent physical grid')
  const clock=(bytes)=>up(bytes,128*size)
  const matrix=delta/32*up(2*m*n*32*148*core,4500000000*sm)
  const arithmetic=clock(m*width)
  const read=up(m*width*4,512*size)
  const put=clock(m*width*2)
  const reduce=scale===1?read+2*arithmetic:0
  const tail=(scale===1?0:read)+[3,1,2][scale]*arithmetic+(direct?0:put)
  let smem=(delta*m)*gang+delta*width,first=smem
  if(scale===0) first+=4*(swap?m*sm*gang+width:m*gang+width*sm)
  else{
    smem+=4*m*gang+(scale===1?32*(width/128):4*width)*sm
    first=smem
  }
  const init=clock(first),load=clock(smem)
  const pace=Math.max(matrix,reduce,load)
  const job=init+matrix+reduce+(sections-1)*pace+tail+put
  const ideal=job*up(tasks,workers)
  const cut=nr*sections, stores=cut+nc*sections
  const mem=new Ledger(stores+tasks,limit)
  const time=new Float64Array(workers+1), jobAt=new Uint32Array(workers)
  time[workers]=Infinity
  const winners=tournament(time,workers)
  const phase=new Uint32Array(workers),mul=new Float64Array(workers),red=new Float64Array(workers)
  const slots=new Float64Array(stages*workers),retired=Array(workers).fill(0)
  const tracks=Array.from({length:workers},()=>[]),start=new Float64Array(workers)
  for(let i=0;i<workers;i++) jobAt[i]=i
  let actions=0,stall=0,starve=0,lag=0,delivered=0,ticks=0,begun=workers,finished=0,firstEnd=0,last=0
  while(finished<tasks){
    const i=winners.first(),t=time[i],p=phase[i],id=jobAt[i]
    check(t>=ticks&&Number.isFinite(t)&&id<tasks,'Unexpected event order')
    ticks=t
    ++actions
    if(p>sections){
      const next=persistent?id+workers:begun
      ++retired[i]
      if(!finished) firstEnd=t
      ++finished
      tracks[i].push([id,start[i],t])
      if(next>=tasks) time[i]=Infinity
      else{
        ++begun
        start[i]=mul[i]=red[i]=last=t
        jobAt[i]=next
        phase[i]=0
        // All old slots have already been released by the end of this tile.
      }
    }else{
      const y=Math.floor(id/nc),x=id%nc,h=Math.min(m,rows-y*m)
      if(p===sections){
        const ack=mem.reserve(t,stores+id,2*h*width)
        delivered+=2*m*width
        lag+=Math.max(0,ack-t-put)
        time[i]=Math.max(t+put,ack)
      }else{
        const a=h*delta+(scale===1?4*h:scale===2?512*up(h,128):p===0?4*h:0)
        const b=width*delta+(scale===1?32*(width/128):scale===2||p===0?4*width:0)
        const ra=mem.reserve(t,y*sections+p,a)
        const rb=mem.reserve(t,cut+x*sections+p,b)
        const end=t+(p===0?init:load)
        const ready=Math.max(end,ra,rb)
        delivered+=p===0?first:smem
        lag+=ready-end
        starve+=Math.max(0,ready-mul[i])
        const done=Math.max(ready,mul[i])+matrix
        mul[i]=slots[i*stages+p%stages]=done
        red[i]=Math.max(done,red[i])+reduce
        if(p+1===sections) time[i]=red[i]+tail
        else{
          time[i]=Math.max(end,slots[i*stages+(p+1)%stages])
          stall+=time[i]-end
        }
      }
      ++phase[i]
    }
    winners.update(i)
  }
  const floor=Math.max(ideal,up(mem.charged*core,link))
  check(actions===tasks*(sections+2)&&begun===tasks&&ticks>=floor,'Conservation error')
  check(Number.isSafeInteger(mem.credit)&&Number.isSafeInteger(ticks*link),'Clock overflow')
  return {m,n,sm,gang,stages,tasks,blocks,workers,sections,init,load,matrix,reduce,tail,put,pace,job,ideal,
    requested:mem.requested,delivered,hbm:mem.charged,hits:mem.hits,inflight:mem.inflight,first:firstEnd,last,lag,stall,starve,actions,
    peak:mem.peak,used:mem.used,evictions:mem.evictions,extra:mem.extra,floor,ticks,ns:up(ticks*1000,core),retired:retired.join(' '),tracks}
}
export function relief([m,n,k,h,w,sm,g],ns,rate=8192,grace=0){
  const a=m*k*(n/(w*g)),b=n*k*up(m,h),grant=Math.floor((ns+grace)*Math.round(rate*100)/100)
  const save=bytes=>Math.max(0,bytes-grant)
  return {a,b,grant,left:save(a),right:save(b),sum:save(a+b)}
}
