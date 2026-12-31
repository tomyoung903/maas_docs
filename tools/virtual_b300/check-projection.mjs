import {readFileSync as read} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {summary,audit,reconstruct,rawDigest,tableDigest,sourceDigest,optimum} from '../../docs/virtual-b300/readers/projection.mjs'
const bytes=f=>read(new URL('../../docs/virtual-b300/readers/'+f,import.meta.url))
const sha=b=>createHash('sha256').update(b).digest('hex')
const t=bytes('cover.json'),u=gunzipSync(bytes('repeats.gz'))
assert.equal(sha(t),tableDigest);assert.equal(sha(u),rawDigest)
assert.equal(sha(bytes('triple-results.zip')),sourceDigest)
const book=summary(JSON.parse(t)),rows=reconstruct(JSON.parse(u))
let n=0
for(let i=0;i<8;i++)n+=audit(rows,i,book.features[i])
assert.equal(n,36)
const observed=book.features[7]
assert.deepEqual([observed.groups,observed.collisions,observed.variation],[34986,2075,66])
const selected=observed.solutions[0].selected
assert.deepEqual(selected.map(s=>s.ticks),[196610,196629])
assert.equal(optimum([196610,196629],1),10)
assert.deepEqual(book.features[0].solutions.map(s=>s.q),[43,20,12,3,2,0])
let bad=0
for(const alter of [s=>s.q++,s=>s.selected[0].ticks++,s=>s.selected[0].entry[0]++,s=>s.selected[0].warp[2]++,s=>s.hist[0][1]++,s=>s.anchors=[],s=>s.excluded=[]]){
  const d=structuredClone(book)
  alter(d.features[7].solutions[0])
  assert.throws(()=>summary(d));bad++
}
const broken=structuredClone(observed);broken.solutions[0].selected[0].idx++
assert.throws(()=>audit(rows,7,broken));bad++
console.log('Reconstructed',rows.length,'relative windows in eight views,',n,'exact cover radii and',bad,'corruption checks')
