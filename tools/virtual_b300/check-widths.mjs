import assert from 'node:assert/strict'
import fs from 'node:fs'
import {study,choice,summarize,ceiling,proof,modes} from '../../docs/virtual-b300/widths/engine.mjs'
const raw=JSON.parse(fs.readFileSync(new URL('../../docs/virtual-b300/widths/trials.json',import.meta.url)))
const boards=study(raw)
for(const b of boards){
 for(const g of b.gs)for(const m of modes){
   const v=choice(g.c,m)
   const extreme=[]
   for(let word=0;word<8;word++){
      const t=g.c.map((r,i)=>word>>i&1?r.hi:r.lo)
      const y=t[g.c.indexOf(v.selected)]
      extreme.push(100*(y-Math.min(...t))/Math.min(...t))
   }
   assert.equal(v.lo,Math.min(...extreme));assert.equal(v.hi,Math.max(...extreme))
 }
 console.log(b.id,b.sum,b.xs.length,b.gs.length,b.checks[0])
}
assert.equal(ceiling(80).ns,28912);assert.equal(ceiling(72).ns,24187)
for(let i=0;i<=348;i++)assert(proof(i).gap>0)
assert(proof(349).gap<0)
const changes=[
 d=>d.plan='',
 d=>d.predictions.splice(0,1),
 d=>d.predictions[9].index=78,
 d=>d.predictions[42].extra=-1,
 d=>d.predictions[55].ns.finite+=8000,
 d=>d.predictions[0].n+=128,
 d=>d.boards[0].samples[31].pop(),
 d=>d.boards[0].samples[47][0]=14000,
 d=>d.boards[0].samples[130][0]=35000,
 d=>d.boards[0].supplied.ranges.finite.near[0]++,
 d=>d.boards[0].supplied.report.groups.changed.results.finite.mape++,
 d=>d.boards[0].supplied.report.choices.results.slots.exact++,
 d=>d.boards[0].checked--
]
for(const change of changes){const data=structuredClone(raw);change(data);assert.throws(()=>study(data))}
console.log('All intervals and choices recomputed.',changes.length,'corruptions rejected.')
