// Timing-free grouped execution for one or more sequential warp launches.
// A heap contains the earliest grant at each group of identical SMs.
// This simulates individual grants. An equal group multiplies link demand,
// never core speed. One credit unit is 1/479520 tick on the global link.
const ok=b=>{if(!b)throw Error('Invalid compressed warp program or violated schedule invariant')}
const nat=n=>Number.isSafeInteger(n)&&n>=0
const positive=n=>nat(n)&&n>0
const FAR=0x7fffffff
const sum=(a,f)=>a.reduce((t,x)=>t+f(x),0)
const hz=2032,rate=479520,request=127
const div=(n,d)=>Math.floor(n/d)+(n%d!==0?1:0)
export function decodeCompressed(source){
  const end=source.indexOf('\n')
  ok(source.slice(0,end)==='A [148,2032000,7680,3996000]')
  const jobs=JSON.parse(source.slice(end+1))
  ok(jobs.length>0&&jobs.length<=16)
  return jobs.map(row=>{
    const {grid,limit,warps:w,waves,instructions:inst,paths,chunks}=row
    ok(positive(grid)&&grid<=131072&&positive(limit)&&positive(w)&&limit*w<=64)
    const n=inst.length
    ok(n>0&&n<=65535&&paths.length>0&&waves.length>0)
    const fields=()=>new Int32Array(n)
    const unit=fields(),kind=fields(),work=fields(),volume=fields(),ctrl=fields(),gap=fields()
    for(let i=0;i<n;i++){
      const a=inst[i],[u,k,d,b,c]=a
      ok(a.length===5&&a.every(nat)&&u<=8&&k<=7&&d>=1&&d<=32&&b<=4096&&b%32===0)
      ok((u===7)===(k>=1&&k<=4)&&(k===3||(b>0)===(u===7)))
      ok(c<131072&&(c>>5&7)!==6&&(c>>8&7)!==6)
      unit[i]=u;kind[i]=k;work[i]=Math.max(d,Math.ceil(b/128))
      volume[i]=k>=1&&k<=3?b:0;ctrl[i]=c;gap[i]=Math.max(1,c&15)
    }
    ok(chunks.length&&chunks.every(c=>c.length>0&&c.length<=64&&c.every(i=>nat(i)&&i<n)))
    let used=0
    const code=paths.map(p=>{
      ok(p.length&&p.every(i=>nat(i)&&i<chunks.length))
      const count=sum(p,i=>chunks[i].length)
      used+=count;ok(used<=33554432)
      const a=new Uint16Array(count)
      let start=0
      for(const i of p){a.set(chunks[i],start);start+=chunks[i].length}
      ok(start===count&&kind[a[count-1]]===7)
      return a
    })
    let blocks=0,issues=0,events=0
    for(const wave of waves){
      let sms=0
      for(const [copies,ids]of wave){
        ok(positive(copies)&&copies<=148&&ids.length&&ids.length%w===0&&ids.length<=w*limit)
        ok(ids.every(k=>nat(k)&&k<code.length))
        sms+=copies;blocks+=copies*ids.length/w
        const amount=sum(ids,k=>code[k].length)
        issues+=copies*amount;events+=amount
      }
      ok(sms>0&&sms<=148)
    }
    ok(grid===blocks&&Number.isSafeInteger(issues)&&events<=4000000000)
    return {grid,limit,w,waves,code,unit,kind,work,volume,ctrl,gap,issues,events}
  })
}
function make(job,[copies,ids]){
  const {w,code}=job
  const slots=ids.length
  const fields=()=>new Int32Array(slots)
  const arr=ids.map(i=>code[i])
  const block=fields(),op=fields()
  for(let j=0;j<slots;j++){block[j]=(j/w)|0;op[j]=arr[j][0]}
  return {copies,slots,block,op,arr,pc:fields(),ready:fields(),age:fields(),busy:fields(),
    gates:new Int32Array(6*slots),ports:new Int32Array(4),units:new Int32Array(37),
    waiting:fields(),due:fields(),posted:new Int32Array(slots*2),pick:-1,link:0}
}
export function schedule(job,wave,stream,update){
  const {w,unit,kind,ctrl,gap,work,volume}=job
  const banks=wave.map(g=>make(job,g)),n=banks.length
  const queue=new Int32Array(n),tick=new Int32Array(n),ages=new Int32Array(n)
  let last=0,finish=0,credit=0,events=0,issues=0,barriers=0,bytes=0
  function next(id,g){
    let time=FAR,old=FAR,index=-1,line=0
    for(let j=0;j<g.slots;j++){
      if(g.busy[j])continue
      const op=g.op[j],p=j&3,u=unit[op]
      const key=u===7?32:u===8?33+p:p*8+u
      let t=Math.max(g.ready[j],g.ports[p],g.units[key],last)
      if(kind[op]===6)t=Math.max(t,g.due[g.block[j]])
      if(kind[op]>=10){
        const at=g.posted[2*g.block[j]+kind[op]-10]
        if(!at)continue
        t=Math.max(t,at)
      }
      if(t<time||t===time&&g.age[j]<old){time=t;old=g.age[j];index=j;line=key}
    }
    g.pick=index;g.link=line;tick[id]=time;ages[id]=old
  }
  const before=(i,j)=>tick[i]<tick[j]||tick[i]===tick[j]&&(ages[i]<ages[j]||ages[i]===ages[j]&&i<j)
  function sift(i,id){
    let a=2*i+1
    while(a<n){
      if(a+1<n&&before(queue[a+1],queue[a]))a++
      if(!before(queue[a],id))break
      queue[i]=queue[a];i=a;a=2*i+1
    }
    queue[i]=id
  }
  for(let i=n-1;i>=0;i--){next(i,banks[i]);sift(i,i)}
  while(tick[queue[0]]!==FAR){
    const id=queue[0],g=banks[id],t=tick[id],j=g.pick
    const op=g.op[j],a=ctrl[op],b=g.block[j],kindOf=kind[op],p=t+work[op]
    const x=volume[op]*g.copies
    let d=p
    if(x){
      bytes+=x
      if(stream){
        credit=Math.max(credit,t*rate)+x*request
        d=Math.max(d,Math.ceil(credit/rate))
      }
    }
    const wr=(a>>5)&7,rd=(a>>8)&7,base=j*6
    if(wr<6)g.gates[base+wr]=Math.max(d,g.gates[base+wr])
    if(rd<6)g.gates[base+rd]=Math.max(p,g.gates[base+rd])
    const s=++g.pc[j],prog=g.arr[j]
    if(s<prog.length){
      const following=g.op[j]=prog[s]
      let available=t+gap[op]
      for(let mask=ctrl[following]>>11;mask;mask&=mask-1){
        const k=31-Math.clz32(mask&-mask)
        available=Math.max(available,g.gates[base+k])
      }
      g.ready[j]=available
    }else g.busy[j]=2
    g.age[j]=t+1;g.ports[j&3]=t+1;g.units[g.link]=p
    if(kindOf===3)g.due[b]=Math.max(g.due[b],d)
    if(kindOf===8||kindOf===9){
      const m=2*b+kindOf-8
      ok(!g.posted[m]&&g.due[b]>0)
      g.posted[m]=Math.max(t+1,g.due[b])
    }
    if(kindOf===5){
      barriers+=g.copies
      ok(!g.busy[j]);g.busy[j]=1
      if(++g.waiting[b]===w){
        for(let k=b*w;k<b*w+w;k++){
          ok(g.busy[k]===1);g.busy[k]=0;g.ready[k]=Math.max(g.ready[k],t+1)
        }
        g.waiting[b]=0
      }
    }
    issues+=g.copies;events++;last=t;finish=Math.max(finish,d)
    if((events&4194303)===0){ok(Number.isSafeInteger(credit)&&last<1000000000);if(update)update(events)}
    next(id,g);sift(0,id)
  }
  ok(banks.every(g=>g.busy.every(v=>v===2)&&g.waiting.every(v=>v===0)))
  const ticks=Math.max(last+1,finish)
  ok(ticks<1000000000&&Number.isSafeInteger(credit)&&issues<=4*148*ticks&&(!stream||bytes*request<=ticks*rate))
  return {ticks,issues,bytes,events,barriers,tail:ticks-last-1}
}
export function runCompressed(source,progress){
  const jobs=decodeCompressed(source)
  const stages=[],total=2*sum(jobs,a=>a.events)
  let checked=0
  for(const job of jobs){
    const f={}
    for(const mode of ['stream','local']){
      const linked=mode==='stream'
      const r=f[mode]={ticks:0,issues:0,bytes:0,events:0,barriers:0,tail:0,waves:job.waves.length}
      for(const wave of job.waves){
        const v=schedule(job,wave,linked,progress?(e=>progress(checked+e,total)):null)
        for(const k in v)r[k]+=v[k]
        checked+=v.events
        if(progress)progress(checked,total)
      }
      ok(r.issues===job.issues&&r.events===job.events)
    }
    ok(f.stream.bytes===f.local.bytes&&f.stream.barriers===f.local.barriers)
    stages.push(f)
  }
  ok(checked===total)
  const ns=t=>div(t*1000,hz)
  const ticks=sum(stages,z=>z.stream.ticks),localTicks=sum(stages,z=>z.local.ticks)
  const add=k=>sum(stages,z=>z.stream[k])
  return {stream:ns(ticks),local:ns(localTicks),ticks,localTicks,steps:add('events'),issues:add('issues'),bytes:add('bytes'),waves:add('waves'),barriers:add('barriers'),blocks:sum(jobs,z=>z.grid),stages}
}
