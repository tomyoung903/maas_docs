// Adapter for schedule.c. All input and output words have a fixed little-endian layout.
const clocks='ticks issues reads stores exits refills first lastGrant firstRead lastRead peak hbm l2 signature hold readWait ns'.split(' ')
const front='left right initialEnd refillStart staged replaced deferred delay localDelay launchSig'.split(' ')
const check=(b,m)=>{if(!b)throw Error('Vector execution: '+m)}
export function createEngine(binary){
  const f=new WebAssembly.Instance(new WebAssembly.Module(binary)).exports
  const {buffer}=f.memory
  const inbuf=new Uint32Array(buffer,f.input(),2048)
  const out=new BigUint64Array(buffer,f.output(),44)
  const log=new Uint32Array(buffer,f.trace(),2048)
  const events=new Uint32Array(buffer,f.packets(),1048576)
  function number(i){
    const v=out[i]
    check(v<=9007199254740991n,'counter range')
    return Number(v)
  }
  return function play(q,mask,ordered=false,trace=null,packets=null,times=null){
    const n=q.tiles,a=q.arity,len=q.path.length,cap=q.cap
    check([n,a,cap,len,mask].every(Number.isInteger)&&n>0&&n<=32768&&
      a>=1&&a<=3&&cap>=1&&cap<=16&&mask>=0&&mask<(1<<a)&&len>=3&&len<=512,'inputs')
    for(let i=0;i<len;i++){
      const op=q.path[i]
      check(op.length===4&&op.every(x=>Number.isInteger(x)&&x>=0&&x<131072),'instruction')
      inbuf.set(op,4*i)
    }
    const sent=f.run(n,cap,a,len,mask,+!!ordered,+(!!packets||!!times))
    if(trace)for(let i=0;i<len;i++)trace.push(Array.from(log.subarray(4*i,4*i+4)))
    if(packets||times){
      check(sent===4*n*(1+a)&&(!packets||packets.length===sent)&&(!times||times.length===sent),'log size')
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
}
