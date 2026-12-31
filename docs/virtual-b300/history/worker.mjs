import {asset,digest,decodeTile,makePath,run,rules,shape} from './sim.mjs'
async function load(url){
  const r=await fetch(url)
  if(!r.ok)throw Error('Could not load '+url+' ('+r.status+')')
  return r.arrayBuffer()
}
self.onmessage=async({data})=>{
  try{
    const {b,t,rule,mask}=data
    if(!Number.isInteger(mask)||mask<0||mask>15||!rules.includes(rule))throw Error('Unknown memory rule or mask')
    const q=shape(b,t),progress=stage=>self.postMessage({stage})
    progress('Loading the untimed template')
    const [idx,bin]=await Promise.all(['tiles.json',asset(q)].map(f=>load('../routes/assets/'+f)))
    if(await digest(idx)!=='a24f7c2baa1efe5d6b6ca2f6a6b11416e008f5c8d813031a80e81ca753bb5f09')throw Error('Invalid template list')
    const meta=JSON.parse(new TextDecoder().decode(idx)).tiles[q]
    if(!meta||meta.bytes!==bin.byteLength||await digest(bin)!==meta.packed)throw Error('Invalid template')
    const raw=new Blob([bin]).stream().pipeThrough(new DecompressionStream('gzip'))
    const z=decodeTile(await new Response(raw).json(),b,t)
    const net=makePath(z,rule,mask)
    const next=()=>{
      let locks=0
      const result=run(z,net,null,()=>{locks++})
      return {...result,locks}
    }
    progress('Running the previous launch')
    const before=next()
    progress('Running the fixed target')
    const target=next()
    self.postMessage({result:{b,t,mask,rule,before,target,template:meta.packed}})
  }catch(e){self.postMessage({error:e.message||String(e)})}
}
