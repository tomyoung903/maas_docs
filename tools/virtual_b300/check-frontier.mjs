import {strict as assert} from "node:assert"
import {readFileSync} from "node:fs"
import {createHash} from "node:crypto"
import {validate,alternatives,triple,view,groups,heads} from "../../docs/virtual-b300/attention/frontier.mjs"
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
