import {matrices} from './matrix-grid.mjs?v=82'
import {twoStage} from './split.mjs?v=76'
import {vary} from './exchange.mjs?v=72'
import {cluster,getClusters} from './cluster.mjs?v=61'
import {ring,getRings} from './ring.mjs?v=82'
import {parseMachine,simulate,matrixScenarios} from './chip.mjs?v=72'
import {normal,getRadix} from './radix.mjs?v=59'
const cache=new Map(),runs=new Map()
let radix=null,tensors=null,pairs=null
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
    if(variant==='tickets'){
      if(!['stream','local'].includes(mode))throw Error('Invalid memory rule')
      const results=await matrices(mode)
      self.postMessage({key,results:results.filter(r=>r.tiles>r.grid)})
      return
    }
    if(!['full','joint','alt','sector','flat'].includes(variant)||!['stream','local'].includes(mode))throw Error('Bad scenario')
    const paths=await inputs(variant)
    if(!runs.has(key)){
      const results=paths.map(p=>({...simulate(p,mode),grid:p.grid,w:p.w,mat:variant==='full'?matrixScenarios(p):null}))
      if(variant==='full'){
        const note=progress=>self.postMessage({key,progress})
        note('Tracing tensor instructions…')
        if(!tensors)tensors=getRings()
        for(const p of await tensors){
          const {ticks,ns,w,grid,issues,request_bytes,conditions}=ring(p,mode==='stream')
          results.push({ticks,ns,w,grid,issues,request_bytes,conditions})
        }
        if(!pairs)pairs=getClusters()
        for(const p of await pairs){
          const {ticks,ns,w,grid,issues,request_bytes,conditions}=cluster(p,mode)
          results.push({ticks,ns,w,grid,issues,request_bytes,conditions})
        }
        note('Running the remaining single launches…')
        const extra=await inputs('nine')
        for(const p of extra)results.push({...simulate(p,mode),grid:p.grid,w:p.w})
        const soft=await inputs('exchange')
        for(const p of soft)results.push(vary(p,mode))
        note('Replaying the two-stage graphs…')
        results.push(...twoStage(await inputs('split'),mode))
        const current=results.length
        results.push(...await matrices(mode,(j,n)=>note('Input '+(current+j+1)+(n?' · '+n.toLocaleString('en-US')+' warp instructions':' · scheduling…'))))
      }
      runs.set(key,results)
    }
    self.postMessage({key,results:runs.get(key)})
  }catch(e){self.postMessage({key,error:String(e)})}
}
