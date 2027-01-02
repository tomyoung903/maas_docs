// An untimed normalized program and the shared machine policy are the
// only inputs. All times are integer virtual core ticks or nanoseconds.
export const modes=['R1A','R1D','R1N','R1M','R0A','C1A','C1D','C0A','L','W','P','S']
const need=(ok,m='tensor invariant')=>{if(!ok)throw Error(m)}
const head='workers ticks ns issues bytes serviceBytes reserved0 reserved1 lo hi atoms tiles'.split(' ')
const tail='start end calls filled finishing ready written evicts invalidated service peak used hitfloor missfloor finish'.split(' ')
const by='seen visits writes pending misses hits'.split(' ')
const form=(keys,a)=>Object.fromEntries(keys.map((k,i)=>[k,a[i]]))
export async function tensor(binary){
  const mod=await WebAssembly.compile(binary)
  need(!WebAssembly.Module.imports(mod).length,'Unexpected WebAssembly import')
  const {exports:c}=await WebAssembly.instantiate(mod)
  const view=(p,n)=>new Uint32Array(c.memory.buffer,p,n)
  const call=(f,...args)=>{
    try{return f(...args)}catch(e){throw Error(e.message+' · worker, warp, PC, tick, grant, check '+[...view(c.context(),6)])}
  }
  let cap,phase,words,tag
  function configure(values,slots,fixed,mode){
    need(values instanceof Uint32Array&&values.length<=131072&&values.length>20)
    need(modes.includes(mode)&&Number.isInteger(slots)&&slots>=0&&slots<=74)
    const rule=mode.length===1?'RWLPS'.indexOf(mode):0
    if(rule)mode='R1A'
    const wide=+(mode[0]==='R'),lag=+mode[1],stores=+('AD'.includes(mode[2])),small=+('DM'.includes(mode[2]))
    cap=small?690858:1036288
    view(c.input(),values.length).set(values)
    call(c.setupTensor,values.length,slots,+!!fixed,wide,lag,stores,small,rule)
    words=values.length;phase=0;tag=c.arenaTensor()
    return {cap,tag,words,stores}
  }
  function launch(scratch=0,progress=null){
    need(words&&Number.isInteger(scratch)&&scratch>=0&&scratch<=cap&&(phase>=2||!scratch),'Invalid scratch or missing prime')
    call(c.startTensor,scratch)
    while(call(c.advanceTensor,131072))if(progress)progress(phase,c.usedTensor())
    const n=view(c.output(),1)[0]
    need(n>0&&n<=148)
    const core=[...view(c.output(),12+13*n)],counts=[...view(c.counterTensor(),58)]
    const z={...form(head,core),...form(tail,counts),span:counts[57],raw:[...core,...counts]}
    z.spill=[...view(c.counterSpill(),12)]
    for(const [i,k]of by.entries())z[k]=counts.slice(15+7*i,22+7*i)
    z.details=Array.from({length:n},(_,i)=>core.slice(12+13*i,25+13*i))
    need(z.issues===c.usedTensor()&&z.ns===Math.ceil(z.ticks*125/254))
    need(z.bytes===z.spill[10]+32*(z.filled+z.ready+z.finishing+z.written)&&z.serviceBytes===32*(z.filled+z.written))
    need(z.service<=z.finish&&z.finish<=z.ticks&&z.span<=tag)
    if(progress)progress(phase,z.issues)
    phase=Math.min(phase+1,2)
    return z
  }
  return {configure,launch,ram:c.memory.buffer.byteLength}
}
