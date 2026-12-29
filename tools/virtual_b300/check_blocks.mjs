import fs from 'node:fs'
import assert from 'node:assert/strict'
import {difference,paths} from '../../docs/virtual-b300/blocks.mjs'
const table=JSON.parse(fs.readFileSync(process.argv[2]??new URL('../../docs/virtual-b300/blocks-results.json',import.meta.url)))
const rows=Array.isArray(table)?table:table.table
assert.equal(rows.length,9)
let count=0
for(const a of rows)for(const b of rows){
  const z=difference(a,b),mirror=difference(b,a)
  assert.equal(z.lo+mirror.hi,0)
  assert.equal(z.actual+mirror.actual,0)
  assert.equal(z.distance,mirror.distance)
  const d=paths.map(([k])=>b[k]-a[k])
  const imposs=(100*Math.min(...d)>103*b.actual-97*a.actual)||(100*Math.max(...d)<97*b.actual-103*a.actual)
  assert.equal(z.rejects,imposs)
  if(imposs){
    count++
    assert.ok(100*z.distance>3*z.sum+200*z.robust)
    assert.ok(100*z.distance<=3*z.sum+200*(z.robust+1))
  }
  if(a.rows===304&&b.rows===736){
    assert.deepEqual([z.lo,z.hi,z.actual,z.distance,z.sum,z.robust],[1235,5245,448,787,22272,59])
  }
}
console.log('All 81 pairs checked.',count/2,'distinct pairs rule out 3%.')
