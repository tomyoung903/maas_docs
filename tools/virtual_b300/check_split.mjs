import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {parseMachine} from '../../docs/virtual-b300/chip.mjs'
import {twoStage,series} from '../../docs/virtual-b300/split.mjs'
const base=process.argv[2]
const inputs=parseMachine(read(base+'/launch.txt','utf8'))
assert.equal(inputs.length,8)
const graphs=JSON.parse(read(base+'/graphs.json'))
const [head,...rows]=read(base+'/fabric.csv','utf8').trim().split('\n')
const table=rows.map(row=>Object.fromEntries(row.split(',').map((v,i)=>[head.split(',')[i],i===1?v:Number(v)])))
assert.throws(()=>twoStage(inputs.slice(1),'stream'))
assert.throws(()=>series([], 'stream'))
assert.throws(()=>series([inputs[0],{...inputs[1],clock:5}],'local'))
let n=0
for(const mode of ['stream','local']){
  const result=twoStage(inputs,mode)
  assert.equal(result.length,4)
  const expected=graphs.filter(g=>g.mode===mode)
  for(const [j,r]of result.entries()){
    assert.equal(r.ticks,expected[j].ticks)
    assert.equal(r.ns,expected[j].ns)
    for(const [k,v]of r.stages.entries()){
      const rec=table.find(z=>z.index===2*j+k&&z.mode===mode)
      for(const field of Object.keys(rec))if(field!=='index')assert.equal(v[field],rec[field],field)
      n+=v.issues
    }
    console.log(j,mode,r.ticks,r.ns,r.stages.map(z=>z.ns))
  }
}
console.log('Checked all 16 stage records,',n,'warp instructions')
