// A compact untimed representation for the FP8 instruction engine.
// Exact integers below 2^53. There is no device clock trace in this module.
import {engine} from './matrix-clock.mjs?v=fp8init'
import {ring} from './ring.mjs'
function check(ok,why){if(!ok)throw Error(why)}
export const policies=['resident','cold','stream']
export const variants=['block','axis','mx']
const groups=[
 [0,1,'FFMA FMUL'],
 [0,2,'FMUL2 HFMA2'],
 [2,4,'REDUX SHFL'],
 [3,1,'ISETP MOV SEL VIADD'],
 [3,2,'IADD3 IMAD LEA LOP3 PLOP3 PRMT SHF'],
 [3,4,'IMAD.WIDE'],
 [4,2,'F2FP F2I I2FP'],
 [5,1,'CS2R LDC LDCU P2R R2UR S2R S2UR UFLO UIADD3 UIMAD UISETP ULEA ULOP3 UMOV UPLOP3 UPRMT USEL USHF VOTEU'],
 [6,1,'ACQBULK ARRIVES BAR BPT BRA BSSY BSYNC CALL CCTL DEPBAR ELECT EXIT FENCE MEMBAR NANOSLEEP NOP PREEXIT R2P RET SYNCS UCGABAR_ARV UCGABAR_WAIT UGETNEXTWORKID USETMAXREG UTCATOMSWS UTCBAR UTCCP UTCQMMA UTMACCTL UTMACMDFLUSH UTMALDG UTMASTG UVIRTCOUNT WARPSYNC'],
 [7,1,'ATOMS LDG LDGSTS LDL LDS LDTM STAS STL STS STSM']
]
const price=new Map(groups.flatMap(([pipe,duration,ops])=>ops.split(' ').map(name=>[name,[pipe,duration]])))
check(price.size===84,'Demand table')
const geometry=[148,2032000,7680,3996000]
const dense=4500000000000000
export function tags(m){
  check(Number.isInteger(m)&&m>=80&&m<=8192&&m%16===0,'Use a multiple of 16 from 80 through 8,192')
  return [Math.ceil(m/64)*16<=geometry[0]?39:Math.ceil(m/128)*16<=geometry[0]?54:55,m<=256?37:52,24]
}
function divider(n){
  const b=Math.ceil(Math.log2(n))
  return 2**b===n?[1,0,b]:[Math.ceil(2**(32+b)/n)-2**32,1,b-1]
}
const literal=x=>4*x+2048
export function render(model,m,tag){
  check(tags(m).includes(tag),'Not the dispatched specialization')
  const single=tag===39||tag===54
  const height=tag===39?64:(tag===37||tag===54)?128:256
  const cy=tag===52?2:1,nr=Math.ceil(m/height),nc=16/cy
  const den=Math.ceil(m/256),[mult,u,v]=divider(den)
  const workers=Math.min(geometry[0]/2,8*den)
  const fixed=tag===24
  const x=single?nr:fixed?2:2*Math.min(nr,nc)
  const y=single?16:fixed?1:cy*Math.max(nr,nc)
  const z=fixed?workers:1
  const fields={x,y,z,gx:literal(x),gy:literal(y),turn:literal(+(nr>nc)),
    rows:literal(m),words:literal(m*32),workers:literal(z),v:literal(v),u:literal(u),
    scales:literal(Math.ceil(m/128)),den:literal(den),mult:literal(mult)}
  const src=model[tag][0].replace(/@([a-z]+)@/g,(_,key)=>{
    check(Object.hasOwn(fields,key),'Unknown shape operand')
    return String(fields[key])
  })
  check(!src.includes('@'),'Unresolved operand')
  return {src,x,y,z,fixed,single,cy,height,den}
}
export function demands(model,tag,legacy=false){
  return model[tag][1].trim().split('\n').map(line=>{
    const [op,size,ctrl]=line.split(' '),pair=price.get(op)
    check(pair&&Number.isInteger(+size)&&Number.isInteger(+ctrl),'Missing demand')
    return [pair[0],legacy&&op==='FMUL2'?1:pair[1],+size,+ctrl]
  })
}
export function prepare(model,m,tag,slots=33,legacy=false){
  check([33,37].includes(slots),'Invalid cluster budget')
  const {src,x,y,z,fixed,single,cy,height,den}=render(model,m,tag)
  const lines=src.trim().split('\n'),head=lines.shift().split(' ')
  const fields=demands(model,tag,legacy)
  check(lines.length===fields.length&&+head[9]===lines.length&&+head[1]===tag,'Bad program size')
  const program=lines.map((s,pc)=>{
    const [index,op,...args]=s.split(' '),a=args.map(Number)
    check(+index===pc&&a.every(Number.isSafeInteger),'Operand range')
    return [op,...fields[pc],...a]
  })
  const p={geometry,program,dense,rows:m,cols:2048,terms:4096,block:[+head[6],1,1],height,
    grid:[x,y,z],salt:0,fixed,tag,width:fixed?256:128,cluster:[single?1:2,cy,1]}
  if(single){
    p.params=[x*y,height*128,16384,8192,height*128*64,dense,m]
    p.edge=[m,height]
  }else if(fixed){
    // Eight tasks per 256-row strip. The program reads the worker index
    // from blockIdx.z. The engine derives that coordinate at dispatch.
    p.grid=[2*den,8,1]
    p.slotCap=z
  }else if(cy===2)p.slotCap=slots
  return p
}
export async function machine(model,binary){
  const runtime=await engine(binary)
  function launch(m,unit,mode,slots=33,legacy=false,progress=null,record=null){
    check(policies.includes(mode)&&variants.includes(unit),'Unknown comparison')
    const tag=tags(m)[variants.indexOf(unit)]
    const p=prepare(model,m,tag,slots,legacy)
    if(p.cluster[0]===1){
      let buf=new Uint32Array(12*8192),idx=0
      const step=record?row=>{
        buf[idx++]=0
        for(let j=0;j<11;j++)buf[idx++]=row[j]
        if(idx===buf.length){record(buf);idx=0}
      }:null
      const r=ring(p,mode!=='resident',true,step,[0,0,0],mode==='cold')
      if(idx)record(buf.subarray(0,idx))
      return {tag,ticks:r.ticks,ns:r.ns,grants:r.summary[2],summary:r.summary,grid:r.grid,tiles:r.grid,workers:[],claims:[]}
    }
    const claims=[]
    let count=0
    try{
      runtime.start(p,mode==='resident'?'local':mode,true)
      const ticket=p.program.map(x=>x[0]==='Cnext')
      for(;;){
        const chunk=runtime.take(8192)
        if(record&&chunk.length)record(chunk)
        for(let i=0;i<chunk.length;i+=12)if(chunk[i+4]&&ticket[chunk[i+2]])claims.push([chunk[i],chunk[i+7]])
        count+=chunk.length/12
        if(progress&&count%131072===0)progress(count)
        if(chunk.length<8192*12)break
      }
      const r=runtime.result(p)
      check(r.issues===count&&claims.length===(p.fixed?0:r.tiles),'Accounting mismatch')
      return {tag,ns:r.ns,ticks:r.ticks,grants:r.issues,summary:r.summary,workers:r.workers,
        grid:r.grid,tiles:r.tiles,claims:p.fixed?[]:claims.slice(0,r.tiles-r.grid)}
    }catch(e){throw Error(e.message+' · worker, warp, PC, tick, grant, source line '+runtime.context())}
  }
  return {launch}
}
