// Forecasts use only anonymous program packets, their untimed geometry,
// a cache intervention and a globally selected machine rule.
import {modes,tensor} from './memory.mjs'
export {modes}
const expected={
 'programs.bin':'62707c24b69ee3d9db4929e954ed503c1312108af61b37858552b78a7d1e398f',
 'index.json':'52a4cf8aa0850621f0161149a1ab1c403792bd6e465f9dc4b914de76cf268ee4',
 'memory.wasm':'975575ae3c8a2221000e406b55775a587a505e6d595ae2271fff91cd12233055'
}
const requireOK=(x,s)=>{if(!x)throw Error(s)}
export const digest=async b=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),v=>v.toString(16).padStart(2,'0')).join('')
const fetchFile=async f=>{
 const r=await fetch(new URL(f,import.meta.url))
 requireOK(r.ok,'Cannot fetch '+f+' · HTTP '+r.status)
 return new Uint8Array(await r.arrayBuffer())
}
async function asset(load,f){
 const b=await load(f)
 requireOK(await digest(b)===expected[f],'Integrity check failed for '+f)
 return b
}
export async function catalog(load=fetchFile){
 return JSON.parse(new TextDecoder().decode(await asset(load,'index.json')))
}
export function pressure(mode,sweep){
 requireOK(modes.includes(mode),'Unknown policy '+mode)
 requireOK(Number.isSafeInteger(sweep)&&sweep>=0&&sweep<=320,'The distinct sweep must be an integer from 0 to 320 MiB.')
 const base=mode.length===1?'R1A':mode,cap='DM'.includes(base[2])?690858:1036288
 return Math.min(cap,sweep*('AD'.includes(base[2])?8192:4096))
}
export async function forecast({op,rows,mode='R1A',sweep=0},notify=()=>{},load=fetchFile){
 const tags=pressure(mode,sweep)
 const catalogData=await catalog(load)
 requireOK(Object.hasOwn(catalogData,op)&&Number.isSafeInteger(rows)&&Object.hasOwn(catalogData[op],rows),'Unsupported program or shape')
 const info=catalogData[op][rows]
 const [stream,binary]=await Promise.all(['programs.bin','memory.wasm'].map(f=>asset(load,f)))
 const bytes=stream.subarray(info.offset,info.offset+info.size)
 const plain=await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer()
 requireOK(info.n*4===plain.byteLength&&await digest(plain)===info.hash,'Invalid launch packet')
 const sim=await tensor(binary),a=sim.configure(new Uint32Array(plain),info.slots,info.fixed,mode)
 const hashes=[]
 async function call(pass){
   const result=sim.launch(pass,notify)
   hashes.push(await digest(new Uint32Array(mode.length===1?[...result.raw,...result.spill]:result.raw)))
   delete result.raw
   return result
 }
 const first=await call(0),second=await call(0),target=await call(tags)
 return {key:info.key,mode,sweep,tags,allocated:a.tag,ram:sim.ram,first:first.ns,second:second.ns,target,hashes}
}
