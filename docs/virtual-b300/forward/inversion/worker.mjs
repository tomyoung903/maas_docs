import {coupled} from './coupled.mjs'
import {replay} from './supply.mjs'
self.onmessage=({data})=>{
 try{
  if(data.type==='period'){self.postMessage({period:replay()});return}
  const {path,n,k,d,c,miss}=data
  const ref=coupled(path,n,k,294,294,false)
  self.postMessage({status:'Reference complete. Running the selected schedule…'})
  const out=coupled(path,n,k,d,c,miss)
  self.postMessage({ref,out})
 }catch(err){self.postMessage({error:err.message})}
}
