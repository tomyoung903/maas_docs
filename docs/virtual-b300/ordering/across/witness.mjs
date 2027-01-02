// Construct a target tick from model endpoints without reading a recorded device timing.
// The fixed warp sequence is generated once. Each query starts from a cold cache.
import {makeCores,makeRun,makeOrder,record,fire,release,drain,summarize,sources}from './cross_clock.mjs'
import {ok} from './order_dictionary.mjs'
const tags=1036288
const seconds=()=>performance.now()/1000
function cachedOrder(z,cut,source,notice){
 ok(sources.includes(source)&&Number.isSafeInteger(cut)&&cut>=1&&cut<=tags)
 const cap=source[2]==='a'?tags:source[2]==='b'?cut-1:0
 const train=makeRun(z,cap,source.slice(0,2))
 const pieces=[]
 for(const wave of z.waves){
   const item=makeOrder(z,wave)
   record(z,wave,train,item)
   pieces.push(item.route)
   notice({phase:'record',done:train.issues,total:z.issues})
 }
 return {pieces,sourceTicks:summarize(z,train).ticks}
}
// Rank and readiness are separate. Recency is common to all choices of floors.
// The old fill stamp is harmless after a full wave drain.
function fabric(z,split){
 const q=new Float64Array(split?240:1)
 const charge=q.length*127
 const when=new Uint32Array(z.extent)
 const lru=new Uint32Array(z.extent/4)
 const log=new Uint32Array(z.reads+1)
 let front,size,tail,origin,hitFloor,missFloor,writes,miss,hits
 function reset(){
   when.fill(0);lru.fill(0);q.fill(0)
   front=1;tail=size=origin=writes=hits=miss=0
 }
 function arm(budget,i){
   const step=Math.max(0,budget-i*434)
   hitFloor=Math.min(294,step)
   missFloor=Math.min(434,step)
 }
 function visit(unit,op,t){
   const word=z.data[unit.ptr++]
   let ready=t
   for(let j=0;j<op.count;j++){
     const k=(j>0&&(word&0x40000000))?z.data[unit.ptr++]:(word&33554431)+j
     const read=!(word>>>31)
     if(read){
       const line=k>>>2
       if(!lru[line]){
         if(size<tags)++size
         else{
           while(lru[log[front]]!==front){ok(front<tail);++front}
           const expired=log[front++]
           lru[expired]=0
           when.fill(0,expired*4,expired*4+4)
         }
       }
       lru[line]=++tail;log[tail]=line
       if(when[k]){
         ready=Math.max(ready,t+hitFloor,when[k]-origin)
         ++hits
         continue
       }
       ++miss
     }else{
       when[k]=0
       ++writes
     }
     const lane=split?(k^(k>>>8)^(k>>>16)^(k>>>24))%240:0
     q[lane]=Math.max(q[lane],t*14985)+charge
     const u=Math.ceil(q[lane]/14985)
     const answer=read?Math.max(t+missFloor,u):u
     ready=Math.max(ready,answer)
     if(read)when[k]=origin+answer
   }
   return ready
 }
 function finish(t){
   ok(Math.max(...q)<=t*14985&&origin+t<2**32)
   origin+=t;q.fill(0)
 }
 function summary(){
   ok(hits+miss===z.reads&&writes===z.writes&&tail===z.reads)
   return {ticks:origin,miss,hits,writes}
 }
 return {reset,arm,visit,finish,summary}
}
export function create(z,cut,source,route,notice=()=>{}){
 ok(route==='C'||route==='R')
 const {pieces,sourceTicks}=cachedOrder(z,cut,source,notice)
 const mem=fabric(z,route==='R'),max=z.issues*434
 ok(Number.isSafeInteger(max))
 const results=new Map()
 function run(budget){
   ok(Number.isSafeInteger(budget)&&budget>=0&&budget<=max)
   if(results.has(budget))return results.get(budget)
   const start=seconds()
   mem.reset()
   let i=0
   for(let wi=0;wi<z.waves.length;wi++){
     const cells=makeCores(z,z.waves[wi])
     let t=0,end=0
     for(const tag of pieces[wi]){
       const c=cells[tag>>>6],u=c.units[tag&63],op=u.seq[u.pc]
       t=Math.max(t,release(c,u,op))
       if(op.count)mem.arm(budget,i)
       end=Math.max(end,fire(z,c,u,t,mem))
       ++i
     }
     drain(cells,z)
     mem.finish(end)
   }
   ok(i===z.issues)
   const r={...mem.summary(),budget,full:Math.floor(budget/434),partial:budget%434}
   for(const x of results.values()){
     ok(x.miss===r.miss,'memory decisions')
     if(budget<x.budget)ok(r.ticks<=x.ticks&&x.ticks-r.ticks<=x.budget-budget,'sensitivity')
     else ok(r.ticks>=x.ticks&&r.ticks-x.ticks<=budget-x.budget,'sensitivity')
   }
   results.set(budget,r)
   notice({phase:'replay',pass:results.size,ticks:r.ticks,ms:Math.round(1000*(seconds()-start))})
   return r
 }
 // A prefix parameter has one step per tick per grant. Integer endpoints
 // are attainable because raising that parameter by one adds at most one tick.
 function find(target){
   let left=run(0),right=run(max)
   ok(Number.isSafeInteger(target)&&target>=left.ticks&&target<=right.ticks,'outside interval')
   while(left.ticks<target&&right.ticks>target){
     ok(left.budget+1<right.budget,'gap in model interval')
     const p=run(Math.floor((left.budget+right.budget)/2))
     if(p.ticks<=target)left=p
     else right=p
   }
   const answer=left.ticks===target?left:right
   ok(answer.ticks===target)
   return answer
 }
 return {run,find,max,sourceTicks,get size(){return results.size}}
}
