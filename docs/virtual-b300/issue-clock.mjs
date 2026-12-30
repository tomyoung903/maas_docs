// A projection of PairIssuer.lean for one independent issue partition.
// No timing data are loaded. All updates use integer ticks.
export function grants(length,owners,demand){
  if(!Number.isSafeInteger(length)||length<1||length>8192||![1,2].includes(owners)||![1,2].includes(demand))throw Error('Unsupported probe')
  const w=Array.from({length:owners},(_,id)=>({id,pc:-1,ready:0,age:0}))
  let port=0,unit=0
  const issued=[]
  while(issued.length<=owners*(length+1)){
    let pick,t=Infinity
    for(const u of w){
      const time=Math.max(port,u.ready,u.pc>=0&&u.pc<length?unit:0)
      if(time<t||time===t&&u.age<pick.age){pick=u;t=time}
    }
    const {id,pc}=pick
    const op=pc===-1?'open':pc===length?'close':'mul'
    issued.push({t,id,pc,op})
    if(op==='close')return {issued,finish:t}
    if(op==='mul')unit=t+demand
    port=t+1
    pick.ready=t+(pc===-1||pc===length-1?1:2)
    pick.age=t+1
    pick.pc++
  }
  throw Error('No closing clock read')
}
export function limits(owners,error){
  if(!Number.isInteger(error)||error<0||error>192)throw Error('Error bound out of range')
  const bands=[1,2].map(cost=>{
    const delta=grants(320,owners,cost).finish-grants(64,owners,cost).finish
    return {delta,lo:delta-2*error,hi:delta+2*error}
  })
  return {bands,intersection:Math.max(0,bands[0].hi-bands[1].lo+1)}
}
