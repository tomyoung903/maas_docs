// Node 22. Use integer cross products independent of the browser interval code.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import * as w from '../../docs/virtual-b300/writes/logic.mjs'
const read=name=>{
  const bytes=readFileSync(new URL('../../docs/virtual-b300/writes/'+name,import.meta.url))
  assert.equal(createHash('sha256').update(bytes).digest('hex'),w.hashes[name])
  return JSON.parse(bytes)
}
const plan=read('scatter-plan.json'),forecasts=read('forecast.json'),inputs=read('groups.json'),curves=read('cuts.json'),counts=read('counts.json')
const models=w.validate(plan,forecasts)
for(const [i,arm] of models.entries()) {
  const s=arm.stride
  const a=Array(256).fill(0)
  for(let q=0;q<64;q++){
    const pic=w.picture(arm,q)
    const v=i%2?w.transpose(q):q
    const j=v%8,k=v>>3
    for(let l=0;l<32;l++){
      const x=256*k+32*s*Math.floor(j/s)+s*l+j%s
      assert.equal(a[x>>3]&(1<<(x%8)),0)
      a[x>>3]|=1<<(x%8)
      assert.deepEqual(arm.cells[x>>3][x%8],{q,lane:l})
    }
    assert.deepEqual(a,pic.values)
    assert.equal(pic.moves.length,s)
    assert.equal(pic.k,j%s)
    assert.equal(pic.filled,a.filter(v=>v===255).length)
    assert.equal(pic.partial,a.filter(v=>v&&v<255).length)
  }
  assert.ok(a.every(v=>v===255))
}
let tests=0
for(const m of plan.sizes)for(const s of [1,2,4,8])for(const slack of plan.slack)for(const pair of [false,true])for(const r of [8000,10000]){
  const items=w.limit(m,s,r,slack,pair)
  for(const v of items){
    for(const q of [-1,0,1]){
      const time=Math.max(0,v.floor+q)
      const n=BigInt(v.required)-BigInt(time+slack)*BigInt(v.rate)
      assert.equal(w.deficit(v,time,slack),Number(n>0n?n:0n))
      tests++
    }
  }
}
const primary=w.limit(256,8,8000,1024)
assert.equal(primary[1].floor,535847)
assert.equal(primary[0].floor,267412)
assert.equal(w.deficit(primary[1],535846,1024),7296)
assert.equal(w.limit(256,8,8000,1024,true)[1].floor,1072718)
const data=w.rows(inputs,curves)
let history=0
for(const [z,scenarios] of Object.entries(counts))for(const [rate,cost,gap,groups,hits]of scenarios){
  const opts={rate,cost,gap,slack:Number(z)}
  const out=w.historical(data,curves,opts)
  w.confirm(counts,out,opts)
  for(const [i,r] of data.entries()){
    const v=out.result[i]
    const left=BigInt(rate)*2032n
    const required=BigInt(v.start)*1000n*BigInt(rate)+BigInt(v.units)*32000n*BigInt(cost)*2032n
    for(const t of [r.low,r.high]){
      const fail=BigInt(t+opts.slack)*left<required
      assert.equal(t<v.threshold,fail)
    }
    assert.equal(v.n,r.values.filter(t=>t<v.threshold).length)
    history+=r.count
  }
  assert.equal(out.counts.reduce((n,q)=>n+q.individual,0),hits)
  if(rate===8000000&&cost===2&&gap==='none'&&z==='0'){
    assert.equal(groups,0)
    assert.equal(hits,0)
  }
}
assert.equal(history,20102*81)
console.log('All 512 stores,',tests,'threshold checks and',history,'trial comparisons pass.')
