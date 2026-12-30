// Run with Node 22+ and Python 3. No device or npm packages are required.
// node tools/virtual_b300/check_packing.mjs                # replay all
// node tools/virtual_b300/check_packing.mjs 0 5            # shard 0 of 5
// node tools/virtual_b300/check_packing.mjs --sample       # smallest schedule
// --reuse <dir> checks previously executed trials with matching engine identities.
import fs from 'node:fs'
import {createHash} from 'node:crypto'
import {execFileSync} from 'node:child_process'
import {strict as assert} from 'node:assert'
import {fileURLToPath} from 'node:url'
import {join} from 'node:path'
import {machine,variants,policies,tags,render} from '../../docs/virtual-b300/packing-machine.mjs'
import {decisions,distribution} from '../../docs/virtual-b300/packing-data.mjs'
const dir=fileURLToPath(new URL('../../docs/virtual-b300/',import.meta.url))
const read=f=>fs.readFileSync(join(dir,f)),load=f=>JSON.parse(read(f))
const sha=x=>createHash('sha256').update(x).digest('hex')
const args=process.argv.slice(2),reuse=args[0]==='--reuse'?args[1]:null
if(reuse)args.splice(0,2)
const small=args[0]==='--sample'
const [index,count]=small?[0,1]:args.length?args.map(Number):[0,1]
assert(Number.isInteger(index)&&Number.isInteger(count)&&index>=0&&index<count&&count<=381)
function archive(k){
  const prog='import sys,zipfile;sys.stdout.buffer.write(zipfile.ZipFile(sys.argv[1]).read(sys.argv[2]))'
  return execFileSync('python3',['-BS','-c',prog,join(dir,'packing-replay.zip'),k])
}
const model=load('packing-code.json'),plans=load('packing-schedules.json')
const binary=read('cooperative.wasm')
const id=['cooperative.wasm','matrix-clock.mjs','packing-machine.mjs','ring.mjs','radix.mjs','chip.mjs','packing-code.json'].map(f=>{
  const x=read(f)
  assert.deepEqual(archive('fast/'+f),x,f)
  return sha(f==='packing-machine.mjs'?String(x).replace('matrix-clock.mjs?v=fp8init','matrix-clock.mjs'):x)
})
const blob=archive('proof/packing-digests.json')
assert.equal(sha(blob),'4909b83980d00643d78eb3540b11507df44c64f2184668fd8bb23340b363f763')
const refs=JSON.parse(blob)
const sources=JSON.parse(archive('operands.json'))
assert.equal(refs.length,381)
assert.equal(sources.length,1524)
assert.equal(Object.keys(plans).length,32)
for(const [m,t,h] of sources)assert.equal(sha(render(model,m,t).src),h)
const expected=new Set()
for(const [size,rows]of Object.entries(plans)){
  const m=Number(size)
  for(const k of policies){
    const row=rows[k]
    assert.deepEqual(tags(m),row.code)
    const {n,left,right}=decisions(m,row)
    for(const q of [left,right]){
      const {counts}=distribution(q,n)
      assert.equal(counts.reduce((a,b)=>a+b),n)
      assert(counts.every(v=>v>0))
    }
    for(const t of tags(m))for(const c of t===52?[33,37]:[37])expected.add([t,m,k,c].join('-'))
  }
}
const sim=await machine(model,binary)
const key=({t,m,k,cap})=>[t,m,k,cap].join('-')
assert.deepEqual(new Set(refs.map(key)),expected)
const stats={programs:0,grants:0,claims:0,paired:0,changedTraces:0,changedTicks:0}
for(const [i,r]of refs.entries()){
  if(i%count!==index||small&&r.m!==224)continue
  const {m,t,k,cap}=r,row=plans[m][k],j=row.code.indexOf(t),u=variants[j]
  function run(legacy){
    const f=key(r)+'-'+Number(legacy)+'.json'
    if(reuse){
      const x=JSON.parse(fs.readFileSync(join(reuse,f)))
      assert.deepEqual(x.id,id)
      assert.deepEqual(x.q,{m,t,u,k,cap,legacy})
      return x
    }
    const h=createHash('sha256')
    const ans=sim.launch(m,u,k,cap,legacy,null,b=>h.update(b))
    return {ans,trace:h.digest('hex')}
  }
  const {ans:a,trace}=run(true)
  assert.deepEqual([trace,a.tag,a.grants,a.ticks,a.ns],[r.sha,t,r.events,r.ticks,r.ns],key(r))
  assert.deepEqual([a.ns,a.ticks],cap===33?[row.limited,row.limitedTicks]:[row.ns[j],row.ticks[j]])
  if(t===52)assert.deepEqual(a.claims,cap===33?row.packed:row.base,key(r))
  stats.programs++
  stats.claims+=a.claims.length
  stats.grants+=a.grants
  if(t===24){
    const b=run(false)
    stats.paired++
    stats.changedTraces+=Number(b.trace!==trace)
    stats.changedTicks+=Number(b.ans.ticks!==a.ticks)
    assert.equal(b.ans.ns,a.ns,key(r))
    assert.equal(b.ans.ticks,a.ticks,key(r))
    assert.notEqual(b.trace,trace,key(r))
  }
}
if(!small&&count===1){
  assert.equal(stats.grants,1588548457)
  assert.equal(stats.paired,96)
}
console.log(reuse?'Checked saved executions':'Simulated',JSON.stringify(stats))
