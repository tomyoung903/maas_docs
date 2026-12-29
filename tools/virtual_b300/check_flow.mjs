import {readPrograms,schedule} from '../../docs/virtual-b300/flow.mjs'
import {readFileSync} from 'node:fs'
import {strict as assert} from 'node:assert'
const read=k=>readFileSync(new URL('../../docs/virtual-b300/flow-'+k,import.meta.url),'utf8')
const rows=JSON.parse(read('results.json')).filter(o=>o.waves>1)
const work=readPrograms(read('paths.txt'))
assert.equal(rows.length,7)
assert.equal(work.length,rows.length)
let total=0
for(let j=0;j<rows.length;j++){
 const exp=rows[j],a=schedule(work[j])
 for(const k of Object.keys(a))if(k in exp)assert.deepEqual(a[k],exp[k],k)
 assert.equal(a.timeline.length,148)
 let live=0
 for(const [i,slots] of a.timeline.entries()){
   assert.equal(slots.flat().length,a.loads[i])
   for(const s of slots){
    let prev=0
    for(const q of s){assert(q.begin===prev&&q.begin<=q.grant&&q.grant<q.end);prev=q.end;live++}
   }
 }
 assert.equal(live,a.ctas)
 total+=a.issues
 console.log(exp.observed.op,a.firstSM,a.ticks,a.serial,a.ns,a.ctas)
}
console.log('all checked',total)
