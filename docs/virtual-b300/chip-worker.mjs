import {parseMachine,simulate} from './chip.mjs'
const cache=new Map(),runs=new Map()
self.onmessage=async({data})=>{
  const [variant,mode]=data
  const key=variant+'.'+mode
  try{
    if(!['joint','alt','sector','flat'].includes(variant)||!['stream','local'].includes(mode))throw Error('Bad scenario')
    if(!cache.has(variant)){
      const r=await fetch('./chip-'+variant+'.txt')
      if(!r.ok)throw Error('Launch descriptions unavailable')
      cache.set(variant,parseMachine(await r.text()))
    }
    if(!runs.has(key))runs.set(key,cache.get(variant).map(p=>({...simulate(p,mode),grid:p.grid,w:p.w})))
    self.postMessage({key,results:runs.get(key)})
  }catch(e){self.postMessage({key,error:String(e)})}
}
