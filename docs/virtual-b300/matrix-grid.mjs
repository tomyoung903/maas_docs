import {engine} from './matrix-clock.mjs?v=82'
import {ring} from './ring.mjs?v=82'
let machine=null,programs=null
async function getPrograms(){
  const data=await fetch('./matrix-code.json')
  if(!data.ok)throw Error('Missing matrix programs')
  return data.json()
}
async function readEngine(){
  try{
    const r=await fetch('./cooperative.wasm')
    if(r.ok)return await engine(await r.arrayBuffer())
  }catch(e){
    // Browsers without WebAssembly can run the independent interpreter.
  }
  const {cooperative}=await import('./cooperative.mjs?v=82')
  return {simulate(p,mode,poll,progress){
    const claims=[]
    let steps=0
    const a=cooperative(p,mode,poll,row=>{
      if(row[4]&&p.program[row[2]][0]==='Cnext')claims.push([row[0],row[7]])
      if(++steps%131072===0&&progress)progress(steps)
    })
    return {...a,claims}
  }}
}
const logs=new Map()
export async function matrices(mode,progress){
  if(!programs)programs=getPrograms()
  if(!machine)machine=readEngine()
  const [list,controller]=await Promise.all([programs,machine])
  const out=[]
  for(const [idx,p]of list.entries()){
    const separate=p.cluster[0]===1
    const k=idx+'.'+mode
    if(!logs.has(k)){
      if(progress)progress(idx,0)
      if(separate){
        const {ticks,ns,w,grid,issues,request_bytes}=ring(p,mode==='stream')
        logs.set(k,{ticks,ns,w,grid,issues,request_bytes,conditions:[p.edge?'grid-edge':'direct-output']})
      }else{
        const a=controller.simulate(p,mode,true,steps=>progress&&progress(idx,steps))
        const {grid,tiles,claims,workers}=a
        if(tiles!==claims.length||workers.length!==grid)throw Error('Missing grid events')
        const owners=Array(grid).fill(1)
        for(let j=0;j<tiles-grid;j++)owners[claims[j][0]]++
        if(!workers.every((u,i)=>u[12]===owners[i]))throw Error('Assignment mismatch')
        logs.set(k,{...a,ranks:p.cluster[0]*p.cluster[1],mode})
      }
    }
    out.push(logs.get(k))
  }
  return out
}
