import fs from 'node:fs'
import assert from 'node:assert/strict'
import {check,forecast,allowance} from '../../docs/virtual-b300/feed/duplex.mjs'
const data=check(JSON.parse(fs.readFileSync('docs/virtual-b300/feed/duplex-plan.json','utf8')))
let checked=0
for(const rows of data.cases)for(const row of rows){
  const t=row.port
  for(const n of [0,t-4,t-3,t-2,t-1,t,t+1,row.separate,row.common,row.serial])for(const q of [0,1,2,3,16,128,1024,Math.ceil(t/2)]){
    const got=allowance(t,n,q),u=got.minError
    assert.equal(got.missing,Math.max(0,row.mbytes+row.cbytes-128*(n+1+q*2)))
    assert.equal(got.gap===0,u<=q)
    assert.ok(n+1+u*2>=t&&(!u||n+1+(u-1)*2<t))
    checked++
  }
}
assert.throws(()=>allowance(123,-1,0))
assert.throws(()=>allowance(123,0,0.1))
assert.throws(()=>forecast(1,2049))
assert.equal(data.cases[data.primary][2].port,1048576)
console.log('Checked 180 x 3 predictions and',checked,'time bounds')
