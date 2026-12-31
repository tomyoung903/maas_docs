// Run with Node 22 from the repository root. The assets are read locally.
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {gunzipSync} from 'node:zlib'
import {strict as a} from 'node:assert'
import {files,check,steps,span,calendar,sweep,floors,exceeds} from '../../docs/virtual-b300/landing/logic.mjs'
import {decodeTile,shape,asset,rules,makePath,run} from '../../docs/virtual-b300/landing/sim.mjs'
import {adjacent} from '../../docs/virtual-b300/landing/adjacent.mjs'
const source=new URL('../../docs/virtual-b300/',import.meta.url)
const f=k=>readFileSync(new URL(k,source))
const hash=b=>createHash('sha256').update(b).digest('hex')
const load=k=>JSON.parse(f(k))
const d=check(Object.fromEntries(Object.entries(files).map(([file,h])=>{
  const raw=f('landing/'+file+'.json')
  a.equal(hash(raw),h)
  return [file,JSON.parse(raw)]
})))
const meta=load('routes/assets/tiles.json')
function input(b,t){
  const q=shape(b,t),packed=f('routes/assets/'+asset(q))
  a.equal(hash(packed),meta.tiles[q].packed)
  return decodeTile(JSON.parse(gunzipSync(packed)),b,t)
}
a.deepEqual(rules,d.metrics.rules)
for(const key of ['32-64','56-64']){
  const x=d.analysis.cases[key]
  a.equal(steps(x,d[key]).length,15)
  for(const mode of ['both','atCopy','atConflict']){
    const [s,e,t]=span(x,mode)
    a(s<=t&&t<e)
    for(const p of [0,1])a(calendar(x,p).flat().some(v=>v.a<e&&v.b>s))
  }
  if(!process.argv.includes('--short')){
    const z=input(+key.split('-')[0],8192)
    const e=adjacent(z,'0000',x.changed)
    a.equal(e.first.index,x.firstDecision)
    a.deepEqual([e.first.whole,e.first.split],x.heads)
    a.equal(e.delta,x.costDiff)
    a.deepEqual(e.views.map(v=>v.finish),x.finishes)
    for(const p of [0,1]){
      a.equal(e.views[p].summary.ticks,x.views[p].ticks)
      a.equal(e.views[p].summary.issues,x.views[p].grants)
      a.equal(e.views[p].summary.locks,x.views[p].locks)
    }
  }
}
const z=input(10,128)
for(const r of rules){
  const n=makePath(z,r)
  const v=[run(z,n),run(z,n)]
  a.deepEqual(v.map(t=>t.ns),d.predictions.predictedNS['10-1'][r])
  a.deepEqual(v.map(t=>t.ticks),d.predictions.clocks['10-1'][r].slice(0,2))
}
a.throws(()=>adjacent(z,'0000',0))
a.throws(()=>adjacent(z,'0000',4294967))
a.throws(()=>input(9,128))
a.throws(()=>input(74,8193))
a.equal(floors(d.cuts).filter(v=>exceeds(v,300)).length,112)
a.equal(sweep(d.predictions,'0000',0).filter(x=>x.delta>0).length,62)
console.log('Passed two calendars, both searches, eight sweeps, twenty policies, 180 lower bounds and invalid-input checks.')
