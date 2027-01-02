import {decode,ok} from './decode.mjs'
import {unpack} from './unpack.mjs'
import {checkWaves} from './graph.mjs'
import {sum,verifyPanel,panelDigest} from './engine.mjs'
const dec=new TextDecoder('utf-8',{fatal:true})
const enc=new TextEncoder()
export const digest=async b=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),x=>x.toString(16).padStart(2,'0')).join('')
export async function readPanel(b){
  ok(await digest(b)===panelDigest,'The panel changed. Reload the page.')
  const data=JSON.parse(dec.decode(b))
  verifyPanel(data)
  return data
}
export async function inflate(b){
  const stream=new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate'))
  return new Uint8Array(await new Response(stream).arrayBuffer())
}
// The assignment is reconstructed from the same launch descriptor, before
// walking each recorded sector address. No timing sample enters the graph.
function writers(z){
  const counts=new Uint32Array(z.extent),owner=new Int32Array(z.extent)
  let steps=0
  for(let w=0;w<z.path.length;w++){
    let i=z.addr[w]
    for(let left=z.data[i-1];left>0;left--){
      const wd=z.data[i++],n=(wd>>>25&31)+1,scatter=(wd>>>30&1)
      if(!(wd>>>31)){i+=(n-1)*scatter;continue}
      for(let j=0;j<n;j++){
        const s=j&&scatter?z.data[i++]:(wd&33554431)+j
        counts[s]++
        if(!owner[s])owner[s]=w+1
        if(owner[s]!==w+1)owner[s]=-1
        steps++
      }
    }
    ok(i+1===z.addr[w+1])
  }
  let unique=0,repeats=0,multiple=0,low=Infinity,high=0
  for(let j=0;j<counts.length;j++)if(counts[j]){
    unique++;repeats+=+(counts[j]>1);multiple+=+(owner[j]<0)
    low=Math.min(low,counts[j]);high=Math.max(high,counts[j])
  }
  ok(steps===z.writes&&unique===z.data[11])
  return {unique,repeats,multiple,low:unique?low:0,high}
}
export async function check(row,chunk,meta,decompress=inflate){
  const [file,off,n,zip,a,b,c,size]=row.packet
  ok(chunk.length===meta[2]&&await digest(chunk)===meta[1],'Shard hash')
  const buf=chunk.subarray(off,off+n)
  ok(buf.length===n&&await digest(buf)===zip,'Input hash')
  const [x,y,raw]=unpack(await decompress(buf))
  ok(raw.length===size&&await digest(x)===a&&await digest(y)===b&&await digest(raw)===c,'Stream hash')
  const z=decode(dec.decode(x),dec.decode(y),new Uint32Array(raw.buffer))
  const lines=row.waves.map(w=>'wave '+w.join(' ')+'\n').join('')
  ok(row.id===z.input+'-'+row.rows&&await digest(enc.encode(lines))===row.receipt,'Wave receipt')
  const floor=checkWaves(z,row.waves)
  ok(floor===row.bounds[12]&&z.reads===row.reads&&z.writes===row.stores,'Reconstructed values')
  ok(z.data[10]===row.readSet&&z.data[11]===row.storeSet&&z.requests===sum(row.waves.map(w=>w[6])))
  return {floor,warps:z.path.length,blocks:z.blocks,ops:z.requests,issues:z.issues,tags:z.spanAll,
    reads:z.reads,stores:z.writes,waves:z.waves.length, ...writers(z)}
}
