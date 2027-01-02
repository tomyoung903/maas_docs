import {strict as check} from 'node:assert'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {labels,bound,gap,threshold,required,us,inspect,findEnd,bins,ticksFor} from './schedule.mjs'
const get=n=>readFileSync(new URL(n,import.meta.url))
const read=n=>JSON.parse(get(n+'.json'))
const sha=b=>createHash('sha256').update(b).digest('hex')
const tail=read('tails')
const trials=read('hardware').trials.map(q=>q[1]).sort((a,b)=>a-b)
check.deepEqual([trials.length,trials[0],trials[6],trials[12]],[13,29504,29600,29920])
check.equal(tail.names.length,233)
check.equal(tail.names[231],'STG')
for(const [i,k]of [51998,51742,51709].entries()){
 const v=read('audit'+i),s=tail.schedules[i],q=findEnd(v)
 check.equal(k,v.ticks);check.equal(k,q.end);check.equal(k,s.end)
 check.equal(s.critical,q.sm)
 check.equal(v.cores.length,148)
 check.equal(v.cores.reduce((a,c)=>a+c.blocks,0),24576)
 check.deepEqual(bins(v),[[38,65,44,1],[38,64,46,0],[0,140,8,0]][i])
 for(const [j,c]of v.cores.entries()){
  check.equal(c.sm,j)
  check.ok(c.reads<=50&&c.queue.every(m=>m<=16))
  check.ok(c.pending.reduce((a,b)=>a+b)<=50)
  check.ok(c.end>=51100&&c.end<=52000)
  if(c.blocks>=167)check.ok(304*c.blocks+994+61<=c.end+296)
  if(c.blocks===168)check.ok(c.end>=51831)
 }
 for(const [p,row]of s.lanes.entries()){
  check.equal(Math.max(...row.filter(x=>x[3]===231).map(x=>x[0])),q.stores[p])
  const x=ticksFor(row,0,k)
  for(let j=0;j<640;j++){
    const z=inspect(s,k-640+j)[p].holds.filter(h=>h[2]===0)
    check.equal(x[j],z.length)
  }
 }
 const y=ticksFor(s.lanes.flat(),5,k)
 check.deepEqual(Array.from(y.slice(-4)),[1,1,1,1])
 for(const flag of [false,true])for(let d=0;d<=994;d++){
   const n=bound(d,flag)
   check.equal(100*k<101*n,d>=threshold(k,flag))
   check.ok(n<=k)
 }
 for(let f=1800;f<=2400;f++){
  const t=required(f)
  check.ok((t-1)*1000<29472*f&&t*1000>=29472*f&&t>k)
  check.ok(us(k,f)<29.472)
 }
 console.log(labels[i],q.sm,k,gap(k,51527),threshold(k,true),threshold(k,false))
}
check.equal(required(1800)-51709,1341)
check.equal(required(2032)-51709,8179)
check.equal(sha(get('schedule.zip')),'7b5619d6b613cca61b60cf6f86bd346500a4f41c9d3f7b123cb5626b45f419b6')
console.log('All SMs, 7680 inspected partition ticks, credit switches, latency and clock controls verified')
