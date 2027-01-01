// A physical leaf and 15 direction bits per set. Rank is the eviction order.
import {range,word,run} from './bank.mjs'
export const hold=[12,1,10,4,3,14,7,5,6,16,15,2,0,13,9,11]
export const pair=x=>[x,17,18,6,20,7,8,1,24,10,11,2,13,3,4,0]
export function leaf(bits,rank){
  let node=1
  for(let i=0;i<4;i++)node=node*2+((bits>>node&1)^(rank>>i&1))
  return node-16
}
export function tree(order,requests,initialBits=0){
  let bits=initialBits
  if(order.length!==16||new Set(order).size!==16)throw Error('Invalid initial set')
  let tags=Array(16),mask=0
  const frames=[],results=[]
  order.forEach((x,i)=>tags[leaf(bits,i)]=x)
  function frame(tag,slot,old,hit){
    frames.push({tag,slot,old,hit,mask,tags:[...tags],bits,order:range(16).map(i=>tags[leaf(bits,i)])})
  }
  frame(null,null,null,null)
  for(const x of requests){
    let slot=tags.indexOf(x)
    const hit=slot>=0
    if(!hit)slot=leaf(bits,0)
    const old=tags[slot]
    results.push(Number(hit))
    tags[slot]=x
    mask|=1<<slot
    let cur=16+slot
    for(let depth=0;depth<4;depth++){
      const way=cur&1
      cur=cur>>1
      bits=(bits&~(1<<cur))|((1-way)<<cur)
    }
    frame(x,slot,old,hit)
  }
  return {frames,results,order:frames.at(-1).order}
}
export const reset=k=>word(77).concat(range(k,16))
export function testTrace(type){
  if(type==='hold')return [hold,hold.map(x=>x===16?17:x),word(90)]
  return [pair(100),pair(31),range(47)]
}
export function lru(s,requests){
  let a=[...s]
  for(const x of requests)a=[x,...a.filter(k=>k!==x)].slice(0,16)
  return a
}
export function evaluate(s,ages,k){
  const trace=reset(k),age=run(ages,trace,s)
  return {
    tree:tree(s,trace).order,
    age:age.ages,
    tags:age.tags,
    lru:lru(s,trace)
  }
}
