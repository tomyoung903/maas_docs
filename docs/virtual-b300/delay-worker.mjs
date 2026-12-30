// Accept only rule choices. There are no reference durations in this worker.
import {read,run} from './individual.mjs'
const source=async f=>{
  const r=await fetch(new URL(f,import.meta.url))
  if(!r.ok)throw Error('Could not read '+f)
  return r.text()
}
const inputs=Promise.all(['multiply.txt','chip-joint.txt'].map(source)).then(p=>read(...p))
self.onmessage=async({data})=>{
  try{
    const {lag,posted,grouped,mask}=data
    const programs=await inputs
    for(const [i,p] of programs.entries()){
      const result=run(p,lag,posted,grouped,mask)
      postMessage({i,result})
    }
  }catch(err){postMessage({error:err.message})}
}
