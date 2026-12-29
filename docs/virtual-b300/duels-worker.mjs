import {clocks,schedules} from "./duels-machine.mjs"
let ready
async function resource(file){
  const r=await fetch(new URL(file,import.meta.url))
  if(!r.ok)throw new Error("Could not read "+file)
  return file.endsWith(".wasm")?r.arrayBuffer():r.text()
}
async function start(){
  const [binary,source]=await Promise.all([resource("duels.wasm"),resource("duels-paths.txt")])
  return clocks(binary,source)
}
self.onmessage=async ({data:{index,stream}})=>{
  try{
    const {compute}=await (ready??=start())
    let completed=0
    for(const kind of schedules){
      for(const offset of [0,1]){
        const value=compute(2*index+offset,kind,stream)
        self.postMessage({kind,offset,value,completed:++completed})
      }
    }
  }catch(err){self.postMessage({error:String(err)})}
}
