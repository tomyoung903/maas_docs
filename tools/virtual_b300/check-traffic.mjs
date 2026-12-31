import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {replay,work} from '../../docs/virtual-b300/archive/traffic.mjs'
import {unpack} from '../../docs/virtual-b300/archive/runner.mjs'
import {predict} from '../../docs/virtual-b300/archive/execute.mjs'
const read=f=>JSON.parse(readFileSync(new URL('../../docs/virtual-b300/archive/'+f+'.json',import.meta.url)))
const book=read('traffic'),index=read('index'),tapes=read('programs')
const rows=await replay(book)
assert.equal(rows.length,38)
for(const [i,t]of rows.entries()){
  const v=book[i],s=await unpack(v.program,v.input),a=index.find(x=>x[0]===t.id)
  assert.deepEqual(a,[t.id,t.op,2048,4096,v.input])
  assert.equal(tapes[v.input],v.program)
  assert.throws(()=>work(s.trim()+'\nK 0'))
  const z=predict(s),u=t.totals
  assert.equal(z.issues,u.warp)
  assert.equal(z.bytes,32*(u.load+u.copy+u.store))
}
console.log(rows.length,"archive programs, compiled warp counts and request volumes agree.",Math.max(...rows.map(x=>x.paths.length)),'paths max')
book[0].counts.warp++
await assert.rejects(replay(book))
book[0].counts.warp--
book[1].input='x'
await assert.rejects(replay(book))
console.log('Damaged count, program, and digest rejected')
