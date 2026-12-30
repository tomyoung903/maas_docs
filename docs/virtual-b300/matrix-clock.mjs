// Validation data are deliberately unavailable to this worker-side module.
const names='move sel oneIndex countbits trunc msb mad wide hi add lea shf prmt cmp lut plut skip kill sync jump jumpAny exit stop gather join elect ballot broadcast idx any Ccommit Cdivide Ckeep Cload Cnext Cpiece Cpost Csend Cwait Cxor Tall Talloc Tand Tarrive Tasync TasyncBar Tbar Tdep Tdrop Tflush Tfree Tget Tglobal Tinit Tlds Tmatrix Tmma Tor Tprefetch Tput Tread Treduction TregGet TregGive Tsignal Tstore Tsts Ttry Tunequal Twait Cscale Cwrite'.split(' ')
const need=(ok,why)=>{if(!ok)throw Error(why)}
const wide=(a,n)=>{
  need(Number.isSafeInteger(n)&&n>=0,'Operand precision')
  a.push(n>>>0,Math.floor(n/4294967296))
}
function serialize(p,mode,poll){
  const m=['local','stream','cold'].indexOf(mode)
  need(m>=0&&p.grid[2]===1&&p.cluster[2]===1&&p.block[1]===1&&p.block[2]===1,'Invalid grid')
  const words=[...p.geometry,...p.grid.slice(0,2),...p.cluster.slice(0,2),p.block[0]/32,p.rows,p.cols,p.terms,p.height,p.width]
  wide(words,p.dense)
  words.push(p.salt,m,+poll,p.program.length)
  for(const [name,pipe,work,width,ctrl,g,n,...v]of p.program){
    const op=names.indexOf(name)
    need(op>=0&&n>=0&&n<=v.length,'Invalid opcode or arity')
    words.push(op,pipe,work,width,ctrl)
    wide(words,g)
    words.push(n,v.length-n,...v.slice(0,n))
    for(let i=n;i<v.length;i++)wide(words,v[i])
  }
  need(words.length<=131072&&words.every(v=>Number.isInteger(v)&&v>=0&&v<4294967296),'Invalid program words')
  return words
}
export async function engine(binary){
  const mod=await WebAssembly.compile(binary)
  need(!WebAssembly.Module.imports(mod).length,'Unexpected WASM import')
  const {exports:c}=await WebAssembly.instantiate(mod)
  const view=(a,n)=>new Uint32Array(c.memory.buffer,a,n)
  const context=()=>[...view(c.context(),6)]
  function start(p,mode='stream',poll=true){
    const words=serialize(p,mode,poll)
    view(c.input(),words.length).set(words)
    if(p.slotCap||p.fixed){
      need(c.startCapped,'The WebAssembly engine is out of date')
      c.startCapped(words.length,p.slotCap||0,+!!p.fixed)
    }else c.start(words.length)
  }
  function take(n=8192){
    need(n>=1&&n<=8192,'Trace chunk size')
    return view(c.trace(),c.run(n,1)*12)
  }
  function result(p){
    const a=view(c.output(),12),n=a[0]
    const summary=[...a.slice(0,8),a[8]+4294967296*a[9],a[10],a[11]]
    const workers=Array.from({length:n},(_,j)=>[...view(c.output()+48+52*j,13)])
    const [,ticks,ns,issues,request_bytes,,,,,,tiles]=summary
    const w=p.cluster[0]*p.cluster[1]*p.block[0]/32
    return {summary,workers,ticks,ns,grid:n,w,issues,request_bytes,tiles,conditions:['cooperative']}
  }
  function simulate(p,mode='stream',poll=true,progress){
    try{
      start(p,mode,poll)
      let count=0
      const claims=[]
      const op=p.program.map(i=>i[0]==='Cnext')
      for(;;){
        const rows=take()
        for(let j=0;j<rows.length;j+=12)if(rows[j+4]&&op[rows[j+2]])claims.push([rows[j],rows[j+7]])
        count+=rows.length/12
        if(progress&&(count%131072===0||!rows.length))progress(count)
        if(rows.length<12*8192)break
      }
      const r=result(p)
      need(r.issues===count,'Missing grants')
      need(claims.length===(p.fixed?0:r.tiles),'Work ticket count')
      return {...r,claims}
    }catch(e){throw Error(e.message+' · worker, warp, pc, tick, grant, source line '+context())}
  }
  return {start,take,result,simulate,context}
}
