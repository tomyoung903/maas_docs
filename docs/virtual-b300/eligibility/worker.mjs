import {asset,explain} from './logic.mjs'
import {sourceDigest,prepare,launch,divergence} from './engine.mjs'

let program
self.onmessage=async ({data})=>{
  const {nonce,id,mode,a,b}=data
  try{
    program ??= asset('steps.bin',sourceDigest).then(prepare)
    const machine=await program,stream=mode==='stream'
    const left=launch(machine,id,stream,a),right=launch(machine,id,stream,b)
    const first=divergence(machine,id,stream,a,b)
    self.postMessage({nonce,left,right,first,detail:explain(machine,id,first)})
  }catch(error){self.postMessage({nonce,error:error.message})}
}
