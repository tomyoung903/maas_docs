import assert from 'node:assert/strict'
import fs from 'node:fs'
import {execFileSync} from 'node:child_process'
import {validate,times,features,bound} from '../../docs/virtual-b300/widths/rectangle-engine.mjs'
const dir=new URL('../../docs/virtual-b300/widths/',import.meta.url)
const src=fs.readFileSync(new URL('rectangle-results.json',dir))
assert.deepEqual(src,execFileSync('unzip',['-p',new URL('rectangle-results.zip',dir).pathname,'rectangle-results.json']))
const x=JSON.parse(src)
const audit=validate(x)
for(const [key,t]of Object.entries(audit)){
  assert.equal(features(x.shapes[107]).length,12)
  assert.ok(bound(x.shapes,t,107,2,1))
  assert.equal(bound(x.shapes,t,2,107,1),null)
  for(const k of Object.keys(t.scores))for(const shape of x.shapes){
    assert.ok(times(shape,k).every(x=>x>0))
  }
  console.log(key,'checked',4*t.fresh.length,'medians,',4*t.fresh.length*21,'times, 424 edge comparisons, mean errors',Object.entries(t.scores).map(([k,v])=>k+' '+v.mape.toFixed(2)))
}
const errors=[
 q=>q.shapes[5].k++,q=>q.shapes[107].bytes[2]++,q=>q.boards.A.y[1][2][1].pop(),
 q=>q.boards.A.y[0][107][0].fill(14000),q=>q.cross.jsGrants--,q=>q.edges.splice(0,1),
 q=>q.boards.A.methods.trace.mape++,q=>q.boards.A.paired[0].byaxis.n.directions.up++,
 q=>q.boards.A.limits.check[2][1].median[0]++,q=>q.shapes[5].clock[1]+=10000,
 q=>q.boards.A.bounds[2]++,q=>q.boards.A.repeatClear--]
for(const change of errors){
 const d=structuredClone(x)
 change(d)
 assert.throws(()=>validate(d))
}
console.log('Rejected',errors.length,'broken records')
