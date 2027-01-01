// Adapter for sources.c. All input and output words have a fixed little-endian layout.
const clocks='ticks issues reads stores exits refills first lastGrant firstRead lastRead peak hbm l2 signature hold readWait ns'.split(' ')
const front='left right initialEnd refillStart staged replaced deferred delay localDelay launchSig'.split(' ')
const check=(b,m)=>{if(!b)throw Error('Vector execution: '+m)}
export function makeSources(binary){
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
  const mix=new Uint32Array(buffer,f.mix(),16)
  const kinds=new Uint32Array(buffer,f.paths(),8)
  const details=new Uint32Array(buffer,f.detail(),1048576)
  const bits=new Uint8Array(buffer,f.masks(),524288)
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
  let generation=0
  return function create(input,mode,seed=0,ordered=false){
    check([mode,seed].every(Number.isInteger)&&mode>=0&&mode<8&&seed>=0&&seed<4,'option')
    const q={arity:input.arity,warps:input.warps,stores:input.stores,tiles:input.tiles,cap:input.cap,path:input.path.map(inst=>[...inst])}
    const m=q.warps*q.tiles*(q.stores+q.arity)
    check(Number.isInteger(m)&&m>=1&&m<=524288,'packet capacity')
    const token=++generation
    f.begin(m,mode,seed)
    let call=0,occupancy=[0,0]
    return function step(log=null){
      check(generation===token,'superseded state')
      const packets=log?new Uint32Array(m):null,times=log?new Uint32Array(m):null
      const report=play(q,0,ordered,log?.trace??null,packets,times)
      if(log)Object.assign(log,{packets,times,masks:bits.slice(0,m),detail:details.slice(0,2*m)})
      const counts=Array.from(mix)
      const loads=counts.slice(0,5),stores=counts.slice(5,10)
      const misses=counts.slice(10,12),victims=counts.slice(12,14),touches=counts.slice(14,16)
      const sum=a=>a.reduce((s,x)=>s+x,0)
      const parts=a=>a.reduce((s,x,i)=>s+i*x,0)
      const {reads,stores:z,hbm}=report.clock
      const charged=4*z+parts(loads)
      const sources=Array.from(kinds)
      check(sum(sources.slice(0,2))===2*reads&&sum(sources.slice(2,5))===2*reads&&sources[5]===2*z&&sources[6]===2*z&&!sources[7],'source totals')
      check(sources[1]+sources[4]===parts(loads),'source misses')
      check(sum(loads)===reads&&sum(stores)===z,'mask count')
      check(sum(touches)+sources[2]===6*reads+4*z,'touch count')
      check(sum(misses)>=parts(loads)+parts(stores)&&sum(misses)<=parts(loads)+parts(stores)+2*reads,'fill count')
      if(!call++)check(loads[4]===reads&&stores[4]===z&&sum(misses)===sum(touches),'first call')
      occupancy=occupancy.map((v,i)=>v+misses[i]-victims[i])
      check(occupancy.every(k=>k>=0&&k<=518144),'occupancy')
      check(hbm>=36512500*charged,'service lower bound')
      return {report,loads,stores,misses,victims,touches,charged,occupancy,sources}
    }
  }
}
