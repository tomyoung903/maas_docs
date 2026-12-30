import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
import {programs,intervals,predict,order} from '../../docs/virtual-b300/writes.mjs'
const root=new URL('../../docs/virtual-b300/', import.meta.url)
const read=name=>readFileSync(new URL(name,root),'utf8')
const input=programs(read('chip-joint.txt')),target=readFileSync(process.argv[2]??fileURLToPath(new URL('./flush.csv',import.meta.url)),'utf8').trim().split(/\r?\n/).slice(1)
assert.deepEqual(order.slice().sort(),[0,1,2,3,4,5,6,7])
assert.equal(target.length,256)
const unique=new Set(), result=[]
let minGap=Infinity,minPolicy=-1
for(let mask=0;mask<128;mask++){
  const policy=intervals(mask)
  const r=input.map((x,i)=>{
    const a=predict(x,mask)
    const row=[46+i,mask,a.issues,a.barriers,a.request_bytes,a.ticks,a.after_issue,a.ns].join(',')
    assert.equal(row,target[128*i+mask])
    assert.equal(a.linkEnd,a.ticks)
    if(i===1){
      assert.equal(a.firstStore,3751)
      assert.equal(a.lastOp,'load')
      assert.equal(a.busy,3540)
      assert.equal(a.prior,8426496)
      assert.equal(a.outstanding,17001472+4194304*policy.length)
    }
    return a
  })
  const gap=r[1].ticks-r[0].ticks
  if(gap<minGap){ minGap=gap;minPolicy=mask }
  unique.add(r.map(a=>a.ticks).join('/'))
  result.push([mask,r[0].ticks,r[1].ticks,r[0].busy,r[1].busy,r[0].prior,r[1].prior])
}
assert.deepEqual([minGap,minPolicy,unique.size],[7308,0,61])
for(const m of [-1,null,128,3.1,'2',NaN])assert.throws(()=>predict(input[0],m))
console.log('Validated 256 schedules, 61 distinct time pairs. The transfer queue is on the critical path in every run.')
console.log('Large case has a fixed final busy start and transfer size per flush. Short case has',new Set(result.map(r=>r[3]+','+r[5])).size,'final queue states.')
