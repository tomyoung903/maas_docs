import * as copy from '../../docs/virtual-b300/widths/tile.mjs'
import * as swap from '../../docs/virtual-b300/decode/swap.mjs'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
const read=f=>readFileSync(new URL('../../docs/virtual-b300/'+f,import.meta.url))
const payload=(section,name)=>{
  const book=JSON.parse(read(section+'/'+name+'-results.json'))
  assert.equal(book.prior,createHash('sha256').update(read(section+'/'+name+'-predictions.zip')).digest('hex'))
  return book
}
const t=payload('widths','tile')
const s=payload('decode','swap')
const cards=copy.load(t)
assert.deepEqual(swap.validate(s),cards)
const filled=x=>assert(!/undefined|NaN|Infinity|null|\[object/.test(x))
for (const b of cards) {
  const a=t.boards[b],v=s.boards[b]
  let total=0
  for(let c=0;c<=240;c++){
    for(let g=0;g<=640;g++){
      const decision=copy.model(a,c,g)
      const defined=a.active.every(({steps,slots,ticks})=>copy.startTime(slots,steps,c,g)<=ticks)
      assert.equal(decision.ok,defined)
      total+=Number(decision.ok)
      if([0,360,641,decision.limit,decision.limit+1].includes(g))filled(copy.explain(a,c,g))
    }
  }
  assert.equal(total,a.proof.choices)
  const sets=copy.sets(a)
  assert.equal(sets.length,50)
  for (const [key,rows] of sets)filled(copy.depth(rows))
  filled(swap.panel(v))
  filled(swap.explain(v))
  for(const r of v.rows)for(let k=0;k<8;k++){
    filled(swap.render(r,k))
    filled(swap.contrast(r,k))
  }
  console.log(b,total,'feasible pairs of 154481 checked, 50 groups,',v.rows.length*8,'comparisons')
  for(const edit of [q=>q.minimum++,q=>q.proof.pipeline++,q=>q.active[1].ticks++,q=>q.rows.pop(),q=>q.stats.smChanged++]){
    const bad=structuredClone(t)
    edit(bad.boards[b])
    assert.throws(()=>copy.load(bad))
  }
  for(const edit of [q=>q.rows[0].points[0].samples.pop(),q=>q.rows[0].points[0].min++,q=>q.score.pause.mape++,q=>q.rows[0].differences[0].diff++,q=>q.delays.sameGrid.ranges.error[0]++]){
    const bad=structuredClone(s)
    edit(bad.boards[b])
    assert.throws(()=>swap.validate(bad))
  }
}
