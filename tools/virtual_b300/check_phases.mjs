import fs from 'node:fs'
import {strict as A} from 'node:assert'
import {windowOf,frame} from '../../docs/virtual-b300/phase.mjs'
const data=JSON.parse(fs.readFileSync('docs/virtual-b300/phase-audit.json'))
let frames=0,polls=0
for(const row of Object.values(data.samples)){
  const {lo,hi,complete,submitted,first}=windowOf(row)
  A(first>=lo&&first<=hi)
  for(let t=lo;t<=hi;t++){
    const {issued,settled,flight,tests}=frame(row,t)
    A.equal(settled.open,t>=complete)
    A.equal(issued.open,t>=submitted)
    A.equal(flight,row.ops.filter(op=>op[8]<=t&&op[9]>t).length)
    for(const check of tests){A.equal(Number(settled.open),check[4]);polls++}
    frames++
  }
}
const a=data.samples[24]
A.equal(frame(a,1529).flight,8)
A.equal(frame(a,967).issued.bytes,-34304)
A.equal(frame(a,1568).settled.bytes,35840)
A.equal(frame(a,1700).settled.bytes,1024)
A.equal(frame(a,1701).settled.open,true)
A.equal(data.runs[0].summary.instructions+84575446,91899916)
for(const k of ['recorded','words','instructions']){
  const all=data.runs.reduce((s,r)=>s+r.summary[k],0)
  A.equal(all,{recorded:13300690,words:186373438,instructions:28705862}[k])
}
console.log('verified',frames,'clock positions and',polls,'tests')
