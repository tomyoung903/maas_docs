import {infer,predict,rotation,audit} from '../../docs/virtual-b300/scheduling/placement.mjs'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const data=JSON.parse(readFileSync('docs/virtual-b300/scheduling/grids.json'))
const q=infer(data.ordinary,data.explicit)
assert.deepEqual(q.map(r=>r.length),[2,2,2,10,18,18,18,18,20,20,20])
assert.deepEqual([1,2,4,8].map(k=>rotation(q,k).length/k),[148,74,33,15])
assert.equal(predict(q,0,74)[26],4)
assert.equal(predict(q,0,74,'flat')[26],80)
assert.throws(()=>predict(q,4,136))
assert.throws(()=>predict(q,8,121))
assert.throws(()=>predict(q,3,99))
assert.throws(()=>infer(data.ordinary,data.explicit.toReversed()))
assert.deepEqual(Object.keys(data.observations),['A','B'])
assert.deepEqual(data.observations.B,data.observations.A)
const a=audit(q,data.observations.A)
assert.deepEqual(a.report,{hits:61612,grids:836,exact:836,blocks:61612})
assert.deepEqual(a.rows.newpairs,{hits:21590,grids:288,exact:288,blocks:21590})
assert.deepEqual(a.rows.newflat,{hits:8362,grids:288,exact:16,blocks:21590})
assert.deepEqual(a.rows.newones,{hits:14922,grids:288,exact:56,blocks:21590})
for(const [key,list] of Object.entries(data.observations)){
  console.log(key,audit(q,list).report)
  assert.throws(()=>audit(q,list.slice(1)))
  assert.throws(()=>audit(q,[...list,list[0]]))
  let wrong=structuredClone(list)
  wrong[0][3][0]=(wrong[0][3][0]+1)%148
  assert.notEqual(audit(q,wrong).report.hits,audit(q,list).report.hits)
}
console.log('Verified positive and negative controls')
