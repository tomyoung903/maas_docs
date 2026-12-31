// Run from the repository root. With --all, replay both policies on every shape in all four configurations.
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {open,execute} from '../../docs/virtual-b300/feed/run.mjs'
import {joined,validate,stress,separation,mape} from '../../docs/virtual-b300/feed/design.mjs'
const root='docs/virtual-b300/feed/'
const read=name=>JSON.parse(readFileSync(root+name,'utf8'))
const z=readFileSync('tools/virtual_b300/packages/archive-6052-b55108c8ec6a60d2.zip')
const load=await open(read,async(url,opt)=>{
  assert.match(url,/archive-6052-/)
  const [a,b]=opt.headers.Range.substring(6).split('-').map(Number)
  return new Response(z.subarray(a,b+1),{status:206})
})
const audit=read('audit.json'),d=joined(audit),{modes}=audit
const suite=Array.from({length:64},(_,j)=>stress(modes,j+1))
const rows=[...d.values()]
assert.equal(new Set(modes.map((_,i)=>rows.map(r=>r.ns[i]).join(' '))).size,16)
assert.equal(new Set(modes.map((_,i)=>[...rows,...suite].map(r=>r.ns[i]).join(' '))).size,20)
assert.equal(mape(rows,r=>r.ns[19]).toFixed(4),'24.3761')
assert.equal(mape(rows,r=>r.ns[10]).toFixed(4),'30.1958')
const two=[d.get(2286),suite[1]],three=[d.get(22),d.get(4587),suite[4]]
for(const [tests,q]of [[two,50],[three,150],[[...rows,...suite],150]]){
  assert.equal(separation(tests,q).pass,190)
  assert.equal(separation(tests,q).radius,q)
  assert.ok(separation(tests,q+1).pass<190)
}
assert.equal(separation(rows,0).pass,186)
assert.throws(()=>stress(modes,0))
assert.throws(()=>stress(modes,65))
await assert.rejects(load(-1))
let pairs=0,total=0,diverge=0,changed=0,most=0,max=-1
const whole=process.argv.includes('--all')
const ids=whole?[...d.keys()]:[1067,4587,22,2286]
for(const id of ids){
  const rec=d.get(id)
  const {input}=await load(id)
  for(const mode of Object.keys(rec.delta)){
    if(!whole&&id!==1067&&mode!=='stream-split')continue
    const {out,entry,around}=await execute(input,mode)
    validate(out,rec,mode,modes)
    if(rec.mark){
      const {ordinal:i,grant:g}=rec.mark
      assert.deepEqual(entry(i),[i,g[mode+'-stores'],g[mode+'-together']])
    }
    for(const [j,[m,i]] of out.bins.entries()){
      if(!m){assert.equal(i,null);continue}
      const [,a,b]=entry(i)
      assert.notDeepEqual(a,b)
      assert.equal(Math.floor(i*64/out.pair.length),j)
    }
    if(out.pair.delta){
      for(const r of out.pair.delta)assert.deepEqual(r,entry(r[0]))
      diverge++
    }
    const n=out.pair.length
    assert.equal(around(0)[0][0],0)
    assert.equal(around(n-1).at(-1)[0],n-1)
    assert.throws(()=>entry(n))
    assert.throws(()=>entry(-1))
    total+=2*n;changed+=out.changes;pairs++
    if(out.changes>most){most=out.changes;max=[id,mode,n]}
    if(pairs%40===0||!whole)console.log(new Date().toISOString(),id,mode,n,out.changes,pairs,diverge,total,changed)
  }
}
if(whole)assert.deepEqual([pairs,diverge,total,changed,most],[808,364,490538680,1573201,11099])
console.log('PASS',new Date().toISOString(),{pairs,diverge,total,changed,max,most})
