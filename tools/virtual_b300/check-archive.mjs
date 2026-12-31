// Test the public files via browser-equivalent decompression and independent JSON outputs.
import {readFileSync as read} from 'node:fs'
import {inflateSync} from 'node:zlib'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {checked,scores,members,grouped,pct,lib,names} from '../../docs/virtual-b300/archive/numbers.mjs'
import {reader,decodeMember,sourceURL} from '../../docs/virtual-b300/archive/ranges.mjs'
import {simulator} from '../../docs/virtual-b300/archive/simulator.mjs'
import {sources} from '../../docs/virtual-b300/archive/sources.mjs'
import {preflight,localReplay} from '../../docs/virtual-b300/archive/local-input.mjs'
import {unpack} from '../../docs/virtual-b300/archive/runner.mjs'
const folder=new URL('../../docs/virtual-b300/archive/',import.meta.url)
const json=f=>JSON.parse(read(new URL(f+'.json',folder)))
const rows=checked(json('rows')),main=members(rows,'matched'),browser=members(rows,'browser')
const index=new Map(json('index').map(([i,o,t,d,h])=>{assert.deepEqual([o,t,d],[rows[i].op,rows[i].t,rows[i].d]);return [i,h]}))
const tape=json('programs')
assert.equal(index.size,6052)
assert.equal(new Set(index.values()).size,5478)
assert.equal(browser.length,index.size)
assert.equal(Object.keys(tape).length,4883)
assert.equal(main.length,5851)
assert.deepEqual([pct(scores(main).mape),pct(scores(main).median),pct(scores(main).local)],['32.83%','28.29%','38.61%'])
assert.deepEqual([scores(main).within,scores(main).early,scores(main).trials],[1047,4006,145711])
assert.deepEqual([scores(members(rows,'radix')).trials,scores(members(rows,'radix')).within],[4841,0])
const g=grouped(rows)
assert.equal(g.length,44)
assert.equal(g.toSorted((x,y)=>y.mape-x.mape)[0].op,'at_layernorm')
for(const u of jsonFromSuite()){
  assert.equal(u.lib,lib(u.op));assert.equal(u.name,names[u.op])
}
function jsonFromSuite(){return JSON.parse(read(new URL('../benchmarks/measurements.json',folder))).main}
for(const h of Object.keys(tape)){
  const plain=inflateSync(Buffer.from(tape[h],'base64'))
  assert.equal(createHash('sha256').update(plain).digest('hex'),h)
}
for(const x of browser)assert(index.has(x.id))
for(const [flavor,meta]of Object.entries(json('gap'))){
  if(typeof meta!=='object')continue
  for(const [i,j,b,a]of meta.allpairs){
    const x=rows[i],z=rows[j]
    assert(b>a)
    assert.equal(index.get(i),index.get(j))
    assert.equal(x.stream,z.stream);assert.equal(x.local,z.local)
    assert.equal(b,flavor==='ranges'?x.samples[0]:x.y)
    assert.equal(a,flavor==='ranges'?z.samples.at(-1):z.y)
    assert((b-a)*meta.r<=meta.p*(b+a))
  }
}
assert.equal(index.get(2381),index.get(436))
assert.equal(index.get(4913),index.get(436))

const positions=json('ranges'),bundle=read(new URL('./packages/'+positions.filename,import.meta.url))
const hash=x=>createHash('sha256').update(x).digest('hex')
assert.equal(hash(bundle),positions.sha256)
assert.equal(sourceURL(positions),'https://raw.githubusercontent.com/tomyoung903/maas_docs/'+positions.revision+'/tools/virtual_b300/packages/'+positions.filename)
const select=reader(positions,async(url,opts)=>{
  assert.equal(url,sourceURL(positions))
  const [,a,b]=/^bytes=(\d+)-(\d+)$/.exec(opts.headers.Range).map(Number)
  return new Response(bundle.subarray(a,b+1),{status:206})
})
const full=reader(positions,async()=>new Response(bundle,{status:200}))
const tables={}
for(const [name,z]of Object.entries(positions.parts)){
  tables[name]=await select(name)
  assert.deepEqual(await full(name),tables[name])
  await assert.rejects(()=>decodeMember(new Uint8Array(z[1]),z))
}
assert.equal(Object.keys(tables).length,29)
const load=sources(name=>name==='programs'?tape:tables[name])
const ix=json('index'),wasm=read(new URL('pipeline.wasm',folder))
const run=simulator(wasm)
const sample=new Set([0,1,10,243,436,2381,4913,6050,2422,2063,5304,...g.map(z=>rows.filter(x=>z.op===x.op).sort((a,b)=>a.stream-b.stream)[0].id)])
const seen=new Set()
for(const id of sample){
  const body=await load(ix[id]),s=await run(body)
  const x=rows[id]
  assert.equal(s.stream,x.stream);assert.equal(s.local,x.local)
  seen.add(x.op)
}
assert.equal(seen.size,44)
const h=index.get(0)
await assert.rejects(()=>unpack(tape[h],'0'.repeat(64)))
console.log('PASS',browser.length,'programs',seen.size,'browser operations',g.length,'comparisons',pct(scores(main).mape))
const kit=json('examples')
assert.equal(kit.digest,hash(read(new URL('offline-compiler.zip',folder))))
let n=0
for(const [i,s]of kit.programs.entries()){
  const x=kit.predictions[i]
  for(const binary of [null,wasm]){
    const t=await localReplay(s,binary)
    assert.equal(t.hash,x.sha256)
    for(const [k,v]of Object.entries(t.result))assert.equal(v,x.clock[k],[k,i].join('/'))
  }
  let bad=[s+s,s.replace('148','147'),s.replace('B ','A '),s.replace(/ exit /g,' alu '),s.replace('K ','K 0 '),
           s.replace(/^G /m,'G 0 '),s.replace(/^P [0-9]+/m,'P 99999999999'),s+' trailing',s.slice(0,-13)]
  for(const t of bad){assert.throws(()=>preflight(t),'invalid #'+bad.indexOf(t)+' in case '+i);n++}
}
console.log(kit.programs.length,'programs, both virtual machines, rejected',n,'bad imports')
