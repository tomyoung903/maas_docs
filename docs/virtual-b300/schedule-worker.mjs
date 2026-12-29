import {validate} from "./schedule-machine.mjs"
async function read(file){
  const response=await fetch(new URL(file,import.meta.url))
  if(!response.ok)throw Error("Could not load the schedule data")
  return response
}
self.onmessage=async({data:n})=>{
  try{
    const [code,trace]=await Promise.all([read("./schedule-program.json"),read("./schedule-table.bin")])
    const result=validate(await code.json(),new Uint8Array(await trace.arrayBuffer()),n)
    self.postMessage({n,result})
  }catch(e){self.postMessage({error:e.message})}
}
