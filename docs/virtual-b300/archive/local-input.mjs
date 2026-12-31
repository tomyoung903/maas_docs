// Local text import for the standalone compiler. Only user-selected text enters this worker.
import {parseMachine} from './chip.mjs'
import {simulator} from './simulator.mjs'
const demand=(ok,msg)=>{if(!ok)throw Error(msg)}
const expected='B 148 2032000 7680 3996000'
const status='Use the program exported by predict.py --output.'
const natural='(?:0|[1-9][0-9]{0,9})'
const rec=new RegExp('^(?:K(?: '+natural+'){4}|[PW] '+natural+'|G(?: '+natural+'){2,65}|[a-z]+ [a-z]+(?: '+natural+'){3})$')
export function preflight(source){
  demand(typeof source==='string'&&source.length>1&&source.length<=4*1024*1024,'Choose a text program up to 4 MiB.')
  const lines=source.trimEnd().split(/\r?\n/)
  demand(lines[0]===expected&&lines[1]?.startsWith('K '),status)
  demand(lines.length<150000,'Too many records for this browser. Use the CPU tool.')
  for(let i=1;i<lines.length;i++){
    const s=lines[i]
    demand(s.length<800&&rec.test(s)&&!(i>1&&s.startsWith('K ')),status)
  }
  const [p,...tail]=parseMachine(source)
  demand(p&&!tail.length&&p.programs.length<=4096&&p.waves.length<=8192,'Use one complete, ordinary block program.')
  let slots=0
  for(const path of p.programs){
    slots+=path.length
    demand(slots<=65535&&path.at(-1).op==='exit','Check the program lengths and exits.')
    for(const op of path){
      demand(['alu','load','store','shared','exit','barrier','drain'].includes(op.op),status)
      demand(op.p!==7?op.bytes===0:op.op==='shared'?op.bytes%128===0:op.bytes%32===0,status)
    }
  }
  let visits=0,issues=0
  for(const wave of p.waves)for(const {copies,ids}of wave){
    demand(ids.length/p.w<=32,'More than 32 blocks on an SM.')
    const work=ids.reduce((s,j)=>s+p.programs[j].length,0)
    visits+=work;issues+=copies*work
  }
  demand(visits<=5e8&&Number.isSafeInteger(issues),'Large program. Run this case with the CPU tool.')
  return {visits,issues,blocks:p.grid,warps:p.w*p.grid,variants:p.programs.length}
}
export async function localReplay(source,wasm,progress){
  const work=preflight(source)
  let run,engine='JavaScript'
  if(wasm){
    try{run=simulator(wasm);engine='WebAssembly'}catch{}
  }
  run??=simulator()
  const result=await run(source,progress)
  demand(result.issues===work.issues&&[result.stream,result.local,result.localTicks,result.ticks,result.bytes].every(n=>Number.isSafeInteger(n)&&n>=0),'Replay consistency failure.')
  delete result.stages
  const sha=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(source))
  const hash=[...new Uint8Array(sha)].map(n=>n.toString(16).padStart(2,'0')).join('')
  return {hash,work,result,engine}
}
if(typeof self!=='undefined'&&typeof WorkerGlobalScope!=='undefined'&&self instanceof WorkerGlobalScope){
  self.onmessage=async({data})=>{
    try{
      let wasm=null
      try{
        const r=await fetch(new URL('./pipeline.wasm',import.meta.url))
        if(r.ok)wasm=await r.arrayBuffer()
      }catch{}
      let sent=-Infinity
      const out=await localReplay(data,wasm,(n,k)=>{
        if(k>0&&performance.now()-sent>160){
          sent=performance.now()
          self.postMessage({progress:Math.min(.999,n/k)})
        }
      })
      self.postMessage(out)
    }catch(e){self.postMessage({error:String(e.message).slice(0,150)})}
  }
}
