// Integer, deterministic aggregate scheduler. No device measurements,
// inputs from other kernels, or performance tables. Unit of time is one tick.
const sms=148, mhz=2032, rate=3996*2*960
const up=(a,b)=>Math.ceil(a/b)
const specs={
  39:[64,128,1,1,8,'block'],54:[128,128,1,1,6,'block'],55:[256,128,2,1,8,'block'],
  37:[128,128,2,1,13,'axis'],52:[256,128,2,2,8,'axis'],24:[256,256,2,1,6,'mx']
}
export function programs(rows){
  if(!Number.isInteger(rows)||rows<80||rows>8192||rows%16)throw Error('Use a multiple of 16 from 80 to 8192.')
  return [16*up(rows,64)<=sms?39:16*up(rows,128)<=sms?54:55,rows<=256?37:52,24]
}
export function predict(rows,code,mode){
  if(!programs(rows).includes(code)||!['resident','cold','stream'].includes(mode))throw Error('Unknown program or memory rule')
  const [m,n,sm,gang,stages,scale]=specs[code],width=gang*n,slots=sm*gang
  const columns=2048/width,tasks=columns*up(rows,m),workers=Math.min(tasks,Math.floor(sms/slots))
  const sections=32,blocks=(code===24?workers:tasks)*slots
  const matrix=4*up(64*m*n*sms*mhz,4500000000*sm)
  const local=bytes=>up(bytes,128*slots)
  const elements=m*width,read=local(elements),put=local(2*elements)
  const reduce=scale==='block'?3*read:0
  const tail=put+read*(scale==='block'?1:scale==='axis'?4:3)
  const delivery=i=>128*(m+n)*gang+(scale==='mx'?4*(m*gang+width*sm)
    :scale==='block'?4*m*gang+32*sm*(width/128):i===0?4*(m*gang+width*sm):0)
  const init=local(delivery(0)),load=local(delivery(1)),pace=Math.max(load,matrix,reduce)
  const job=init+matrix+reduce+31*pace+tail+put
  const ideal=job*up(tasks,workers)
  let requested=0,delivered=0,hbm=0,hits=0,inflight=0,actions=0,lag=0,stall=0,starve=0
  let time=0,first=-1,last=0,next=workers,cursor=0,done=0
  const pending=new Map(), retired=Array(workers).fill(0)
  function request(bytes,key){
    requested+=bytes
    if(mode==='resident')return time
    if(mode==='cold'&&pending.has(key)){
      const end=pending.get(key)
      hits++
      if(end>time)inflight++
      return Math.max(time,end)
    }
    cursor=Math.max(time*rate,cursor)+bytes*mhz
    if(!Number.isSafeInteger(cursor))throw Error('Unsafe service count')
    hbm+=bytes
    const ready=up(cursor,rate)
    if(mode==='cold'&&key!==null)pending.set(key,ready)
    return ready
  }
  const start=(task,t)=>({task,t,i:0,mat:t,acc:t,slots:Array(stages).fill(t)})
  const team=Array.from({length:workers},(_,i)=>start(i,0))
  while(done<tasks){
    let id=0
    for(let i=1;i<workers;i++)if(team[i].t<team[id].t)id=i
    const w=team[id],i=w.i
    time=w.t
    if(!Number.isFinite(time)||++actions>tasks*(sections+2))throw Error('Scheduling stalled')
    const x=w.task%columns,y=Math.floor(w.task/columns),h=Math.min(m,rows-y*m)
    if(i===sections+1){
      done++;retired[id]++
      if(first<0)first=time
      const t=code===24?w.task+workers:next++
      if(t<tasks){
        last=time
        team[id]=start(t,time)
      }else w.t=Infinity
    }else if(i===sections){
      const ready=request(2*h*width,null)
      delivered+=2*elements
      const localEnd=time+put
      lag+=Math.max(0,ready-localEnd)
      w.t=Math.max(localEnd,ready)
      w.i++
    }else{
      let a=h*128,b=width*128
      if(scale==='block'){a+=4*h;b+=32*(width/128)}
      if(scale==='mx'){a+=512*up(h,128);b+=4*width}
      if(scale==='axis'&&i===0){a+=4*h;b+=4*width}
      const ready=Math.max(request(a,2*(y*sections+i)),request(b,2*(x*sections+i)+1))
      const bytes=delivery(i),localEnd=time+local(bytes)
      delivered+=bytes
      lag+=Math.max(0,ready-localEnd)
      const arrival=Math.max(ready,localEnd)
      starve+=Math.max(0,arrival-w.mat)
      w.mat=Math.max(w.mat,arrival)+matrix
      w.slots[i%stages]=w.mat
      w.acc=Math.max(w.mat,w.acc)+reduce
      w.i++
      if(w.i===sections)w.t=w.acc+tail
      else{
        w.t=Math.max(localEnd,w.slots[w.i%stages])
        stall+=w.t-localEnd
      }
    }
  }
  const ticks=time,ns=up(time*1000,mhz),floor=Math.max(ideal,up(hbm*mhz,rate))
  if(ticks<floor||hbm>requested||actions!==tasks*34||mode==='resident'&&ideal!==ticks)
    throw Error('Conservation check failed')
  return {rows,code,mode,m,n,sm,gang,stages,tasks,blocks,workers,sections,init,load,matrix,reduce,
    tail,put,pace,job,ideal,requested,delivered,hbm,hits,inflight,first,last,lag,stall,starve,
    actions,floor,ticks,ns,retired:retired.join(' ')}
}
