import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
const root=resolve(process.argv[2]??'.')
const read=p=>JSON.parse(readFileSync(resolve(root,p),'utf8'))
const {simulate,capacities,L2,relief}=await import(pathToFileURL(resolve(root,'panels.mjs')))
const programs=read('programs.json')
const targets=read(process.argv[3]||'targets.json')
const scores=read(process.argv[4]||'capacity.json')
const pred=read('predicted.json')
const groups=capacities(programs.placement)
assert.deepEqual(groups,[2,2,2,10,18,18,18,18,20,20,20])
let moved=0,cut=0,grants=0,onlyA=0,onlyB=0,extra=0,k=0,steps=0,shadow=0,act=0
for(const [i,x] of programs.inputs.entries()){
  assert.equal(i,x.id)
  for(const [j,[sizes,limit]]of [[[148],Infinity],[groups,Infinity],[groups,L2]].entries()){
    const result=simulate(x.args,sizes,limit)
    const {tracks,...v}=result
    const known=targets[i*3+j]
    try{assert.deepEqual(v,known)}catch(e){console.error('row',i,j,x);throw e}
    const seen=new Set()
    for(let w=0;w<tracks.length;w++){
      let last=0
      for(const [task,start,end] of tracks[w]){
        assert(!seen.has(task)&&task>=0&&task<v.tasks)
        assert(start===last&&end>start)
        last=end;seen.add(task)
      }
    }
    assert.equal(seen.size,v.tasks)
    steps+=v.actions
    k++
  }
  const [flat,slots,finite]=targets.slice(3*i,3*i+3)
  if(i<546){
    const p=scores.rows[i]
    assert.equal(p.key,x.key)
    assert.equal(p.finite,finite.ns)
    assert.equal(p.cold,flat.ns)
    assert.equal(p.slots,slots.ns)
    const y=p.samples.toSorted((a,b)=>a-b)
    assert.equal(p.lo,y[0]);assert.equal(p.hi,y.at(-1));assert.equal(p.y,y[y.length>>1])
    assert.equal(p.passes,y.length)
    const u=relief(x.args,p.hi)
    assert.equal(u.a,p.a);assert.equal(u.b,p.b);assert.equal(u.grant,p.limit)
    grants+=+(u.sum>0);onlyA+=+(u.left>0);onlyB+=+(u.right>0)
    for(const rate of [7672.32,8192,10000,16384]) for(const slack of [0,1000,10000,20000]){
      const v=relief(x.args,p.hi,rate,slack)
      assert.equal(v.grant,Number(BigInt(Math.round(rate*100))*BigInt(p.hi+slack)/100n))
      assert.equal(v.sum,Math.max(0,p.a+p.b-v.grant))
    }
    const q=simulate(x.args,groups,p.minimum-1)
    const r=simulate(x.args,groups,p.minimum)
    assert.equal(q.hbm,p.belowBytes)
    assert.equal(q.ticks,p.below)
    assert.equal(r.hbm,p.volume)
    assert.equal(r.ticks,p.ticks)
    assert(q.extra>0&&r.extra===0)
    shadow+=+(q.ticks===r.ticks)
    moved+=+(p.actual!==p.workers)
    act+=p.samples.length
    if(i%50===0){
      const empty=simulate(x.args,groups,0)
      assert.equal(empty.hbm,empty.requested)
      assert.equal(empty.hits,0)
    }
  }else{
    const p=pred.width[i-546]
    assert.equal(p.key,x.key)
    assert.deepEqual([flat.ns,slots.ns,finite.ns],[p.ns.cold,p.ns.slots,p.ns.finite])
    assert.equal(p.extra,finite.extra)
    extra+=+(finite.extra>0)
    cut+=+(finite.ticks<slots.ticks)
  }
  if((i+1)%100===0) console.log(i+1,'programs checked')
}
assert.deepEqual([k,act,moved,grants,onlyA,onlyB,shadow,extra,cut],[2205,13326,114,301,22,0,324,91,3])
console.log('Verified all 37 output fields per run, worker counts and coverage and 1092 boundary runs.',{k,steps,act,moved,grants,onlyA,onlyB,shadow,extra,cut})
