import {parseMachine} from "./chip.mjs?v=61"
const kinds=["alu","load","store","copy","shared","barrier","drain","exit"]
export const schedules=["wave","split","flow"]
const fields=["ticks","issues","bytes","barriers","ctas","reuses","first_end","initial_end","next_issue","last_open"]

// Pack only the anonymous launch and machine description. All observations,
// names, reference answers and measurement uncertainties stay outside here.
export function pack(p){
  const a=[p.w,p.sms,p.grid,p.clock,p.bus,p.mem,p.programs.length,p.waves.length]
  for(const path of p.programs){
    a.push(path.length)
    for(const o of path)a.push(o.p,kinds.indexOf(o.op),o.work,o.bytes,o.gap,o.read,o.write,o.mask)
  }
  for(const groups of p.waves){
    a.push(groups.length)
    for(const g of groups)a.push(g.copies,g.ids.length,...g.ids)
  }
  if(a.length>1048576||a.some(v=>!Number.isSafeInteger(v)||v<0||v>4294967295))throw Error("unsupported instruction program")
  return new Uint32Array(a)
}

export async function clocks(wasm,paths){
  const {instance:{exports:api}}=await WebAssembly.instantiate(wasm,{})
  const programs=parseMachine(paths)
  const bytes=api.memory.buffer
  const input=new Uint32Array(bytes,api.input(),1048576)
  const out=new Uint32Array(bytes,api.output(),168)
  function compute(i,kind,stream){
    const p=programs[i]
    if(!p||!schedules.includes(kind)||typeof stream!=="boolean")throw Error("unknown program or clock")
    const serial=pack(p)
    input.set(serial)
    api.run(serial.length,schedules.indexOf(kind),Number(stream))
    const answer={ns:Math.ceil(out[0]*1000000/p.clock),waves:p.waves.length}
    for(const [j,key] of fields.entries())if(kind==="flow"||j<5)answer[key]=out[j]
    if(kind==="flow")answer.loads=Array.from(out.subarray(11,11+out[10]))
    return answer
  }
  return {compute,count:programs.length}
}
