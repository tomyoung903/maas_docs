import {adjacent} from './adjacent.mjs'
import {asset,digest,decodeTile,makePath,run,rules,shape} from './sim.mjs'
async function take(url){
  const r=await fetch(url)
  if(!r.ok)throw Error('Could not load '+url+' ('+r.status+')')
  return r
}
self.onmessage=async({data})=>{
  try{
    const {b,t,rule,rank=null}=data
    const q=shape(b,t)
    if(!rules.includes(rule))throw Error('Unknown rule')
    const notify=stage=>self.postMessage({stage})
    notify('loading')
    const [index,blob]=await Promise.all([
      take('../routes/assets/tiles.json').then(r=>r.json()),
      take('../routes/assets/'+asset(q)).then(r=>r.arrayBuffer())])
    const info=index.tiles[q]
    if(!info||info.bytes!==blob.byteLength||await digest(blob)!==info.packed)throw Error('The untimed program failed the integrity check')
    const stream=new Blob([blob]).stream().pipeThrough(new DecompressionStream('gzip'))
    const source=await new Response(stream).json()
    const input=decodeTile(source,b,t)
    if(rank!==null){
      const pair=adjacent(input,rule.slice(0,4),rank,notify)
      self.postMessage({result:{b,t,rule,q,pair,template:info.template,assetDigest:info.packed}})
      return
    }
    const net=makePath(input,rule)
    notify('cold')
    const cold=run(input,net)
    notify('repeat')
    const repeat=run(input,net)
    const result={b,t,rule,cold,repeat,q}
    self.postMessage({result:{...result,template:info.template,assetDigest:info.packed}})
  }catch(e){
    self.postMessage({error:e.message||String(e)})
  }
}
