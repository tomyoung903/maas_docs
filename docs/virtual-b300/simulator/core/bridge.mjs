// Package the decoded program and warp packets for the event simulation.
// Prediction inputs are anonymous opcodes, sectors, launch geometry and mode.
import {ok} from './decode.mjs'
const roles='alu load store copy shared exit drain barrier'.split(' ')
const fields='ticks ns issues barriers bytes tail calls miss ready pending writes evictions invalidated entry remaining sectors lanes floors peak used serviceFloor hitFloor missFloor extra cap span'.split(' ')
export const modes=['R1A','R1D','R1N','R1M','R0A','C1A','C1D','C0A']
function encode(z){
  const op=[],paths=[],desc=[],spec=[]
  for(const path of z.code){
    const start=op.length/8
    for(const a of path){
      const index=roles.indexOf(a.kind)
      ok(index>=0&&a.slot<9&&a.lag<=32&&a.gap>=1&&a.src<8&&a.dst<8&&a.wait<=63)
      op.push(a.slot,index,a.count,a.lag,a.dst,a.src,a.gap,a.wait)
    }
    paths.push([start,op.length/8])
  }
  for(let k=0;k<z.path.length;k++)spec.push(...paths[z.path[k]],z.addr[k],z.addr[k+1]-1)
  for(const x of z.waves){
    desc.push(x.length)
    for(const y of x)desc.push(y.length,...y)
  }
  const head=[z.per,z.blocks,z.data.length,z.extent,z.path.length,z.waves.length,op.length/8,desc.length,z.spanAll,z.spanRead]
  const data=new Uint32Array(10+op.length/4+spec.length+desc.length+z.data.length)
  data.set(head)
  new Uint8Array(data.buffer).set(op,40)
  let cursor=10+op.length/4
  for(const a of [spec,desc,z.data]){data.set(a,cursor);cursor+=a.length}
  ok(cursor===data.length)
  return data
}
export function bind(instance,z){
  const x=instance.exports,buf=x.memory
  const bytes=encode(z),base=x.begin()
  const span=4*z.extent+8*(z.extent/4+1036288),required=base+bytes.byteLength+span
  ok(required<2**30,'Program too large for this browser.')
  if(buf.buffer.byteLength<required)buf.grow(Math.ceil((required-buf.buffer.byteLength)/65536))
  new Uint32Array(buf.buffer,base,bytes.length).set(bytes)
  ok(x.init(bytes.byteLength)===required-base)
  const memory=new Uint8Array(buf.buffer,base+bytes.byteLength,span)
  const metrics=()=>{
    const m=new BigUint64Array(buf.buffer,x.result(),fields.length),out={}
    for(let i=0;i<fields.length;i++){
      out[fields[i]]=Number(m[i]);ok(Number.isSafeInteger(out[fields[i]]),'counter overflow')
    }
    ok(out.issues===z.issues&&out.barriers===z.barriers&&out.bytes===(z.reads+z.writes)*32)
    return out
  }
  const call=(fn,...args)=>{
    try{fn(...args)}catch(e){throw Error('Step check at replay.c line '+x.status()+'. '+e.message)}
    return metrics()
  }
  let snapshot=null,mode,ready=false
  function reset(code,ordered=false){
    ok(modes.includes(code))
    x.configure(+(code[0]==='R'),+code[1],+('AD'.includes(code[2])),+('DM'.includes(code[2])),+ordered)
    snapshot=null;ready=false;mode=code
  }
  function prime(){return call(x.prime)}
  function simulate(tags,remember=true){
    const cap='DM'.includes(mode[2])?690858:1036288
    ok(Number.isInteger(tags)&&tags>=0&&tags<=cap,'Invalid intervening tags')
    if(ready){ok(snapshot,'No saved state');memory.set(snapshot);x.rewindState()}
    if(!ready&&remember)snapshot=memory.slice()
    const out=call(x.follow,tags);ready=true
    return out
  }
  return {reset,prime,simulate,bytes:required}
}
