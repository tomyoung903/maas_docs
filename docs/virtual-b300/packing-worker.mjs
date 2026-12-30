// This worker only imports untimed programs and the instruction machine.
import {machine,policies,tags,variants} from './packing-machine.mjs'
async function fetchResource(path){
  const r=await fetch(new URL(path,import.meta.url))
  if(!r.ok)throw Error('Missing simulation asset '+path)
  return path.endsWith('.json')?r.json():r.arrayBuffer()
}
self.onmessage=async ({data})=>{
  try{
    const {m,mode}=data,code=tags(m)
    if(!policies.includes(mode))throw Error('Unknown memory rule')
    const clock=await machine(...await Promise.all(['./packing-code.json','./cooperative.wasm?v=packed'].map(fetchResource)))
    const row={code,ns:[],ticks:[]}
    let count=0
    for(const [j,unit]of variants.entries()){
      const run=slots=>{
        const update=n=>self.postMessage({unit,slots,count:count+n})
        update(0)
        const y=clock.launch(m,unit,mode,slots,false,update)
        count+=y.grants
        return y
      }
      const a=run(37)
      row.ns.push(a.ns)
      row.ticks.push(a.ticks)
      if(code[j]===52){
        const b=run(33)
        Object.assign(row,{base:a.claims,packed:b.claims,limited:b.ns,limitedTicks:b.ticks})
      }
    }
    self.postMessage({result:row,count})
  }catch(e){self.postMessage({error:e.message})}
}
