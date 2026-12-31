import {settings,study} from './study.mjs'
import {asset,digest,decodeTile} from './routed.mjs'
async function take(url){
  const r=await fetch(url)
  if(!r.ok)throw Error('Could not load '+url+' ('+r.status+')')
  return r
}
self.onmessage=async({data})=>{
  try{
    const {b,t,layout,discount}=data
    const {q}=settings(b,t,layout,discount)
    const notify=stage=>self.postMessage({stage})
    notify('loading')
    const [index,blob]=await Promise.all([
      take('assets/tiles.json').then(r=>r.json()),
      take('assets/'+asset(q)).then(r=>r.arrayBuffer())])
    const info=index.tiles[q]
    if(!info||info.bytes!==blob.byteLength||await digest(blob)!==info.packed)throw Error('The untimed program failed the integrity check')
    const stream=new Blob([blob]).stream().pipeThrough(new DecompressionStream('gzip'))
    const source=await new Response(stream).json()
    const input=decodeTile(source,b,t)
    const result=study(input,layout,discount,notify)
    self.postMessage({result:{...result,template:info.template,assetDigest:info.packed}})
  }catch(e){
    self.postMessage({error:e.message||String(e)})
  }
}
