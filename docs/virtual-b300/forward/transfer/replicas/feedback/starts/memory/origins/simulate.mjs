import {makeSources as create} from './sources.mjs'
export const asset='./sources.wasm'
export function play(bytes,{input,mode,seeds,name},onseed=()=>{}){
  if(name!=='origins')throw Error('Invalid study')
  const start=create(bytes),records=[]
  for(const seed of seeds){
    onseed(seed)
    const step=start(input,mode,seed)
    const result=[]
    for(let i=0;i<3;i++){
      const r=step()
      result.push({ticks:r.report.clock.ticks,counts:[...r.loads,r.charged,...r.occupancy]})
    }
    records.push({seed,result})
  }
  return records
}
