import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {row,solve,cases,audit} from '../../docs/virtual-b300/reuse/rates.mjs'
const data=JSON.parse(read(new URL('../../docs/virtual-b300/reuse/reuse.json',import.meta.url)))
assert.equal(audit(data),28)
let scans=0
for(const mode of Object.keys(cases))for(const b of ['A','B'])for(const s of ['median','range']){
  const rows=data.rows.map(d=>row(d,mode,b,s))
  const z=solve(rows),w=z.worst
  // Check all 8,100 pairs. This does not use the limiting-row algorithm.
  for(const a of rows)for(const h of rows){
    const top=a.x*h.bytes,bot=a.n*h.bytes+a.cap*h.y
    assert((top-bot-a.extra*h.bytes)*w.den<=w.num*(top+bot))
    scans++
  }
  for(let i=0;i<=800;i++){
    const x=solve(rows,BigInt(i))
    assert.equal(x.feasible,BigInt(i)*w.den>=10000n*w.num)
    if(Number.isFinite(x.maxRate))assert.equal(x.feasible,x.minRate<=x.maxRate)
    assert.equal(x.denied,x.sorted.filter(r=>r.rejected).length)
  }
}
console.log(scans,'pairs,',28*801,'full slider states, 28 exact fractions')
