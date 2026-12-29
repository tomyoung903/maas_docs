import {programs,predict} from '../../docs/virtual-b300/tiles.mjs'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const file=n=>readFileSync(new URL('../../docs/virtual-b300/tiles-'+n,import.meta.url),'utf8')
const data=JSON.parse(file('results.json'))
const [head,...lines]=file('forecast.csv').trim().split(/\r?\n/)
const keys=head.split(',')
assert.equal(lines.length,288)
let count=0
for(const ln of lines){
  const [m,k,mode]=ln.split(',')
  const result=predict(Number(m),Number(k),mode)
  assert.deepEqual(Object.keys(result),keys)
  assert.equal(Object.values(result).join(','),ln)
  const focus=data.table.find(t=>t.rows===+m)
  assert.equal(result.ns,focus[mode][programs(+m).indexOf(+k)])
  count++
}
console.log(count,'schedules and',count*keys.length,'fields match Lean')
const forced=[]
for(const row of data.table){
  const sample=data.samples.find(t=>t.rows===row.rows)
  const actual=[0,1,2].map(i=>sample.rounds.map(r=>r[i]).sort((a,b)=>a-b)[20])
  assert.deepEqual(actual,row.actual)
  const picks=['stream','cold','resident'].map(k=>row[k].indexOf(Math.min(...row[k])))
  if(new Set(picks).size===1&&picks[0]!==row.winner)forced.push(row.rows)
}
assert.deepEqual(forced,[1392,1584,7504,7808,8080])
for(const bad of [64,80.5,8193,-1,NaN,0,null,'304'])assert.throws(()=>programs(bad))
for(const n of [80,96,128,256,272,576,592,1152,1168,8192])
  for(const c of programs(n))for(const mode of ['stream','cold','resident'])assert(predict(n,c,mode).ns>0)
console.log('Median and consensus checks passed',forced)
