import {strict as assert} from "node:assert"
import {readFileSync} from "node:fs"
import {check,sub,pair,choices,plotXY,stats} from "../../docs/virtual-b300/attention/attention.mjs"
const data=JSON.parse(readFileSync(new URL("../../docs/virtual-b300/attention/results.json",import.meta.url)))
const rows=check(data)
for(const k of ["ns","local"])for(const r of rows){
  const [x,y]=plotXY(r,k)
  assert(x>=54&&x<=574&&y>=22&&y<=308)
}
const tally=fn=>rows.filter(fn).length
assert.equal(tally(r=>r.tokens<256&&r.ns<r.median),37)
assert.equal(tally(r=>r.tokens>=4096),42)
assert.equal(tally(r=>r.tokens>=4096&&r.ns>r.median),41)
assert.equal(tally(r=>r.local>r.ns),63)
assert.equal(tally(r=>r.stages===2&&r.secondHat<r.second),34)
assert.equal(sub(rows,0,1).length,221)
let disjoint=0,both=0,primary=0,medians=0,oneMax=0,twoMax=0
for(const a of rows)for(const b of rows){
  const aligned=a.ticks<=b.ticks&&a.localTicks<=b.localTicks
  if(a.fastest>b.slowest){
    disjoint++
    if(a.ticks<=b.ticks)primary++
    if(aligned){
      both++
      oneMax=Math.max(oneMax,(a.fastest-b.slowest)/(a.fastest+b.slowest))
    }
  }
  if(a.median>b.median&&aligned){
    medians++
    twoMax=Math.max(twoMax,(a.median-b.median)/(a.median+b.median))
  }
}
assert.deepEqual([disjoint,both,primary,medians],[31830,343,444,532])
assert.equal(oneMax,2960/14971)
assert.equal(twoMax,11723/49035)
for(const key of Object.keys(choices)){
  for(let t=0;t<=350;t++){
    const c=pair(rows,key,t)
    assert.equal(t/1000>=c.threshold,c.possible)
    if(key==="range")assert.equal(c.threshold,oneMax)
    if(key==="medians")assert.equal(c.threshold,twoMax)
    if(key==="heads"||key==="batch")assert.equal(c.a.source,c.b.source)
    if(key==="heads")assert.equal(c.a.heads,c.b.heads)
  }
}
for(const h of new Set(rows.map(x=>x.heads)))for(const k of ["local","ns"]){
  for(const s of [0,1,2]){
    const visible=sub(rows,h,s)
    if(visible.length)assert(Number.isFinite(stats(visible,k).mape))
  }
}
const old=rows[42].ns
rows[42].ns++
assert.throws(()=>check(data))
rows[42].ns=old
console.log(rows.length,"shapes",disjoint,"disjoint pairs",both,"conflicts, exact bounds and 1,404 controls passed")
