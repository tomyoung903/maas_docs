// The six registered outputs and the experiments proved in ForwardSharp.
export const laws=['D','W','DS','S','DC','DF']
export const cases={read:'f16-rsqrt-297',flip:'bf16-copysign-21590',mix:'f16-lerp_tensor-2369',
  back:'f16-gelu_tanh_backward-1',add:'f16-addcmul-150',clip:'f16-clamp_tensor-1185',
  maxima:'f16-fmax-1775',tiny:'f16-abs-1',strong:'bf16-clamp_tensor-1185'}
export function requireValid(v,msg){
  if(!v)throw new Error(msg)
}
export function index(rows){
  const book=new Map()
  for(const x of rows){
    requireValid(x.key===x.op+'-'+x.tiles&&!book.has(x.key),'Bad case identifier')
    for(const k of laws)requireValid(Number.isSafeInteger(x.ns[k])&&x.ns[k]>0&&x.ns[k]<=100000,'Time out of bounds')
    requireValid(x.ns.D===x.ns[x.bytes<=132644864?'DF':'DC'],'Cache rule mismatch')
    book.set(x.key,x)
  }
  requireValid(rows.length===1134&&Object.values(cases).every(k=>book.has(k)),'Unexpected table size')
  return book
}
export function interval(v,e){
  requireValid(Number.isSafeInteger(v)&&v>0&&v<=100000,'Invalid prediction')
  requireValid(Number.isSafeInteger(e)&&e>=0&&e<=1000000,'Invalid allowance')
  return [Math.max(1,Math.ceil(100*(v-e)/103)),Math.floor(100*(v+e)/97)]
}
export function fits(v,e,t){
  requireValid(Number.isSafeInteger(t)&&t>=1&&t<=1e9,'Enter a positive integer number of nanoseconds up to 1 billion.')
  return 100*Math.abs(v-t)<=3*t+100*e
}
export function size(mode,e){
  requireValid(mode==='fixed'||mode==='adaptive','Unknown design')
  interval(1,e)
  if(e>66)return Infinity
  if(mode==='fixed')return e===0?2:e<=54?3:4
  return e<=46?2:3
}
export function sequences(mode,e){
  const n=size(mode,e)
  if(n===Infinity)return null
  if(mode==='fixed')return {fixed:n===2?['read','flip']:n===3?['add','clip','flip']:['maxima','tiny','strong','flip']}
  if(n===2)return {first:'mix',threshold:2000,low:['flip'],high:['back']}
  return {first:'maxima',threshold:1000,low:['flip','tiny'],high:['strong','tiny']}
}
export function run(book,mode,e,times=[]){
  const seq=sequences(mode,e)
  requireValid(seq,'No guaranteed strategy')
  const future=seq.fixed||[seq.first,...(!times.length?[]:times[0]<=seq.threshold?seq.low:seq.high)]
  requireValid(Array.isArray(times)&&times.length<=future.length,'Too many readings')
  let left=laws.slice()
  const log=[]
  for(const [j,t]of times.entries()){
    requireValid(left.length>1,'The test is already decided')
    const key=future[j],x=book.get(cases[key])
    left=left.filter(k=>fits(x.ns[k],e,t))
    log.push({key,caseId:x.key,t,left})
  }
  const next=left.length>1?future[times.length]:null
  requireValid(left.length<2||next,'Plan exhausted without separation')
  return {left,next,log,future}
}
export function oracle(x,e=67){
  requireValid(e>=67,'An allowance of at least 67 ns is needed')
  const t=Math.max(interval(x.ns.DS,67)[0],interval(x.ns.S,67)[0])
  requireValid(fits(x.ns.DS,e,t)&&fits(x.ns.S,e,t),'No common reading')
  return t
}
