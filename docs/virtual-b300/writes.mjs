// The caller supplies two independent programs, with no clock observations.
// Applicability (one owner, no readers, byte masks) comes from the separate address audit.
import {parseMachine,simulate} from './chip.mjs?v=72'
const requireOk=(v,key)=>{if(!v)throw new Error('Store replay failed at '+key)}
export const order=[1,0,2,6,3,7,4,5]
export function programs(text){
  const list=parseMachine(text)
  const inputs=[list[46],list[47]]
  for(const [k,x] of inputs.entries()){
    requireOk(x && x.grid===[64,1024][k] && x.w===[16,8][k] && x.waves.length===1,'source order')
    requireOk(x.clock===2032000 && x.rate===7672320000,'device')
    for(const path of x.programs){
      const stores=path.filter(t=>t.op==='store')
      requireOk(stores.length===8*(k+1)&&stores.every(s=>s.external&&s.bytes===256),'store shape')
    }
  }
  return inputs
}
export function intervals(mask){
  requireOk(Number.isInteger(mask)&&mask>=0&&mask<128,'policy')
  let result=[],lo=0
  for(let i=0;i<8;i++)if(i===7||((mask>>i)&1)){
    result.push([lo,i])
    lo=i+1
  }
  return result
}
export function predict(x,mask){
  const batches=intervals(mask)
  const programs=x.programs.map(path=>{
    let j=0
    return path.map(a=>{
      if(a.op!=='store')return a
      const send=(mask|128)>>(j++%8)&1
      return send ? a : {...a,op:'stage',external:false}
    })
  })
  let frontier=0,submitted=0,busy=0,prior=0,lastOp=null,firstStore=Infinity,requests=0
  const answer=simulate({...x,programs},'stream',(g,w,t,end,op,b)=>{
    if(op==='store'||op==='stage')firstStore=Math.min(firstStore,t)
    if(!b)return
    if(t*x.rate>=frontier){busy=t;prior=submitted;lastOp=op}
    frontier=Math.max(frontier,t*x.rate)+b*x.clock
    submitted+=b
    if(op==='store')requests+=b/32
  })
  const outstanding=submitted-prior
  requireOk(answer.request_bytes===submitted&&frontier===busy*x.rate+outstanding*x.clock,'queue conservation')
  const linkEnd=Math.ceil(frontier/x.rate)
  requireOk(linkEnd<=answer.ticks,'drain')
  const distinct=x.grid*4096/32
  requireOk(requests===batches.length*distinct,'request count')
  return {...answer,busy,prior,lastOp,firstStore,requests,outstanding,linkEnd}
}
