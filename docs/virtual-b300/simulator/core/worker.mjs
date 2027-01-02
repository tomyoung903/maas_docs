import {catalog,moduleFor,material,preparation,engine} from './run.mjs'
let state=null,compiled,programs
const step=stage=>self.postMessage({stage})
self.onmessage=async({data})=>{
  const {op,rows,mode,first,last,overlap}=data
  try{
    const p=preparation(mode,first,last,overlap)
    const key=op+'/'+rows
    if(state?.key!==key){
      state=null;step('Checking the launch and sector stream')
      programs??=await catalog();compiled??=await moduleFor()
      const desc=programs[op]
      const z=await material(desc,desc.inputs[rows])
      state={key,sim:engine(compiled,z),mode:null}
    }
    if(state.mode!==mode){
      state.sim.begin(mode,false,step)
      state.mode=mode
    }
    const result=state.sim.issue(p,step)
    self.postMessage({result,op,rows})
  }catch(e){state=null;self.postMessage({error:e.message})}
}
