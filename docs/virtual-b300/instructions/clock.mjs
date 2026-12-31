// This checker visits every active warp independently. No quotient by port.
// Only operation tags, register edges, scheduler bits and the warp count enter.
export const laws=['legacy','merge','own','pipe','rate','scalarpack','slowpack','wait']
const mu=new Set(['rc','ex','lg','sq'])
const cv=new Set(['fp','bf'])
const raw={ex:38,lg:38,sq:40,rc:42,bf:4,fp:4,ff:4}
export function charge(kind,law){
  const rate=law!=='legacy'&&law!=='wait', has=law!=='legacy'&&law!=='rate'
  let port=0,cost=1
  if(mu.has(kind)){
    port=law==='own'?{ex:6,lg:7,sq:8,rc:9}[kind]:2
    if(law==='merge')port=5
    cost=kind==='ex'&&rate?4:8
  }else if(cv.has(kind)){
    port=law==='merge'?5:3
    cost=law==='scalarpack'?16:law==='slowpack'?8:2
  }else switch(kind){
    case 'ff':port=law==='merge'?5:4;break
    case 'cmp':case 'int':port=1;cost=kind==='cmp'?1:2;break
    case 'red':case 'bar':case 'cond':case 'nop':port=10;break
    case 'clock':case 'param':port=0;break
    default:throw Error('unknown micro op')
  }
  return [port,cost,has&&raw[kind]?raw[kind]:cost]
}
function check(x){if(!x)throw Error('clock invariant')}
export function step(trace,w,law,log=false){
  check(laws.includes(law)&&[1,4,8,16,32].includes(w))
  const t=trace.map(([op,d,src],i)=>{
    const [port,service,result]=charge(op,law)
    const waits=[]
    for(let mask=d>>>11,b=0;mask;mask>>>=1,b++)if(mask&1)waits.push(b)
    check(waits.every(k=>k<6)&&src.every(k=>k<i))
    return {op,port,service,result,waits,wr:d>>5&7,rd:d>>8&7,gap:(d&15)||1,src}
  })
  const data=law!=='legacy'&&law!=='rate'
  const use=new Int32Array(44),next=new Int32Array(4), clocks=[], events=[]
  const lane=Array.from({length:w},(_,i)=>({p:i%4,tid:i,k:0,after:0,age:0,gate:new Int32Array(8),ready:new Int32Array(t.length),stamps:[]}))
  let epoch=0,cross=0,barrier=0,first=Infinity,last=0,span=0,issued=0
  while(issued<t.length*w){
    let winner=null,time=Infinity
    for(let i=0;i<w;i++){
      const a=lane[i]
      if(a.k===t.length)continue
      const op=t[a.k]
      if(op.op==='bar'&&cross<w)continue
      const at=Math.max(a.after,next[a.p],use[op.port*4+a.p],op.op==='bar'?barrier:0)
      if(at<time||at===time&&a.age<winner.age){time=at;winner=a}
    }
    check(winner&&time>=epoch)
    epoch=time;issued++
    const x=winner,cmd=t[x.k],leave=time+cmd.service,ready=time+cmd.result
    if(log)events.push([time,x.tid,x.k,cmd.op,cmd.port,leave,ready])
    if(cmd.op==='red'){cross++;barrier=Math.max(barrier,time+1)}
    if(cmd.op==='clock'){x.stamps.push(time);span=Math.max(span,time)}
    if(raw[cmd.op]){first=Math.min(first,time);last=time}
    use[cmd.port*4+x.p]=leave;next[x.p]=time+1
    if(cmd.wr!==7)x.gate[cmd.wr]=Math.max(x.gate[cmd.wr],ready)
    if(cmd.rd!==7)x.gate[cmd.rd]=Math.max(x.gate[cmd.rd],leave)
    x.ready[x.k++]=ready;x.age=time+1;x.after=time+cmd.gap
    if(x.k<t.length){
      const c=t[x.k]
      for(const g of c.waits)x.after=Math.max(x.after,x.gate[g])
      if(data)for(const j of c.src)x.after=Math.max(x.after,x.ready[j])
    }
  }
  for(const x of lane){
    check(x.stamps.length===2&&x.stamps[0]<x.stamps[1])
    if(x.p===0)clocks.push(x.stamps)
    const ref=clocks[x.tid>>2]
    check(ref.every((v,j)=>v===x.stamps[j]))
  }
  check(cross===w&&clocks[0][0]===0&&span>=last)
  return {cost:{span,first,last,clocks,grants:issued},events}
}
export function interpret(tests,names,readings,radius){
  const r=laws.map((law,i)=>({law,worst:Math.max(...names.map((n,j)=>Math.abs(tests[n][i]-readings[j])))}))
  return r.map(o=>({...o,ok:o.worst<=radius}))
}
