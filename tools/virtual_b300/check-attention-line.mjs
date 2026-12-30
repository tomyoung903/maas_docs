import fs from 'node:fs'
import {strict as assert} from 'node:assert'
import {bounds,inspect,draw} from '../../docs/virtual-b300/attention/clock.mjs'
const read=name=>JSON.parse(fs.readFileSync(new URL('../../docs/virtual-b300/attention/'+name,import.meta.url)))
const rows=read('results.json').rows
const groups=read('bounds.json')
let pairs=0
assert.equal(Object.keys(groups).length,12)
for(const [name,z]of Object.entries(groups)){
  const g=bounds(z,rows)
  for(let t=0;t<=500;t++){
    const val=inspect(g,t)
    assert.equal(val.all,val.ceiling>=val.bottom)
    assert.equal(val.pairs,t/1000>=g.pair)
    if(val.all)assert(val.pairs)
    const html=draw(g,rows,t)
    assert(!/undefined|NaN|Infinity/.test(html))
    assert.equal(html.includes('One line can reach'),val.all)
    assert.equal(html.includes('Every pair can fit'),val.pairs&&!val.all)
    assert.equal(html.includes('At least one pair'),!val.pairs)
  }
  const samples=z.items.map(x=>rows[x.id])
  assert.equal(samples.length,3)
  if(z.group!=='All'){
    assert.equal(new Set(samples.map(v=>v.source)).size,1)
    assert(samples.every(v=>v.stages===1))
  }
  const out=structuredClone(z)
  out.items[0].x+=1
  assert.throws(()=>bounds(out,rows))
  pairs+=z.count*(z.count-1)/2
}
const all=bounds(groups.AllStreamRange,rows)
assert.deepEqual([all.a.id,all.b.id,all.c.id],[0,147,178])
assert(inspect(all,300).pairs&&!inspect(all,300).all)
assert(inspect(all,311).all&&!inspect(all,310).all)
assert(Math.abs(all.limit-.310721)<.000001)
console.log(12*501,'slider states match the inequalities across 12 views and',pairs,'pairs')
