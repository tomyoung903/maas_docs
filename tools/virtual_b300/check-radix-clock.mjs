import fs from 'node:fs'
import assert from 'node:assert/strict'
import {normal,trial} from '../../docs/virtual-b300/radix.mjs'
import {simulate} from '../../docs/virtual-b300/chip.mjs?v=57'
const root=process.argv[2]
const read=k=>JSON.parse(fs.readFileSync(root+'/'+k))
function csv(k){
 const [header,...xs]=fs.readFileSync(root+'/'+k,'utf8').trim().split(/\r?\n/)
 const cols=header.split(',')
 return xs.map(x=>Object.fromEntries(x.split(',').map((v,i)=>[cols[i],v])))
}
const isa=read('radix-isa.json'),data=read('radix-words.json')
function check(x,y){
 for(const [k,v] of Object.entries(y))if(k!=='index')assert.equal(String(x[k]),v,k)
}
for(let rev=0;rev<2;rev++){
 const a=normal(isa,data,rev,!!rev)
 const table=csv(rev?'reverse.csv':'primary.csv')
 const tail=Array.from({length:32},()=>({issues:0,barriers:0,last_wait:0,release:0}))
 const watch=(index,w,t,end,j,b)=>{
   const z=tail[index]
   z.issues++;z.release=Math.max(z.release,end);z.last_issue=t
   if(j==='phase')z.last_wait=t
   if(j==='publish')z.post=t
   if(j==='copy'){z.copy=t;z.arrive=end}
   if(j==='barrier')z.barriers++
 }
 check(simulate(a.machine,'local'),table[0])
 check(simulate(a.machine,'stream',watch),table[1])
 if(!rev)assert.deepEqual(tail,read('radix-tail.json'))
 console.log('Normal validated',rev?'reverse':'forward')
}
const forecasts=read('radix-model.json')
let count=0,events=0,issues=0
for(const w of [2048,3072,4096,5120,7168,8192]){
 const table=csv('tests/'+w+'.csv'),index=read('tests/'+w+'.json')
 for(const r of index){
  const key=forecasts[count/2]
  const result=trial(isa,data,r.batch,w,r.bit)
  assert.deepEqual(result.ids,r.order)
  const {stats}=result
  for(const v of ['barriers','copies','bank','atoms','stack','sectors','active'])assert.equal(stats[v],key[v],v)
  assert.equal(stats.issues,r.issues);assert.equal(stats.issues,key.perCTA)
  for(const mode of ['local','stream']){
   const x=result[mode]
   check(x,table[2*r.id+Number(mode==='stream')])
   assert.equal(x.ticks,key[mode==='local'?'ticksLocal':'ticks'])
   assert.equal(x.ns,key[mode==='local'?'nsLocal':'ns'])
   events+=x.events;issues+=x.issues;count++
  }
 }
 console.log(w,'ok')
}
console.log({count,events,issues})
