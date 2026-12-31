// Compare neighboring cutoffs on two cold executions of the same input.
// The packet rank is the only selector. No reference times enter execution.
import {run,makePath,memoryRules} from './sim.mjs'
export function adjacent(input,rule,rank,notify=()=>{},test=null){
  if(!Number.isInteger(rank)||rank<1||!memoryRules.includes(rule))throw Error('Choose a positive transfer number and a valid memory rule.')
  const actions=new Uint32Array(input.program.count*5)
  const views=[]
  let first=null
  for(let pass=0;pass<2;pass++){
    const pieces=[]
    notify(pass?'split':'whole')
    const path=makePath(input,rule+'3',rank-1+pass,(wide,i,w,pc,t,k,n,at,a,b,arrivals)=>{
      if(wide===rank)pieces.push({i,w,pc,t,k,n,at,a,b,arrivals:Array.from(arrivals)})
    })
    let finish=null
    const summary=run(input,path,(i,w,pc,t,end,ready,bytes,local,poll,next)=>{
      const z=i*5
      if(pass===0){
        actions[z]=w;actions[z+1]=pc;actions[z+2]=t;actions[z+3]=poll;actions[z+4]=next
      }else if(!first&&(i>=views[0].summary.issues||actions[z]!==w||actions[z+1]!==pc||actions[z+2]!==t||actions[z+3]!==poll||actions[z+4]!==next)){
        first={index:i,whole:i<views[0].summary.issues?Array.from(actions.subarray(z,z+5)):null,split:[w,pc,t,poll,next]}
      }
      if(pieces.length&&pieces[0].i===i)finish=end
      if(test)test[pass].grant(i,w,pc,t,end,ready,bytes,local,poll,next)
    },test?test[pass].lock:null)
    if(pieces.length!==(pass?4:1)||finish===null)throw Error('Choose a transfer from 1 to '+((summary.slots-summary.copies)/3)+'.')
    views.push({summary,finish,pieces})
  }
  const [a,b]=views
  if(!first&&a.summary.issues>b.summary.issues){
    const j=b.summary.issues
    first={index:j,whole:Array.from(actions.subarray(j*5,j*5+5)),split:null}
  }
  const t=a.pieces[0],u=b.pieces[0]
  if(['i','w','pc','t'].some(k=>t[k]!==u[k])||t.arrivals.join()!==u.arrivals.join()||
     b.finish>a.finish||first&&first.index<=t.i)throw Error('The common prefix or copy invariant failed.')
  return {rank,first,views,delta:b.summary.ticks-a.summary.ticks}
}
