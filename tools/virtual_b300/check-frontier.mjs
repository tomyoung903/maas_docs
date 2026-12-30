import {strict as assert} from "node:assert"
import {readFileSync} from "node:fs"
import {createHash} from "node:crypto"
import {results,measured,outcome,validate,alternatives,triple,view,groups,heads} from "../../docs/virtual-b300/attention/frontier.mjs"
const source=p=>readFileSync(new URL("../../docs/virtual-b300/attention/"+p,import.meta.url))
const data=JSON.parse(source("frontier.json"))
const rows=validate(data).rows
assert.equal(data.archive,createHash("sha256").update(source("frontier-predictions.zip")).digest("hex"))
let count=0
for(const h of heads)for(const g of groups){
  const r=triple(rows,h,g)
  const k=r.map(a=>Math.ceil(a.blocks/296))
  assert.deepEqual(k,g==='one'?[1,1,2]:g==='two'?[2,2,3]:[2,2,2])
  for(const alt of Object.keys(alternatives)){
    const html=view(rows,h,g,alt)
    const times=Array.from(html.matchAll(/>([0-9]+\.[0-9]+) µs</g),m=>Math.round(Number(m[1])*1000))
    assert.deepEqual(times,r.flatMap(item=>[item.ns.SWR,item.ns[alt]]))
    const bars=Array.from(html.matchAll(/width:([0-9.]+)%/g),m=>Number(m[1]))
    assert.equal(bars.length,6)
    assert(Math.max(...bars)===100&&Math.min(...bars)>0)
    assert(!/NaN|undefined|Infinity/.test(html))
    count++
  }
}
for(const prop of ['blocks','heads','issues','tokens','id','boundary','step']) {
  const copy=structuredClone(data)
  copy.rows[2][prop]++
  assert.throws(()=>validate(copy))
}
for(const key of Object.keys(rows[0].ns)){
  const copy=structuredClone(data)
  copy.rows[15].ns[key]++
  assert.throws(()=>validate(copy))
}
assert.equal(count,324)
console.log("Verified",rows.length,"new inputs,",count,"comparisons and all 1,080 predictions")
const z=results(data,JSON.parse(source('frontier-results.json')))
const boards=Object.keys(z.boards)
let checks=0
for(const board of boards) {
 const info=z.boards[board]
 for(const c of ['first','repeat'])for(const alt of Object.keys(alternatives)){
   const {score,table,proof}=outcome(data,info,c,alt)
   assert(!/NaN|undefined|Infinity/.test(score+table+proof))
   assert.equal((table.match(/<tr/g)||[]).length,10)
   for(const h of heads)for(const g of groups){
     const s=measured(data,info,c,h,g,alt)
     const widths=Array.from(s.matchAll(/width:([0-9.]+)%/g),m=>Number(m[1]))
     const times=Array.from(s.matchAll(/>([0-9]+\.[0-9]+) µs</g),m=>Math.round(Number(m[1])*1000))
     assert(!/NaN|undefined|Infinity/.test(s))
     assert.equal(widths.length,12)
     assert(Math.max(...widths)<=100&&Math.min(...widths)>=0)
     const mid=r=>[...info.rows[r.id-300][c]].sort((x,y)=>x-y)[10]
     assert.deepEqual(times,triple(rows,h,g).flatMap(r=>[r.ns.SWR,r.ns[alt],mid(r)]))
     checks++
   }
 }
 for(const mut of [
   z=>z.rows[0].repeat.shift(),z=>z.rows[10].repeat.fill(1),z=>z.rows[24].first[10]=0,
   z=>z.rows[0].key='bad',z=>z.proof.rows[1].ppm++,z=>z.proof.summary.RatiosRepeat.sumPPM++,
   z=>z.score.conditions.repeat.SWB.absolute.mape+=1e-6,z=>z.score.conditions.first.SWR.transitions['edge-across'].correct++
 ]){
   const copy=structuredClone(z)
   mut(copy.boards[board])
   assert.throws(()=>results(data,copy))
 }
}
assert.equal(checks,boards.length*648)
console.log('Verified',checks,'measured comparisons and both bounds for each condition and card')
