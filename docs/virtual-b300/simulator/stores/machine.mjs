// The Worker calls this with a machine packet, a global rule and a sweep.
// No measured times or native predictions enter the calculation.
import {catalog,material,sha} from '../core/run.mjs'
import {bind,modes} from './bridge.mjs'
export const digest='fa01e46d1ae4e52d0601d38b4fea821a0873e744d29675b371bba4594eff4cb4'
export async function runTrial({op,rows,policy,tags},progress=()=>{},load,bytes){
  if(!Number.isInteger(tags)||tags<0||tags>1036288||!modes.includes(policy))throw Error('Invalid trial')
  progress('Verifying the program and sector stream')
  const programs=await catalog(load),p=programs[op],z=await material(p,p.inputs[rows],load)
  const wasm=bytes??await (await fetch(new URL('replay.wasm',import.meta.url))).arrayBuffer()
  if(await sha(wasm)!==digest)throw Error('Replay module did not match the published digest.')
  const module=await WebAssembly.compile(wasm)
  if(WebAssembly.Module.imports(module).length)throw Error('Unexpected host calls')
  const sim=bind(await WebAssembly.instantiate(module),z)
  sim.reset(policy)
  progress('Running the first prime')
  const cold=sim.prime()
  progress('Running the second prime')
  const second=sim.prime()
  progress('Running the target with '+tags.toLocaleString('en-US')+' scratch tags')
  const target=sim.simulate(tags,false)
  return {target,first:cold.ns,second:second.ns,bytes:sim.bytes}
}
