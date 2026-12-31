import {compare,problem,tileName,loadTables,fetchBytes,fetchJSON} from './replay.mjs'
self.onmessage=async({data})=>{
  const stage=label=>self.postMessage({stage:label})
  try{
    stage('Checking input and history files')
    const tables=await loadTables()
    const req=problem(tables,data.id,data.left,data.right)
    const {manifest,receipts}=tables.state
    const top=await fetchJSON('../routes/assets/tiles.json',manifest)
    const q=req.tiles
    const [packed,hashes]=await Promise.all([
      fetchBytes('../routes/assets/'+tileName(q),top.tiles[q].packed),fetchBytes('events.bin',receipts)])
    const stream=new Blob([packed]).stream().pipeThrough(new DecompressionStream('gzip'))
    const program=await new Response(stream).json()
    const out=await compare(program,req,hashes,stage)
    self.postMessage({out})
  }catch(e){self.postMessage({failure:e.message})}
}
