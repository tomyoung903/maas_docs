// Integer-only tests, except for formatting and the displayed percentage.
import {sources,codes} from './cross_clock.mjs'
export {sources,codes}
export const ops={at_argmax:'ATen argmax',at_embedding:'ATen embedding',at_layernorm:'ATen LayerNorm',
 fi_merge:'FlashInfer merge states',fi_rms:'FlashInfer RMSNorm',v_cache:'vLLM KV cache',
 v_dynamic8:'vLLM dynamic FP8',v_dynamic_int8:'vLLM dynamic INT8',v_fp8:'vLLM static FP8',
 v_rms:'vLLM RMSNorm',v_rmsdyn8:'vLLM RMSNorm + dynamic FP8',v_rope:'vLLM RoPE'}
const need=(x,m)=>{if(!x)throw Error(m)}
export function entry(r,c){
 const [[id,lo,y,hi,n],flags]=c
 need(id===r.id && 32<lo && lo<=y && y<=hi && ops[r.op] && r.trials.length===12,'Sample '+id)
 const d=r.trials,native=r.native
 const lower=[0,2].map(j=>Math.min(...[0,3,6,9].map(i=>d[i][j])))
 const orders=d.map((v,i)=>{
    need(v.length===4 && v[0]<=v[1] && v[2]<=v[3] && v.every(Number.isSafeInteger),'Clocks '+id)
    if(i%3===0)need(v[i/3]===native[i/3],'Native '+id)
    const fixed=v.map((x,k)=>native[k]-x)
    const same=Math.min(lower[0]-v[1],lower[1]-v[3])
    const either=Math.min(...lower)-Math.max(v[1],v[3])
    const worst=Math.min(...fixed),best=Math.max(...fixed)
    need(either<=same && same<=worst,'Nesting '+id)
    return {i,label:sources[i],v,fixed,worst,best,same,either}
 })
 const top=field=>orders.reduce((a,b)=>b[field]>a[field]?b:a)
 const win=top('worst'),match=top('same'),switching=top('either')
 const strict=win.worst>0,shared=match.same>0,both=switching.either>0
 const safe=orders.some(q=>q.worst>=0),weak=orders.some(q=>q.worst>=0&&q.best>0)
 const own=orders.some(q=>q.fixed[Math.floor(q.i/3)]>0)
 const any=orders.some(q=>q.best>0)
 const original=orders.slice(1,3).some(q=>q.worst>0)
 const pick=both?switching:shared?match:win
 const gap=v=>v.map((tick,i)=>Math.abs(tick*125-y*254)-Math.abs(native[i]*125-y*254))
 const errors=gap(win.v)
 const closer=strict&&Math.max(...errors)<0,farther=strict&&Math.min(...errors)>0
 const spans=orders.flatMap(q=>[0,2].map(j=>({lo:q.v[j],hi:q.v[j+1],order:q.label,i:q.i,j})))
 const segments=[]
 for(const b of spans.slice().sort((a,b)=>a.lo-b.lo)){
    const prev=segments.at(-1)
    if(!prev||prev.hi+1<b.lo)segments.push({lo:b.lo,hi:b.hi})
    else prev.hi=Math.max(prev.hi,b.hi)
 }
 const row={...r,lo,y,hi,n,flags,orders,win,match,switching,lower,pick,strict,shared,both,safe,weak,own,any,original,
       closer,farther,spans,segments,min:segments[0].lo,max:segments.at(-1).hi}
 for(let j=0;j<3;j++)need(+!windowTest(row,j,3).pass===flags[j],'Acceptance '+id)
 return row
}
export function windowTest(r,mode,pc){
 need(Number.isInteger(pc)&&pc>=0&&pc<=100,'Tolerance')
 const pad=mode===2?32:0,a=mode===0?r.y:r.lo-pad,b=mode===0?r.y:r.hi+pad
 const lo=Math.ceil(a*254*(100-pc)/12500),hi=Math.floor(b*254*(100+pc)/12500)
 const pass=r.segments.some(s=>Math.max(lo,s.lo)<=Math.min(hi,s.hi))
 const envelope=Math.max(lo,r.min)<=Math.min(hi,r.max)
 return {a,b,lo,hi,pass,envelope}
}
export function closest(r,mode,pc){
 const w=windowTest(r,mode,pc)
 const choices=r.spans.map(s=>{
    const y=Math.round(r.y*254/125)
    const target=w.a===w.b?y:Math.max(Math.ceil(w.a*254/125),Math.min(y,Math.floor(w.b*254/125)))
    const z=Math.max(s.lo,Math.min(s.hi,target))
    const ref=Math.max(254*w.a,Math.min(z*125,254*w.b))
    const error=Math.abs(125*z-ref)/ref
    return {...s,z,error,pass:Math.max(w.lo,s.lo)<=Math.min(w.hi,s.hi)}
 })
 const best=choices.reduce((a,b)=>b.error<a.error?b:a)
 need(best.pass===w.pass,'Nearest '+r.id)
 return {...w,choices,best}
}
export function totals(rows){
 const count=p=>rows.reduce((a,x)=>a+Number(p(x)),0)
 const result={n:rows.length}
 for(const name of ['strict','weak','safe','any','own','original','shared','both','closer','farther'])result[name]=count(x=>x[name])
 result.orders=sources.map((label,i)=>{
   const tally=select=>count(x=>select(x.orders[i]))
   return {label,fixed:codes.map((_,j)=>[1,0,-1].map(k=>tally(q=>Math.sign(q.fixed[j])===k))),
      strict:tally(q=>q.worst>0),same:tally(q=>q.same>0),either:tally(q=>q.either>0)}
 })
 return result
}
export function prepare(data,cover){
 need(data.models.join()===codes.join()&&data.sequences.join()===sources.join(),'Identifiers')
 const rows=data.rows.map(r=>entry(r,cover.records[r.id]))
 need(new Set(rows.map(r=>r.id)).size===1520&&rows.length===1520,'Population')
 const all=totals(rows)
 need(all.strict===83&&all.shared===4&&all.both===2&&all.weak===108&&all.closer===43&&all.farther===27,'Totals')
 return rows
}
