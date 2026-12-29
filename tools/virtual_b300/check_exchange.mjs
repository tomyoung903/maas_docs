import {readFileSync as read} from 'node:fs'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {parseMachine} from '../../docs/virtual-b300/chip.mjs'
import {exchange,vary} from '../../docs/virtual-b300/exchange.mjs'
const root=process.argv[2]
const ps=parseMachine(read(root+'/launch.txt','utf8'))
let events=0
for(const [j,i]of [21,45].entries()){
  const lab=JSON.parse(read(root+'/'+i+'/trial.json'))
  for(const mode of ['stream','local']){
    const a=vary(ps[j],mode)
    for(const row of a.sweep){
      const hash=createHash('sha256')
      const x=exchange(ps[j],mode,row.delay,ev=>{
        hash.update('E '+ev.join(' ')+'\n')
        events++
      })
      const r=lab.find(y=>y.lag===row.delay&&y.mode===mode)
      const numbers=[x.ticks,x.ns,x.issues,x.events,x.request_bytes,x.credit,x.barriers,x.delivered,x.remote,x.checked,x.missed,x.ticks-x.after_issue-1]
      assert.deepEqual(numbers,r.result)
      assert.deepEqual(row,{delay:r.lag,ns:x.ns,ticks:x.ticks,missed:x.missed,checked:x.checked})
      hash.update('T '+numbers.join(' ')+'\n')
      assert.equal(hash.digest('hex'),r.trace)
    }
    console.log(i,mode,a.ticks,a.missed,'all 6 delays')
  }
}
console.log('Checked',events,'browser grants')
