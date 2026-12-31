// The same anonymous instruction streams also run through compressed.mjs.
// Here unshared steps may run ahead until the next global transfer.
import {decodeCompressed} from './compressed.mjs'
const demand=b=>{if(!b)throw Error('Warp replay consistency check failed')}
const status=n=>{if(n<0)throw Error('Execution stopped at pipeline.c line '+(-n));return n}
const sum=(a,f)=>a.reduce((s,x)=>s+f(x),0)
export function createPipeline(binary){
  const module=new WebAssembly.Module(binary)
  demand(WebAssembly.Module.imports(module).length===0)
  const m=new WebAssembly.Instance(module).exports
  const buf=m.memory.buffer
  const tokens=new Uint16Array(buf,m.path(),33554432)
  const fields=new Uint32Array(buf,m.specs(),5*65535)
  const offsets=new Uint32Array(buf,m.offsets(),4097)
  const groups=new Uint32Array(buf,m.layout(),148*66)
  const out=new BigUint64Array(buf,m.output(),6)
  return function solve(job){
    const {code,w,unit,kind,work,volume,ctrl}=job
    demand(code.length<=4096&&unit.length<=65535)
    let pos=0
    for(let i=0;i<unit.length;i++){
      fields[pos++]=unit[i];fields[pos++]=kind[i];fields[pos++]=work[i]
      fields[pos++]=kind[i]===4?work[i]*128:volume[i];fields[pos++]=ctrl[i]
    }
    pos=0
    for(let i=0;i<code.length;i++){offsets[i]=pos;tokens.set(code[i],pos);pos+=code[i].length}
    offsets[code.length]=pos
    status(m.program(unit.length,code.length,w))
    return function replay(wave,stream,progress){
      let at=0
      for(const [copies,ids]of wave){
        groups[at++]=copies;groups[at++]=ids.length
        groups.set(ids,at);at+=ids.length
      }
      status(m.begin(wave.length,code.length,stream?1:0))
      while(status(m.advance(4194304))){
        if(progress)progress(Number(out[3]))
      }
      const [ticks,issues,bytes,events,barriers,tail]=Array.from(out,Number)
      return {ticks,issues,bytes,events,barriers,tail}
    }
  }
}
// Local service removes the only inter-SM dependence. Each group retains
// its own clock, issue ports and warps. Count copies only for work. The
// last issue and last completion are maxima over groups independently.
function privateWave(run,wave,seen){
  let ticks=0,last=0,issues=0,events=0,bytes=0,barriers=0
  for(const [n,ids] of wave){
    const key=ids.join(',')
    let t=seen.get(key)
    if(!t){t=run([[1,ids]],false,null);seen.set(key,t)}
    ticks=Math.max(ticks,t.ticks);last=Math.max(last,t.ticks-t.tail)
    issues+=n*t.issues;events+=t.events;bytes+=n*t.bytes;barriers+=n*t.barriers
  }
  return {ticks,issues,bytes,events,barriers,tail:ticks-last}
}
const kindNames=['alu','load','store','copy','shared','barrier','drain','exit']
export function fromParsed(x){
  demand(x.sms===148&&x.w>0&&x.w<=32&&!x.cluster&&x.clock===2032000&&x.bus===7680&&x.mem===3996000)
  const unit=[],kind=[],work=[],volume=[],ctrl=[]
  const code=x.programs.map(path=>{
    const ids=path.map(p=>{
      const k=kindNames.indexOf(p.op)
      demand(k>=0&&p.send===-1&&p.wait===-1&&p.bytes<=4096)
      unit.push(p.p);kind.push(k);work.push(p.work);volume.push(p.external?p.bytes:0)
      ctrl.push(p.gap|(p.write<<5)|(p.read<<8)|(p.mask<<11))
      return unit.length-1
    })
    demand(kind[ids.at(-1)]===7&&unit.length<=65535)
    return Uint16Array.from(ids)
  })
  let issues=0,events=0
  const waves=x.waves.map(wave=>wave.map(({copies,ids})=>{
    const a=sum(ids,k=>code[k].length)
    issues+=copies*a;events+=a
    return [copies,ids]
  }))
  return {grid:x.grid,code,unit,kind,volume,work,ctrl,waves,issues,events,w:x.w}
}
export function machine(binary){
  const start=typeof binary==='function'?binary:createPipeline(binary)
  return function predict(source,progress){
    const jobs=typeof source==='string'?decodeCompressed(source):[fromParsed(source)]
    const stages=[],total=2*sum(jobs,a=>a.events)
    let checked=0,previous=0
    function signal(cur){if(progress&&cur>previous){progress(cur,total);previous=cur}}
    for(const job of jobs){
      const run=start(job),f={}
      const groups=new Map(),streamed=new Map()
      for(const mode of ['stream','local']){
        const r=f[mode]={ticks:0,issues:0,bytes:0,events:0,barriers:0,tail:0,waves:job.waves.length}
        for(const wave of job.waves){
          let v
          if(mode==='local')v=privateWave(run,wave,groups)
          else {
            const key=JSON.stringify(wave)
            v=streamed.get(key)
            if(!v){v=run(wave,true,e=>signal(checked+e));streamed.set(key,v)}
          }
          for(const k in v)r[k]+=v[k]
          checked+=v.events;signal(checked)
        }
        demand(r.issues===job.issues&&r.events===job.events)
      }
      demand(f.stream.bytes===f.local.bytes&&f.stream.barriers===f.local.barriers)
      stages.push(f)
    }
    demand(checked===total)
    const ns=t=>Math.ceil(t*1000/2032)
    const ticks=sum(stages,z=>z.stream.ticks),localTicks=sum(stages,z=>z.local.ticks)
    const add=k=>sum(stages,z=>z.stream[k])
    return {stream:ns(ticks),local:ns(localTicks),ticks,localTicks,steps:add('events'),issues:add('issues'),bytes:add('bytes'),waves:add('waves'),barriers:add('barriers'),blocks:sum(jobs,z=>z.grid),stages}
  }
}
