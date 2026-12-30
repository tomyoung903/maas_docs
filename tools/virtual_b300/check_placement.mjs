import assert from 'node:assert/strict'
import fs from 'node:fs'
import {infer,arrangement,capacity,firstPass,candidates,possible,verifyPass} from '../../docs/virtual-b300/placement.mjs'
const read=p=>JSON.parse(fs.readFileSync(new URL(p,import.meta.url),'utf8'))
const web=p=>read('../../docs/virtual-b300/placement-'+p+'.json')
const input=infer(web('input')),f=read('placement-predictions.json'),s=read('placement-coarsenings.json')
assert.deepEqual(input.groups,f.groups)
const list=candidates(input)
assert.equal(list.length,s.survivors)
const power=[1,2,4,8]
let count=0
for(const x of s.profiles){
  const pool=list.filter(a=>a.cap.toString()===x.readings.toString())
  assert.equal(pool.length,x.multiplicity)
  for(const y of pool){assert.deepEqual(y.size,x.sizes);count++}
}
assert.equal(count,529)
const a=arrangement(input,'minimum')
assert.deepEqual(possible(list,a,power),{n:529,profiles:16})
assert.deepEqual(possible(list,a,power.concat(7)),{n:1,profiles:1})
for(const m of ['minimum','merged','test','pooled']){
  const g=arrangement(input,m)
  for(let k=1;k<=8;k++){
    const offers=firstPass(g,k)
    assert.equal(offers.length,capacity(g,k))
    if(m==='minimum'&&power.includes(k))assert.deepEqual(offers.map(x=>x.sm),f.head[k])
  }
}
const checks=web('checks')
let first=0,tail=0,right=0,miss=0
for(const k of power){
  const z=verifyPass(firstPass(a,k),k,false,checks)
  assert.equal(z.reported,f.slots[k]);assert.equal(z.initial,z.correct)
  first+=z.initial;tail+=z.tail;right+=z.repeats;miss+=z.outside
}
assert.deepEqual([first,tail,right,miss],[1620,1868,32,240])
for(const rotate of [true,false]){
  const z=verifyPass(firstPass(a,1,rotate),1,true,checks)
  assert.equal(z.correct,rotate?14:1036)
}
const changed=web('input')
changed[0].clock=0
assert.throws(()=>infer(changed))
console.log('Placement matches all 529 partitions, 16 size profiles and all initial and later score totals.')
