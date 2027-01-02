// The file is a concatenation of individually gzipped frames. Each frame
// has sector words expressed as second differences at a fixed block stride.
// The stride is for storage only. It never enters the simulation.
import {decode,ok} from './order_dictionary.mjs'
export async function digest(b){
  const u=new Uint8Array(await crypto.subtle.digest('SHA-256',b))
  return Array.from(u,w=>w.toString(16).padStart(2,'0')).join('')
}
export async function unpack(data,f){
  ok(await digest(data)===f.digest,'input digest')
  const chunk=new Blob([data]).stream().pipeThrough(new DecompressionStream('gzip'))
  const buf=await new Response(chunk).arrayBuffer(),a=new DataView(buf),get=i=>a.getUint32(i,true)
  ok(buf.byteLength===f.expanded&&get(0)===0x3230474f,'frame length or magic')
  const h=get(4),p=get(8),n=get(12),d=get(16)>>>1,sparse=get(16)&1
  ok(n>=14&&d>0&&d<=n&&20+h+p<=a.byteLength,'sizes')
  const text=new TextDecoder(),launch=new Uint8Array(buf,20,h),route=new Uint8Array(buf,20+h,p)
  const words=new Uint32Array(n)
  let off=20+h+p
  if(sparse){
    let at=0
    for(;off<a.byteLength;off+=8){
      const gap=get(off);at+=gap
      ok(at<n&&(gap||off===20+h+p),'sparse delta')
      words[at]=get(off+4)
    }
  }else for(let i=0;i<n;i++,off+=4)words[i]=get(off)
  ok(off===a.byteLength,'packed words')
  for(let pass=0;pass<2;pass++)for(let i=d;i<n;i++)words[i]+=words[i-d]
  ok(await digest(launch)===f.launch&&await digest(route)===f.route&&await digest(words)===f.sectors,'reconstruction')
  const z=decode(text.decode(launch),text.decode(route),words)
  ok(z.input===f.id,'identity')
  return z
}
export async function fetchFrame(f,root=new URL('./',import.meta.url)){
  const r=await fetch(new URL('inputs/part-'+f.bucket+'.bin',root))
  ok(r.ok,'input file '+r.status)
  const data=new Uint8Array(await r.arrayBuffer(),f.offset,f.size)
  return unpack(data,f)
}
