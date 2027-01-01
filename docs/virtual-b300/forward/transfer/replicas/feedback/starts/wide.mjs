// Adapter for wide.c. All input and output words have a fixed little-endian layout.
const clocks='ticks issues reads stores exits refills first lastGrant firstRead lastRead peak hbm l2 signature hold readWait ns'.split(' ')
const front='left right initialEnd refillStart staged replaced deferred delay localDelay launchSig'.split(' ')
const check=(b,m)=>{if(!b)throw Error('Vector execution: '+m)}
export function makeFeedback(binary){
  const f=new WebAssembly.Instance(new WebAssembly.Module(binary)).exports
  const {buffer}=f.memory
  const inbuf=new Uint32Array(buffer,f.input(),2048)
  const out=new BigUint64Array(buffer,f.output(),49)
  const log=new Uint32Array(buffer,f.trace(),2048)
  const events=new Uint32Array(buffer,f.packets(),1048576)
  function number(i){
    const v=out[i]
    check(v<=9007199254740991n,'counter range')
    return Number(v)
  }
  const mix=new Uint32Array(buffer,f.mix(),8)
  const bits=new Uint8Array(buffer,f.masks(),524288)
  const list=new Uint32Array(buffer,f.snapshot(),1048576)
  function play(q,mask,ordered,trace,packets,times){
    const n=q.tiles,a=q.arity,len=q.path.length,cap=q.cap
    check([n,a,cap,len,mask].every(Number.isInteger)&&n>0&&n<=32768&&
      a>=1&&a<=4&&[4,8].includes(q.warps)&&[1,2].includes(q.stores)&&q.warps*cap<=64&&cap>=1&&cap<=16&&mask>=0&&mask<(1<<a)&&len>=3&&len<=512,'inputs')
    for(let i=0;i<len;i++){
      const op=q.path[i]
      check(op.length===4&&op.every(x=>Number.isInteger(x)&&x>=0&&x<131072),'instruction')
      inbuf.set(op,4*i)
    }
    const sent=f.run(n,cap,a,len,mask,+!!ordered,+(!!packets||!!times),q.warps)
    if(trace)for(let i=0;i<len;i++)trace.push(Array.from(log.subarray(4*i,4*i+4)))
    if(packets||times){
      check(sent===q.warps*n*(q.stores+a)&&(!packets||packets.length===sent)&&(!times||times.length===sent),'log size')
      for(let i=0;i<sent;i++){
        if(times)times[i]=events[2*i]
        if(packets)packets[i]=events[2*i+1]
      }
    }
    const take=(names,start)=>Object.fromEntries(names.map((name,i)=>[name,
      name==='signature'||name==='launchSig'?String(out[start+i]):number(start+i)]))
    const perLoad=Array.from({length:a},(_,i)=>Array.from({length:5},(_,j)=>number(29+i*5+j)))
    return {clock:take(clocks,0),front:take(front,17),even:number(27),lower:number(28),perLoad}
  }
  function capture(){
    return [0,1].map(i=>list.slice(0,f.readState(i)))
  }
  // A new kernel clears both stacks. A call to step retains only their LRU state.
  let generation=0
  return function create(input,layout='alternating',service='whole',ways=259072,ordered=false){
    check(['alternating','contiguous'].includes(layout),'layout')
    check(['whole','split'].includes(service),'service')
    check(Number.isInteger(ways)&&ways>=0&&ways<=1048576,'capacity')
    const q={arity:input.arity,warps:input.warps,stores:input.stores,tiles:input.tiles,cap:input.cap,path:input.path.map(inst=>[...inst])}
    const m=q.warps*q.tiles*(q.stores+q.arity)
    check(Number.isInteger(m)&&m>=1&&m<=524288,'packet capacity')
    const token=++generation
    f.begin(m,ways,+(layout==='contiguous'),+(service==='split'))
    function live(){check(generation===token,'superseded state')}
    function step(log=null){
      live()
      const packets=log?new Uint32Array(m):null,times=log?new Uint32Array(m):null
      const report=play(q,0,ordered,log?.trace??null,packets,times)
      if(log)Object.assign(log,{packets,times,masks:bits.slice(0,m)})
      const counts=Array.from(mix)
      const [full,l,r,none]=counts
      const charged=2*report.clock.stores+2*none+(l+r)*(service==='whole'?2:1)
      check(full+l+r+none===report.clock.reads,'mask count')
      check(report.clock.hbm>=73025000*charged,'service bound')
      return {report,loads:counts.slice(0,4),stores:counts.slice(4),charged}
    }
    return {step,state(){live();return capture()}}
  }
}
export function same(a,b){
  for(let i=0;i<2;i++){
    const x=a[i],y=b[i]
    if(x.length!==y.length)return false
    for(let j=0;j<x.length;j++)if(x[j]!==y[j])return false
  }
  return true
}
// All starts are represented exactly. A cycle [u,v) uses zero-based launch indices.
export function repeat(model,limit=12,onStep=null){
  check(Number.isInteger(limit)&&limit>0&&limit<=64,'launch count')
  const states=[model.state()],runs=[]
  for(let v=1;v<=limit;v++){
    const log=onStep?{}:null
    const answer=model.step(log)
    runs.push(answer)
    const after=model.state()
    if(onStep)onStep(v,answer,log,after)
    const u=states.findIndex(s=>same(s,after))
    if(u>=0){
      const sum=runs.slice(u).reduce((t,r)=>t+r.report.clock.ticks,0)
      return {runs,cycle:{prefix:u,period:v-u,sum}}
    }
    states.push(after)
  }
  return {runs,cycle:null}
}
