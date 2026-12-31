// Collect timing evidence while executing the program. There are no saved
// predictions or GPU durations in this module or in its dependencies.
import {run,makePath,primary,shape} from './routed.mjs'
export const maps=Object.freeze({
  '240-2-0':'240 queues · folded sector',
  '240-2-1':'240 queues · folded, moved buffers',
  '240-0-0':'240 queues · linear sector',
  '240-1-0':'240 queues · linear line',
  '256-0-0':'256 queues · linear sector',
  '256-2-0':'256 queues · folded sector',
  '1-0-0':'One shared queue'
})
export const discounts=Object.freeze({
  inputs:[115,'All five inputs'],
  output:[2048,'Output stores'],
  frame:[128,'Local frame reads'],
  kv:[1,'KV reads'],
  lse:[1024,'Log-sum-exp stores']
})
export const bands=['Warp issue','Tensor Core work','Input reads','Local frame','Output stores','Log-sum-exp stores']
export const good=(ok,msg)=>{if(!ok)throw Error(msg)}
export function settings(b,t,layout='240-2-0',discount='inputs'){
  const q=shape(b,t)
  good(Object.hasOwn(maps,layout)&&Object.hasOwn(discounts,discount),'Unknown model options')
  const [ways,pattern,salt]=layout.split('-').map(Number)
  return {b,t,q,layout,discount,options:{...primary,ways,pattern,salt}}
}
function one(input,net,base,save){
  // Compare all decisions without a hash. A time comparison at the same
  // issue position is only interpreted when the entire path agrees.
  let differing=0,first=null,readyChanges=0,earlier=0,later=0,advance=0,postpone=0
  let firstEarlier=null,largest=null,lockCount=0,finishesAt=-1,ends=[]
  const col=bands.map(()=>({count:0,first:Infinity,issued:-1,through:-1,witness:null}))
  const slots=new Uint32Array(16),used=new Uint32Array(16)
  const {paths,items}=input.program
  const observe=(index,time,through,w,pc,done,ready)=>{
    const a=col[index]
    a.count++
    a.first=Math.min(time,a.first)
    a.issued=Math.max(time,a.issued)
    if(through>a.through){
      a.through=through
      a.witness={w,pc,time,done,ready}
    }
  }
  function tick(i,w,pc,t,done,ready,bytes,local,probe,next){
    const at=i*7
    if(save){
      base[at]=w;base[at+1]=pc;base[at+2]=t;base[at+3]=probe
      base[at+4]=next;base[at+5]=done;base[at+6]=ready
    }else if(i<base.length/7){
      const changed=base[at]!==w||base[at+1]!==pc||base[at+2]!==t||base[at+3]!==probe||base[at+4]!==next
      if(changed){
        differing++
        if(!first)first={i,cold:Array.from(base.subarray(at,at+5)),other:[w,pc,t,probe,next]}
      }
      if(ready!==base[at+6])readyChanges++
      const lead=base[at+5]-done
      if(lead>0){
        earlier++
        if(lead>advance){
          advance=lead
          largest={i,w,pc,t,done,cold:base[at+5],ready,coldReady:base[at+6]}
          if(!firstEarlier)firstEarlier=largest
        }
      }else if(lead<0){later++;postpone=Math.max(postpone,-lead)}
    }
    const k=items[paths[w][slots[w]]]
    good(k.pc===pc,'Instruction position')
    slots[w]=next
    observe(0,t,t+1,w,pc,done,ready)
    let idx=-1
    if(k.k===10)idx=1
    if(bytes){
      const u=input.wire[w][used[w]++]
      idx=u.obj===2?5:u.obj===3?4:u.obj===7?3:2
    }
    if(idx!==-1)observe(idx,t,done,w,pc,done,ready)
    const end=Math.max(t+1,done)
    if(end>finishesAt){finishesAt=end;ends=[]}
    if(end===finishesAt)ends.push({w,pc,time:t,done,ready,group:idx===-1?'Instruction':bands[idx]})
  }
  const record=run(input,net,tick,()=>{lockCount++})
  good(record.ticks===finishesAt&&record.issues===col[0].count,'Last tick')
  good(used.every((n,j)=>n===input.wire[j].length)&&slots.every((n,j)=>n===paths[j].length),'Final positions')
  const sameOrder=save||(!differing&&base.length===record.issues*7)
  const compare=save?null:{sameOrder,differing,first,
    extra:record.issues-base.length/7,...(sameOrder?{readyChanges,earlier,later,advance,postpone,largest,firstEarlier}:{})}
  return {...record,locks:lockCount,compare,ends,bands:col}
}
export function study(input,layout='240-2-0',discount='inputs',notify=()=>{}){
  const cfg=settings(input.b,input.t,layout,discount)
  const {options}=cfg
  let net=makePath(input,options)
  notify('cold')
  const baseline=new Uint32Array(input.program.count*7)
  const cold=one(input,net,baseline,true)
  const history=baseline.subarray(0,cold.issues*7)
  notify('repeat')
  const repeat=one(input,net,history,false)
  notify('control')
  net=makePath(input,{...options,omit:discounts[discount][0]})
  const control=one(input,net,history,false)
  return {cfg,cold,repeat,control}
}
