import {simulate} from './chip.mjs?v=72'

// A dependency between the two launches serializes them. Score their sum
// in ticks. Apply a single clock conversion at graph completion.
export function series(parts,mode,observe){
  if(parts.length===0)throw Error('Empty dispatch graph')
  const {sms,w,clock,rate}=parts[0]
  const stages=parts.map((p,j)=>{
    if(p.clock!==clock||p.rate!==rate||p.sms!==sms||p.w!==w)throw Error('Inconsistent machine or warp count')
    const a=simulate(p,mode,observe?e=>observe(j,e):null)
    return {...a,grid:p.grid,w:p.w}
  })
  const sum=key=>stages.reduce((n,v)=>n+v[key],0)
  const ticks=sum('ticks')
  if(!Number.isSafeInteger(ticks*1e6))throw Error('Clock overflow')
  return {mode,w,stages,ticks,ns:Math.ceil(ticks*1e6/clock),grid:sum('grid'),request_bytes:sum('request_bytes'),
    issues:sum('issues'),events:sum('events'),barriers:sum('barriers'),waves:sum('waves')}
}
export function twoStage(programs,mode){
  if(programs.length===0||programs.length%2!==0)throw Error('Incomplete pair')
  const graphs=[]
  for(let j=0;j<programs.length;j+=2)graphs.push(series(programs.slice(j,j+2),mode))
  return graphs
}
