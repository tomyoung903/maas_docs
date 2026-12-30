import {programs,predict} from './writes.mjs'
let pending
async function source(){
  const r=await fetch('./chip-joint.txt')
  if(!r.ok)throw new Error('The programs did not load.')
  return programs(await r.text())
}
self.onmessage=async({data:{serial,mask}})=>{
  try{
    pending??=source()
    const q=await pending
    // Both paths and both schedules come entirely from the untimed file.
    const results=q.map(input=>predict(input,mask))
    self.postMessage({serial,mask,results})
  }catch(e){
    pending=null
    self.postMessage({serial,error:e.message})
  }
}
