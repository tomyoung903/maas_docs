// Input is an anonymous path and per-SM read capacity in whole sectors.
// There are no observations, learned coefficients or kernel names here.
export const denominator=1077046875, l2=48719232, hbm=146050000
export function ensure(ok,detail){if(!ok)throw new Error('Window replay: '+detail)}
const {floor,ceil,max,min}=Math
function compile(program){
  const {tiles,cap,arity,path}=program
  ensure(tiles===1024&&cap===16&&arity===1&&Array.isArray(path)&&path.length===326,'shape')
  return path.map((line,pc)=>{
    const [unit,kind,duration,bits]=line
    ensure(line.length===4&&line.every(Number.isSafeInteger)&&0<=unit&&unit<=8&&
      kind===(pc===12?1:pc===324?2:pc===325?3:0)&&
      (unit===8)===(kind===1||kind===2)&&duration>=1&&duration<=8&&
      (unit!==8||duration===4)&&bits>=0&&bits<131072,'instruction '+pc)
    const wr=(bits>>5)&7,rd=(bits>>8)&7
    ensure(wr!==6&&rd!==6&&(kind!==2||(wr===7&&rd===7)),'barriers')
    const waits=[]
    for(let i=0;i<6;i++)if(bits&(2048<<i))waits.push(i)
    return {kind,unit,wr,rd,duration,gap:max(1,bits&15),waits}
  })
}
function runSM(code,n,k){
  const ready=new Uint32Array(n),age=new Uint32Array(n),next=new Uint32Array(n)
  const barrier=new Uint32Array(n*6),unit=new Uint32Array(37)
  let last=0,drain=0
  const load=[],store=[]
  for(let step=0;step<n*code.length;step++){
    const gate=load.length<k?0:load[load.length-k]+294
    let winner=-1,time=65536,slot=-1,old=65536
    for(let i=0;i<n;i++){
      const op=code[next[i]]
      if(!op)continue
      const r=op.unit===8?36:4+(i%4)*8+op.unit
      const at=max(last,ready[i],unit[i%4],unit[r],op.kind===1?gate:0)
      if(at<time||(at===time&&age[i]<old)){winner=i;time=at;old=age[i];slot=r}
    }
    ensure(winner>=0&&time<65536,'scheduler made no progress')
    const w=winner,j=code[next[w]++],free=time+j.duration
    const done=j.kind===1?time+294:free,base=6*w
    last=time
    drain=max(drain,done)
    age[w]=unit[w%4]=time+1
    unit[slot]=free
    if(j.wr<6)barrier[base+j.wr]=max(barrier[base+j.wr],done)
    if(j.rd<6)barrier[base+j.rd]=max(barrier[base+j.rd],free)
    if(j.kind===1)load.push(time)
    if(j.kind===2)store.push(time)
    let earliest=time+j.gap
    if(next[w]<code.length)for(const i of code[next[w]].waits)earliest=max(earliest,barrier[base+i])
    ensure(earliest<65536&&drain<65536,'packed timer overflow')
    ready[w]=earliest
  }
  ensure(load.length===n&&store.length===n&&next.every(x=>x===code.length),'incomplete SM')
  return Object.freeze({load:Object.freeze(load),store:Object.freeze(store),last,drain})
}
export function machine(program){
  const code=compile(program),cache=new Map()
  function sm(n,sectors){
    ensure([24,28].includes(n)&&Number.isSafeInteger(sectors)&&sectors>=16,'one load needs 16 sectors')
    const k=min(n,floor(sectors/16)),id=n*32+k
    if(!cache.has(id))cache.set(id,runSM(code,n,k))
    return cache.get(id)
  }
  function replay(sectors,readFirst=true){
    ensure(Array.isArray(sectors)&&sectors.length===148&&typeof readFirst==='boolean','148 capacities')
    const counts=new Map()
    for(let index=0;index<148;index++){
      const p=sm(index<136?28:24,sectors[index])
      counts.set(p,(counts.get(p)||0)+1)
    }
    let drain=0
    const traffic=new Map()
    for(const [p,m]of counts){
      drain=max(drain,p.drain)
      for(const kind of ['load','store'])for(const t of p[kind]){
        if(!traffic.has(t))traffic.set(t,{t,load:0,store:0})
        traffic.get(t)[kind]+=m
      }
    }
    const rows=[...traffic.values()].sort((a,b)=>a.t-b.t)
    let front=0,back=0,wait=0,all=0
    for(const row of rows){
      const start=row.t*denominator,n=row.load+row.store
      front=max(front,start)
      // Stores in this tie order are adjacent. HBM service is slower than L2.
      if(row.store)back=max(back,front+(readFirst?row.load+1:1)*l2)+row.store*hbm
      front+=n*l2
      wait=max(wait,front-start)
      all+=n
      row.front=front;row.back=back
    }
    ensure(all===8192&&front<=back&&wait<=151*denominator,'service or deadline')
    let critical=0,point=0,size=0,future=0
    for(let i=rows.length-1;i>=0;i--){
      const row=rows[i]
      future+=row.store
      row.future=future
      row.bound=row.t*denominator+l2+future*hbm
      if(row.store&&row.bound>critical){critical=row.bound;point=row.t;size=future}
    }
    const ticks=max(drain,ceil(back/denominator)),ns=ceil(ticks*125/254)
    ensure(future===4096&&Number.isSafeInteger(back)&&
      ticks===max(drain,ceil(critical/denominator)),'store cut certificate')
    return {ticks,ns,drain,wait:ceil(wait/denominator),front,back,point,size,critical,rows}
  }
  return {sm,replay}
}
export function preset(x,y,z,k=9){
  ensure([x,y,z,k].every(Number.isSafeInteger)&&x>=0&&y>=0&&z>=0&&x+y+z===136&&k>=1&&k<=24,'assignment')
  return [...Array(x).fill(144),...Array(y).fill(192),...Array(z).fill(272),...Array(12).fill(k*16)]
}
