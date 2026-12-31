import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {checked,bench,layout,verifyLine,bitProof,tid} from '../../docs/virtual-b300/readers/evidence.mjs'
import {bitView,interpolation,scores,timing} from '../../docs/virtual-b300/readers/readers.mjs'
const load=name=>JSON.parse(readFileSync(new URL('../../docs/virtual-b300/readers/'+name+'.json',import.meta.url)))
const data=load('triple-results'),raw=load('control')
const {boards,assays}=checked(data,raw)
const valid=s=>assert(!/NaN|undefined|null|Infinity|width:-|left:-/.test(s),s.slice(0,120))
assert.deepEqual(assays.map(x=>x.flips),[1,6,0,0])
for(const pair of assays){
 const v=bitView(pair)
 valid(v)
 assert.equal(v.match(/<i aria-label/g).length,32)
 assert(v.includes('Program '+pair.a))
}
for(const change of [x=>x[106].words[3]=x[106].words[4],x=>x[1].pc+=16,x=>x[2].span--,x=>x[115].words.reverse(),x=>x[124].words[1]='bad']){
 const r=structuredClone(raw);change(r.items);assert.throws(()=>bitProof(r))
}
for(const [id,d]of Object.entries(boards)){
 const g=Object.values(scores(d)).join(' ')
 valid(g)
 const counts=[0,0,0,0]
 for(let m=1;m<=4095;m++){
   const v=bench(d,m),bits=m.toString(2).padStart(12,'0')
   const peak=Math.max(...[0,1,2,3].map(j=>+bits[j]+ +bits[j+4]+ +bits[j+8]))
   const pop=bits.split('1').length-1
   counts[peak]++
   assert.equal(v.unit,16384*peak)
   assert.equal(v.shared,4096*pop)
   assert.equal(v.ids.reduce((s,k)=>s+(1<<k),0),m)
   assert.equal(parseInt(tid(m)),m)
   const h=timing(v)
   valid(h)
   assert(h.includes(v.y.toLocaleString('en-US')+' ticks'))
   for(const t of d.spans[m-1])assert(Math.abs(v.unit-t)*1000000<=t*d.ppm)
 }
 assert.deepEqual(counts,[0,255,2145,1695])
 for(const z of d.lines){
   const body=interpolation(z)
   valid(Object.values(body).join(''))
   assert.equal(body.intervals.match(/rd-interval/g).length,5)
   const copy=structuredClone(z);copy.frac[0]++
   assert.throws(()=>verifyLine(copy))
 }
 for(const change of [x=>x.spans.pop(),x=>x.spans[1].pop(),x=>x.spans[3][0]=1,x=>x.ppm++,
   x=>x.certificates['4'].robust--,x=>x.certificates['12'].first[0]++,x=>x.counts.overlap--,
   x=>x.affine[0].integer++,x=>x.affine[0].k++,x=>x.rank['1'].lo++,x=>x.scores.third.unit.error++,
   x=>x.robust.robust.all.shared.peak++]) {
    const t=structuredClone(data);change(t.boards[id]);assert.throws(()=>checked(t,raw))
 }
 console.log(id,'checked 4095 masks, 12285 individual bounds, 205 series, 217 altered measurements and summaries')
}
for(const m of [0,1.1,NaN,4096])assert.throws(()=>layout(m))
console.log('Seven compiled loops, four comparisons and five altered controls checked.')
