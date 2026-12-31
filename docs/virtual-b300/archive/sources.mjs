// File selection is separate from prediction. The complete reconstructed
// byte stream must match the SHA-256 in the index before any execution.
import {rankSource} from './selection.mjs'
const asHex=bytes=>[...new Uint8Array(bytes)].map(v=>v.toString(16).padStart(2,'0')).join('')
const sha=async body=>asHex(await crypto.subtle.digest('SHA-256',body))
export async function unpack(payload,h){
  const data=Uint8Array.from(atob(payload),c=>c.charCodeAt(0))
  const body=await new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer()
  if(await sha(body)!==h)throw Error('Program digest mismatch')
  return new TextDecoder('utf-8',{fatal:true}).decode(body)
}
export function sources(read,extract=unpack,digest=sha){
  const files=new Map()
  async function table(name){
    if(!files.has(name))files.set(name,read(name))
    return files.get(name)
  }
  return async function load([,op,t,d,h]){
    if(op==='fi_topk'){
      const src=rankSource(t,await table('rank-'+d))
      if(await digest(new TextEncoder().encode(src))!==h)throw Error('Selection digest mismatch')
      return src
    }
    const book=await table(op==='at_sdpa'?'attention-programs':op==='v_mla'?'decode-'+h[0]:'programs')
    if(!Object.hasOwn(book,h))throw Error('Program not in the selected file')
    return extract(book[h],h)
  }
}
