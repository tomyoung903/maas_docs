// Test the public files via browser-equivalent decompression and independent JSON outputs.
import {readFileSync as read} from 'node:fs'
import {inflateSync} from 'node:zlib'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {checked,scores,members,grouped,pct,lib,names} from '../../docs/virtual-b300/archive/numbers.mjs'
import {predict} from '../../docs/virtual-b300/archive/execute.mjs'
import {unpack} from '../../docs/virtual-b300/archive/runner.mjs'
const folder=new URL('../../docs/virtual-b300/archive/',import.meta.url)
const json=f=>JSON.parse(read(new URL(f+'.json',folder)))
const rows=checked(json('rows')),main=members(rows,'matched'),browser=members(rows,'browser')
const index=new Map(json('index').map(([i,o,t,d,h])=>{assert.deepEqual([o,t,d],[rows[i].op,rows[i].t,rows[i].d]);return [i,h]}))
const tape=json('programs')
assert.equal(index.size,5394)
assert.equal(browser.length,index.size)
assert.equal(Object.keys(tape).length,4883)
assert.equal(main.length,5851)
assert.deepEqual([pct(scores(main).mape),pct(scores(main).median),pct(scores(main).local)],['32.83%','28.29%','38.61%'])
assert.deepEqual([scores(main).within,scores(main).early,scores(main).trials],[1047,4006,145711])
assert.deepEqual([scores(members(rows,'radix')).trials,scores(members(rows,'radix')).within],[4841,0])
const g=grouped(rows)
assert.equal(g.length,44)
assert.equal(g.toSorted((x,y)=>y.mape-x.mape)[0].op,'at_layernorm')
for(const u of jsonFromSuite()){
  assert.equal(u.lib,lib(u.op));assert.equal(u.name,names[u.op])
}
function jsonFromSuite(){return JSON.parse(read(new URL('../benchmarks/measurements.json',folder))).main}
for(const h of Object.keys(tape)){
  const plain=inflateSync(Buffer.from(tape[h],'base64'))
  assert.equal(createHash('sha256').update(plain).digest('hex'),h)
}
for(const x of browser)assert(index.has(x.id))
for(const [flavor,meta]of Object.entries(json('gap'))){
  for(const [i,j,b,a]of meta.allpairs){
    const x=rows[i],z=rows[j]
    assert(b>a)
    assert.equal(index.get(i),index.get(j))
    assert.equal(x.stream,z.stream);assert.equal(x.local,z.local)
    assert.equal(b,flavor==='ranges'?x.samples[0]:x.y)
    assert.equal(a,flavor==='ranges'?z.samples.at(-1):z.y)
    assert((b-a)*meta.r<=meta.p*(b+a))
  }
}
assert.equal(index.get(2381),index.get(436))
assert.equal(index.get(4913),index.get(436))
const sample=new Set([0,1,10,243,436,2381,4913,6050,...g.map(z=>rows.find(x=>x.browser&&z.op===x.op)?.id)])
const seen=new Set()
for(const id of sample){
  if(!index.has(id))continue
  const h=index.get(id),body=await unpack(tape[h],h),s=predict(body)
  const x=rows[id]
  assert.equal(s.stream,x.stream);assert.equal(s.local,x.local)
  seen.add(x.op)
}
assert.equal(seen.size,41)
const h=index.get(0)
await assert.rejects(()=>unpack(tape[h],'0'.repeat(64)))
console.log('PASS',browser.length,'programs',seen.size,'browser operations',g.length,'comparisons',pct(scores(main).mape))
