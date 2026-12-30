import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {resolve,chartPath,edges,ticks} from '../../docs/virtual-b300/decode/window.mjs'
const rows=JSON.parse(readFileSync(new URL('../../docs/virtual-b300/decode/window.json',import.meta.url))).rows
assert.equal(rows.length,202)
assert.equal(Math.max(...rows.map(r=>r[2])),132401920)
assert.equal(Math.min(...rows.map(r=>r[3])),133126111)
assert.equal(rows.reduce((s,r)=>s+r[12],0),4862)
assert.equal(rows.reduce((s,r)=>s+r[14],0),18905)
assert(rows.every(r=>r[5]<r[9]&&r[5]===Math.ceil(r[4]*1000/2032)))
for(let i=1;i<edges.length;i++){
 assert.equal(resolve(edges[i]).t,ticks[i])
 assert.equal(resolve(edges[i]-1).t,ticks[i-1])
}
assert.equal(resolve(10n**100n).t,442119)
assert.equal(resolve(350208).ns,217615)
assert.equal(resolve(366000).ns,217583)
assert.equal(resolve(132644864).ns,217579)
assert.equal(resolve(0).ns,0)
assert.throws(()=>resolve(-1))
assert(!chartPath().includes('NaN'))
console.log('Verified all 202 comparisons and both sides of every runtime change.')
