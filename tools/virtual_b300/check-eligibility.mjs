// Run from the repository root with Node.js 22.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {createHash} from 'node:crypto'
import * as l from '../../docs/virtual-b300/eligibility/logic.mjs'
import * as e from '../../docs/virtual-b300/eligibility/engine.mjs'
const root=new URL('../../docs/virtual-b300/eligibility/',import.meta.url)
const asset=(name,expected)=>{
  const bytes=read(new URL(name+'.bin',root))
  assert.equal(createHash('sha256').update(bytes).digest('hex'),expected)
  return JSON.parse(gunzipSync(bytes))
}
const p=asset('policies',l.policyHash),d=asset('device',l.deviceHash)
const machine=e.prepare(asset('steps',e.sourceDigest))
const rows=l.modelRows(p),idx=new Map(rows.map(row=>[row.id,row]))
assert.equal(idx.size,2153)
assert.deepEqual(p.ops,machine.ops)
assert.equal(Object.values(d.samples).flat().length,52703)
for(const row of rows) {
  assert.ok(l.names[row.op]&&d.samples[row.id].length)
  assert.equal(machine.launch[row.id].reduce((m,w)=>m|machine.waves[w].mask,0),row.mask)
  assert.equal(row.index.length,32768)
}
const hits=[]
for(const [mode,id,a,b,r,x,y] of [['stream',42,3684,3812,8,14092,14076],['local',43,3180,3181,15,48445,48475]]){
  const use=mode==='stream'
  const pair=l.nearestInterval(x,y,r)
  assert.equal(pair.overlap,true)
  assert.equal(pair.mid,(x+y)/2)
  assert.equal(pair.low,pair.high)
  assert.equal(l.nearestInterval(x,y,r-.5).overlap,false)
  const bound=l.sensitivity(rows,mode,a,b,r),below=l.sensitivity(rows,mode,a,b,r-.5)
  assert.equal(bound.worst,2*r);assert.equal(bound.minimum,2*r)
  assert.equal(bound.first,id);assert.equal(bound.count,0)
  assert.ok(bound.alternatives>0)
  assert.equal(below.alternatives,0)
  assert.equal(below.count,1)
  assert.equal(l.snapshot(idx.get(id),mode,a).ns,x)
  assert.equal(l.snapshot(idx.get(id),mode,b).ns,y)
  const first=e.divergence(machine,id,use,a,b)
  assert.equal(first.grant,use?2998:2505)
  const why=l.explain(machine,id,first)
  assert.equal(why.left.kind,'barrier')
  assert.equal(why.right.opcode,use?'LEA':'FMNMX')
  assert.ok(why.right.pending)
  assert.equal(first.a[7],2);assert.equal(first.b[7],1)
  assert.equal(e.divergence(machine,id,use,b,b),null)
  const visits=new Map()
  for(const row of rows) if(!visits.has(row.op))visits.set(row.op,row.id)
  for(const j of new Set([id,...visits.values()])){
    for(const q of [0,32767,a,b]){
      const t=e.launch(machine,j,use,q)
      l.validateLive(idx.get(j),mode,q,t)
      hits.push(t.events)
    }
  }
  for (const [key,g] of Object.entries(p.robust[mode])){
    const radius=Number(key), sets=[]
    assert.equal(g.minimum,g.panel.length)
    assert.equal(new Set(g.panel).size,g.panel.length)
    assert.equal(g.lostPairs+g.splitPairs,536854528)
    if (radius>=0) assert.equal(Object.entries(p.near[mode]).filter(([gap])=>+gap>2*radius).reduce((n,[,v])=>n+v,0),g.singlePolicies)
    const counts={}
    for(const [i,j,ids] of g.pairs) {
      assert.ok(i!==j&&ids.length)
      const tests=rows.filter(q=>!l.nearestInterval(l.snapshot(q,mode,i).ns,l.snapshot(q,mode,j).ns,radius).overlap).map(q=>q.id)
      assert.deepEqual(tests.sort((a,b)=>a-b),[...ids].sort((a,b)=>a-b))
      assert.equal(l.sensitivity(rows,mode,i,j,radius).count,ids.length)
      const chosen=g.panel.filter(id=>ids.includes(id))
      assert.ok(chosen.length)
      for(const id of chosen)counts[id]=(counts[id]??0)+1
      sets.push(new Set(ids))
    }
    assert.ok(g.panel.every(id=>counts[id]>0))
    if(g.method==='packing') {
      assert.equal(sets.length,g.minimum)
      assert.equal(new Set(sets.flatMap(v=>Array.from(v))).size,sets.reduce((n,v)=>n+v.size,0))
    }
  }
  for(const group of ['none','opportunity','all',...Object.keys(l.names).map(x=>'op-'+x)]){
    const vals=d.stats[group][mode]
    const subset=rows.filter(q=>group==='none'?!q.mask:group==='opportunity'?!!q.mask:group==='all'||group==='op-'+q.op)
    assert.equal(vals.count,subset.length)
    let y0=0,y1=0,lo=0,hi=0,reach=0,within=0,better=0,worse=0,tooFast=0,tooSlow=0,trial=0
    for (const row of subset){
      const t=d.samples[row.id],y=l.median(t),low=Math.min(...t),high=Math.max(...t)
      const predictions=row[mode][1],abs=predictions.map(n=>Math.abs(n-y))
      const hard=abs[0],all=abs.at(-1)
      trial+=t.length
      y0+=hard/y;y1+=all/y;lo+=Math.min(...abs)/y;hi+=Math.max(...abs)/y
      reach+=Number(predictions.some(x=>x>=low&&x<=high))
      within+=Number(Math.min(...abs)*10<=y)
      better+=Number(hard>all);worse+=Number(hard<all)
      tooFast+=Number(Math.max(...predictions)<low)
      tooSlow+=Number(Math.min(...predictions)>high)
    }
    for(const [x,y] of [[y0,vals.hard.mape],[y1,vals.allow.mape],[lo,vals.optimistic],[hi,vals.pessimistic]])assert.ok(Math.abs(x/subset.length-y)<1e-12)
    assert.deepEqual([trial,reach,within,better,worse,tooFast,tooSlow],[vals.trials,vals.possibleRange,vals.possible10,vals.better,vals.worse,vals.ahead,vals.behind])
    if(vals.envelope) {
      const loss=new Float64Array(32768)
      for(const row of subset){
        const y=l.median(d.samples[row.id]), abs=row[mode][1].map(v=>Math.abs(v-y)/y)
        for(let k=0;k<loss.length;k++)loss[k]+=abs[row.index[k]]
      }
      const expected=[Math.min(...loss),Math.max(...loss),loss[0],loss.at(-1)]
      assert.ok(expected.every((v,k)=>Math.abs(v/subset.length-vals.envelope.mape[k])<1e-12))
    }
  }
}
const html=read(new URL('index.html',root),'utf8')
assert.ok(html.includes(createHash('sha256').update(read(new URL('eligibility.zip',root))).digest('hex')))
assert.ok(!read(new URL('engine.mjs',root),'utf8').includes('device.bin'))
console.log('Checked both uncertainty thresholds, 24 panels with all witnesses, all error tables,',hits.length,'launches and',hits.reduce((x,y)=>x+y),'grants including repeated waves.')
