import {simulate,parseMachine} from './return-machine.mjs'
export function readPair(source){
  const grids=parseMachine(source)
  if(grids.length!==2||grids[0].grid!==256||grids[1].grid!==4096||
    grids[0].waves.length!==1||grids[1].waves.length!==3||
    grids[0].programs[0].length!==58||
    JSON.stringify(grids[0].programs)!==JSON.stringify(grids[1].programs))throw Error('Programs differ')
  return grids
}
export function evaluatePair(pair,lag){
  if(!Number.isInteger(lag)||lag<0||lag>=4096)throw Error('Read delay outside the checked range')
  return pair.map((launch,index)=>{
    let ticks=0
    const waves=launch.waves.map((wave,z)=>{
      let firstStore=null,lastRead=0,q=0,bytes=0,prior=0,before=0,availability=0
      const {clock,rate}=launch
      const bars=[]
      const record=simulate({...launch,waves:[wave]},'stream',(g,w,t,end,k,b)=>{
        if(k==='store'&&firstStore===null){firstStore=t;before=bytes;prior=q}
        if(k==='load'){lastRead=t;availability=Math.max(availability,end)}
        if(!b)return
        const start=Math.max(q,t*rate)
        q=start+b*clock
        if(!Number.isSafeInteger(q))throw Error('Time overflow')
        bytes+=b
        const last=bars.at(-1)
        if(last&&last.kind===k&&last.close===start)last.close=q
        else bars.push({kind:k,open:start,close:q})
      },null,lag)
      const link=Math.ceil(q/rate)
      const row=[index,lag,z,record.ticks,bytes,record.issues,firstStore,lastRead,before,prior,link]
      const view={start:ticks,readEnd:Math.ceil(prior/rate),availability,firstStore,
        ticks:record.ticks,bytes,link,row,bars:bars.map(b=>({kind:b.kind,open:b.open/rate,close:b.close/rate}))}
      ticks+=record.ticks
      return view
    })
    return {ticks,ns:ticks*1000000/launch.clock,waves}
  })
}
