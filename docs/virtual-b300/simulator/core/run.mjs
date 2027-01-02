// Timing-free replay. Inputs are instructions, coalesced sector addresses,
// launch geometry, cache preparation and a shared rule. No timing table.
import {ok,decode} from './decode.mjs'
import {bind,modes} from './bridge.mjs'
import {unpack} from './unpack.mjs'
export {modes}
export const catalogHash='00a7a28d3438f32d38523b288cece6c9ef16a5d9e391fcde7993751fb544e698'
export const codeHash='5c475143a6c8712e7df7dd057b214ba3c0053c858294130015170d5788d504cb'
export const sha=async b=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),x=>x.toString(16).padStart(2,'0')).join('')
const text=new TextDecoder('utf-8',{fatal:true})
export async function unzip(b){
  const stream=new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate'))
  return new Uint8Array(await new Response(stream).arrayBuffer())
}
export async function readFile(name){
  const response=await fetch(new URL(name,import.meta.url))
  if(!response.ok)throw Error('Could not load '+name+' (HTTP '+response.status+').')
  return new Uint8Array(await response.arrayBuffer())
}
export async function catalog(load=readFile){
  const b=await load('programs.json')
  ok(await sha(b)===catalogHash,'Input list failed the integrity check')
  return JSON.parse(text.decode(b))
}
export async function moduleFor(load=readFile){
  const b=await load('replay.wasm')
  ok(await sha(b)===codeHash,'Model failed the integrity check')
  const code=await WebAssembly.compile(b)
  ok(WebAssembly.Module.imports(code).length===0,'No external calls permitted')
  return code
}
export async function material(program,input,load=readFile,inflate=unzip){
  const b=await load(program.file)
  ok(program.bytes===b.byteLength&&await sha(b)===program.digest,'Kernel packet file')
  const payload=b.subarray(input.offset,input.offset+input.length)
  ok(payload.length===input.length&&await sha(payload)===input.digest,'Compressed launch')
  const parts=unpack(await inflate(payload))
  const h=await Promise.all(parts.map(sha))
  ok(h.every((v,j)=>input.parts[j]===v),'Decoded inputs')
  const [x,y,r]=parts
  const z=decode(text.decode(x),text.decode(y),new Uint32Array(r.buffer))
  ok(z.input===program.program&&z.path.length===input.warps&&z.per===input.perBlock&&z.data[12]===input.touched)
  ok(z.reads===input.reads&&z.writes===input.stores&&z.requests===input.ops)
  return z
}
export function preparation(mode,first=0,last=0,overlap=0){
  ok(modes.includes(mode),'Unknown rule')
  ok([first,last,overlap].every(x=>Number.isInteger(x)&&x>=0&&x<=320),'Passes use integer MiB between 0 and 320')
  ok(overlap<=Math.min(first,last),'Overlap exceeds the smaller pass')
  const cap='DM'.includes(mode[2])?690858:1036288,write='AD'.includes(mode[2])
  const distinct=first+last-overlap
  // Each MiB is half reads and half writes. A tag covers 128 bytes.
  const raw=distinct*(write?8192:4096),tags=Math.min(raw,cap)
  return {first,last,overlap,distinct,raw,tags,cap}
}
export function engine(code,z){
  const run=bind(new WebAssembly.Instance(code),z)
  const features={blocks:z.blocks,warps:z.path.length,waves:z.waves.length,issues:z.issues,
    barriers:z.barriers,reads:z.reads,stores:z.writes,requests:z.requests,readSet:z.data[10],
    writeSet:z.data[11],sectorSet:z.data[12],tags:z.spanAll,readTags:z.spanRead,
    pathCount:z.code.length,memory:run.bytes}
  let saved=null
  function begin(key,ordered=false,step=()=>{}){
    ok(modes.includes(key))
    saved=null;run.reset(key,ordered)
    step('Issuing the first call')
    const first=run.prime()
    step('Issuing the second call')
    const second=run.prime()
    step('Checking the no-sweep reference')
    const warm=run.simulate(0)
    ok(first.issues===second.issues&&second.issues===warm.issues)
    saved={mode:key,ordered,first,second,warm}
    return saved
  }
  function issue(prep,step=()=>{}){
    ok(saved&&prep.cap===saved.first.cap,'No live cache state')
    step('Issuing the target after the scratch passes')
    const target=prep.tags===0?saved.warm:run.simulate(prep.tags)
    // The artifact retains the post-prime state and restores it before each third call.
    const change=target.ns-saved.warm.ns
    ok(target.ticks>0&&target.issues===features.issues)
    return {...saved,change,prep,target,features}
  }
  return {begin,issue,features}
}
