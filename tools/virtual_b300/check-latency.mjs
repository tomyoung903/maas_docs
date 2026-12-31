// Run from any directory with Node 22. No network and no GPU required.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {gunzipSync} from 'node:zlib'
import {review,allow,floor,describe} from '../../docs/virtual-b300/latency/logic.mjs'
import {makePath,decodeTile,asset,shape,run,rules} from '../../docs/virtual-b300/latency/sim.mjs'
const read=(name)=>readFileSync(new URL('../../docs/virtual-b300/'+name,import.meta.url))
const hash=buf=>createHash('sha256').update(buf).digest('hex')
const json=(name)=>JSON.parse(read(name+'.json'))
const p=json('latency/pairs'),m=json('latency/metrics')
const {largest,smallest}=review(p,m)
assert.equal(hash(read('latency/latency.zip')),'fc12318824c4b1186318614d984729f9a676088101852d4589a99b72482509f7')
assert.deepEqual(p.rules,rules)
assert.equal(largest,'74-383-A')
assert.equal(smallest,'44-2049-A')
for(const [limit,fail]of [[0,180],[175,180],[300,146],[500,93],[767,1],[768,0]]){
  const lost=Object.values(p.proof).filter(x=>!allow(x,limit)).length
  assert.equal(lost,fail)
}
assert(floor(p.proof[largest])>7.67)
assert(new Set(rules.map(describe)).size===30)
const reset=structuredClone(p)
reset.proof[largest].minimum[0]++
assert.throws(()=>review(reset,m),/exact floor/)
for(const [x,y]of [[0,127],[3,128],[76,1024],[12,0],[12,8193],[4.5,12]])assert.throws(()=>shape(x,y))
for(const file of ['sim','dispatch','worker']){
  const text=read('latency/'+file+'.mjs').toString()
  assert(!/metrics\.json|pairs\.json|cuts\.json|observations\.json|predictions\.json|samples\.json|logic\.mjs/.test(text))
}
const templates=json('routes/assets/tiles')
let calls=0,instructions=0
const execute=(key,selected)=>{
  const [b,q]=key.split('-').map(Number)
  const buf=read('routes/assets/'+asset(q))
  assert.equal(templates.tiles[q].packed,hash(buf))
  const obj=JSON.parse(gunzipSync(buf))
  const input=decodeTile(obj,b,128*q)
  for(const rule of selected){
    const net=makePath(input,rule)
    const x=run(input,net),y=run(input,net)
    const numbers=[x.ns,y.ns,x.ticks,y.ticks]
    if(key in p.clocks)assert.deepEqual(numbers,p.clocks[key][rules.indexOf(rule)])
    if(key==='74-64'&&rule==='1210')assert.deepEqual(numbers,[251330,251330,510702,510702])
    if(key==='74-64'&&rule==='4211')assert.deepEqual(numbers.slice(0,2),[243537,243537])
    assert(x.entry===0&&x.exit===y.entry)
    calls+=2;instructions+=x.issues+y.issues
  }
}
const mode=process.argv[2]||'fast'
assert(['fast','boundary','transfer'].includes(mode))
if(mode==='transfer')for(const k of Object.keys(p.clocks))execute(k,rules)
else if(mode==='boundary')execute('74-64',['1210','4211'])
else{
  execute('4-1',rules)
  execute('74-3',['1210','1001'])
  execute('44-17',['1210','4211'])
}
console.log('Verified 180 exact error floors, 30 rules, six tolerances and',calls,'executions with',instructions,'warp instructions.')
