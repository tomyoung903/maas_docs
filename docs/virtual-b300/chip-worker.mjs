import {parseMachine,simulate,matrixScenarios} from './chip.mjs?v=57'
import {normal,getRadix} from './radix.mjs?v=57'
const cache=new Map(),runs=new Map()
let radix=null
async function inputs(variant){
  if(!cache.has(variant)){
    cache.set(variant,(async()=>{
      const r=await fetch('./chip-'+variant+'.txt')
      if(!r.ok)throw Error('Launch descriptions unavailable')
      const paths=parseMachine(await r.text())
      if(variant==='full'){
        if(!radix)radix=getRadix()
        paths.push(normal(...await radix).machine)
      }
      return paths
    })())
  }
  return cache.get(variant)
}
self.onmessage=async({data})=>{
  const [variant,mode]=data
  const key=variant+'.'+mode
  try{
    if(!['full','joint','alt','sector','flat'].includes(variant)||!['stream','local'].includes(mode))throw Error('Bad scenario')
    const paths=await inputs(variant)
    if(!runs.has(key))runs.set(key,paths.map(p=>({...simulate(p,mode),grid:p.grid,w:p.w,mat:variant==='full'?matrixScenarios(p):null})))
    self.postMessage({key,results:runs.get(key)})
  }catch(e){self.postMessage({key,error:String(e)})}
}
