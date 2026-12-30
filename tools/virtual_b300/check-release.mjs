import {parse} from '../../docs/virtual-b300/scheduling/release.mjs'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const grid=JSON.parse(fs.readFileSync('docs/virtual-b300/scheduling/release-plan.json'))
const f=parse(grid)
let n=0,s=0
for(let i=0;i<148;i++)for(let j=0;j<148;j++){
  const z=f('directed',i,j),v=f('separate',i,j)
  assert.equal(z.i,i);assert.equal(z.j,j)
  if(i===j){assert.equal(z.held.length+z.rev.length,0); continue}
  assert(z.held.length>0&&z.rev.length>0)
  assert(v.held.length+v.rev.length>0)
  n++
  if(!v.held.length)s++
}
assert.equal(n,148*147)
assert(s>0)
for(const test of ['directed','separate','first']){
   let a=structuredClone(grid)
   let x=test==='first'?a.first:a.orders[test];x[1]=x[0]
   assert.throws(()=>parse(a))
}
console.log(n,'ordered pairs,',s,'require the reverse in eight-test design. Corrupted inputs rejected.')
