#!/usr/bin/env node
// Node.js 22. No packages, GPU, build, application timings or network.
import {readFileSync as read} from 'node:fs'
import {inflateSync} from 'node:zlib'
import {catalog,moduleFor,material,preparation,engine,modes} from './core/run.mjs'
const load=f=>read(new URL('./core/'+f,import.meta.url))
const usage=`Run a B300 model from archived instruction and address streams
  node predict.mjs --list
  node predict.mjs at_sum 6048 --sweep 320
  node predict.mjs at_layernorm 1216 --first 48 --sweep 48 --overlap 24 --mode R1D --json
Pass sizes and overlap are integer MiB in [0,320]. Empty passes cost nothing.
Each pass consists of equal read and write traffic. Only the next kernel is timed.
Modes: ${modes.join(', ')}. Default R1A. Width 4096. Default scratch 0 MiB.
--ordered sends all instructions through the global event heap for a slower cross-check.`
async function execute(args){
  if(args.length===0||args.includes('--help')){console.log(usage);return}
  const registered=await catalog(load)
  if(args.length===1&&args[0]==='--list'){
    for(const [k,v]of Object.entries(registered))console.log(k.padEnd(22),Object.keys(v.inputs).join(' '))
    return
  }
  const [op,size,...flags]=args,desc=registered[op]
  if(!Object.hasOwn(registered,op)||!Object.hasOwn(desc.inputs,size))throw Error('Unsupported operator or row count. Use --list.')
  const options={first:0,sweep:0,overlap:0,mode:'R1A',json:false,ordered:false},seen=new Set()
  while(flags.length){
    const flag=flags.shift()
    if(!flag.startsWith('--')||seen.has(flag))throw Error('Expected a new option. Use --help.')
    seen.add(flag)
    const k=flag.slice(2)
    if(!Object.hasOwn(options,k))throw Error('Unknown option '+flag)
    if(['ordered','json'].includes(k))options[k]=true
    else{
      const v=flags.shift()
      if(!v||k!=='mode'&&!/^\d+$/.test(v))throw Error('Missing or invalid value for '+flag)
      options[k]=k==='mode'?v:Number(v)
    }
  }
  const {first,sweep,overlap,mode,json,ordered}=options
  const prep=preparation(mode,first,sweep,overlap)
  const code=await moduleFor(load)
  const z=await material(desc,desc.inputs[size],load,inflateSync)
  const sim=engine(code,z)
  sim.begin(mode,ordered)
  const v=sim.issue(prep)
  const result={op,rows:Number(size),width:4096,...v}
  if(json){console.log(JSON.stringify(result));return}
  console.log(op,'·',size,'rows ·',mode,'· virtual B300 at 2,032 MHz')
  console.log('Model time',v.target.ns,'ns ·',v.target.ticks,'ticks')
  console.log('No sweep',v.warm.ns,'ns · change',v.change,'ns')
  console.log('Distinct scratch',v.prep.distinct,'MiB ·',v.prep.tags,'inserted tags')
  console.log('Simulation',z.issues,'warp instructions ·',z.waves.length,z.waves.length===1?'wave ·':'waves ·',z.requests,'memory instructions')
  console.log('Read sectors',v.target.ready,'ready ·',v.target.pending,'pending ·',v.target.miss,'misses')
  console.log('Model output only. Use --json for the full record.')
}
execute(process.argv.slice(2)).catch(e=>{console.error(e.message);process.exitCode=1})
