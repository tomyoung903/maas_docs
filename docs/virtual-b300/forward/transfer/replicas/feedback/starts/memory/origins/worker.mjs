// The worker receives one untimed job and its simulation settings.
import {play,asset} from './simulate.mjs'
self.onmessage=async e=>{
  try{
    const job=e.data
    const response=await fetch(new URL(asset,import.meta.url))
    if(!response.ok)throw Error('The simulation module was unavailable.')
    const records=play(await response.arrayBuffer(),job,seed=>self.postMessage({event:'begin',seed}))
    self.postMessage({event:'done',records})
  }catch(error){
    self.postMessage({event:'error',text:error.message})
  }
}
