import {readFileSync} from 'node:fs'
import {strict as assert} from 'node:assert'
import {parseMachine,simulate} from '../../docs/virtual-b300/chip.mjs'
const load=s=>readFileSync(new URL('../../docs/virtual-b300/'+s,import.meta.url),'utf8')
const root=process.argv[2]
for(const variant of ['flat','sector']){
  const launches=parseMachine(load('chip-'+variant+'.txt'))
  const csv=readFileSync(root+'/'+variant+'/fabric.csv','utf8').trim().split(/\r?\n/)
  const keys=csv.shift().split(',')
  assert.equal(csv.length,60)
  assert.equal(launches.length,30)
  let grants=0,issues=0
  for(const row of csv){
    const fields=row.split(',')
    const r=simulate(launches[+fields[0]],fields[1])
    for(const [i,k] of keys.entries())if(i>0)assert.equal(String(r[k]),fields[i],variant+' '+k+' '+row)
    assert.equal(r.series.reduce((n,x)=>n+x.duration,0),r.ticks)
    grants+=r.events
    issues+=r.issues
  }
  console.log(variant,'matched',csv.length,'rows,',grants,'transitions,',issues,'warp instructions')
}
const labels=JSON.parse(load('chip-activity.json'))
assert.equal(labels.length,30)
assert.equal(new Set(labels.filter(r=>r.primary).map(x=>x.op)).size,8)
assert.equal(labels.reduce((n,x)=>n+x.samples.length,0),740)
assert.throws(()=>parseMachine('B 1 0 1 0'))
assert.throws(()=>parseMachine('B 1 8 8 1\nK 1 1 1 1\nP 1\ninteger alu 8 0 192\nW 1\nG 1 0'))
assert.throws(()=>simulate(parseMachine('B 1 8 8 1\nK 2 1 2 1\nP 1\ncontrol barrier 1 0 2016\nP 1\ncontrol exit 1 0 2016\nW 1\nG 1 0 1')[0]))
console.log('Negative controls rejected')
