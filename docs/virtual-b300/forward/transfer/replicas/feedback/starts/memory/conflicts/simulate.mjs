import {makeSets as create} from './sets.mjs'
export const asset='./sets.wasm'
export function play(bytes,{input,mode,seeds,name},onseed=()=>{}){
  if(name!=='conflicts')throw Error('Invalid study')
  const start=create(bytes),records=[]
  for(const seed of seeds){
    onseed(seed)
    const step=start(input,mode>>1,mode%2,seed)
    const result=[]
    for(let i=0;i<3;i++){
      const r=step()
      result.push({ticks:r.report.clock.ticks,counts:[...r.loads,r.charged,...r.occupancy]})
    }
    records.push({seed,result})
  }
  return records
}
