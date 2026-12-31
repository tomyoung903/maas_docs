import {open,execute} from './run.mjs'
let pending,live
self.onmessage=async({data:{id,mode,index}})=>{
  try{
    if(index!==undefined){
      if(!live||id!==live.id||mode!==live.mode)throw Error('Run this input before inspecting it')
      postMessage({index,rows:live.around(index)})
      return
    }
    live=null
    postMessage({status:'Verifying program and port assignments…'})
    pending??=open()
    const {input,code,layout}=await (await pending)(id)
    const {around,out}=await execute(input,mode,status=>postMessage({status}))
    live={id,mode,around}
    const focus=out.pair.delta?.[0][0]??0
    postMessage({id,mode,out,code,layout,focus,rows:around(focus)})
  }catch(e){
    pending=null
    postMessage({error:String(e.message||e)})
  }
}
