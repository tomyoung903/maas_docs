// Run with node tools/virtual_b300/check-capacity.mjs.
import {readFileSync as read} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {fit,probe,answer,laws,validate,surviving,testCases} from '../../docs/virtual-b300/capacity/law.mjs'
const base=new URL('../../docs/virtual-b300/capacity/',import.meta.url)
const data=JSON.parse(read(new URL('designs.json',base)))
const models=laws(data.controls)
assert.equal(createHash('sha256').update(read(new URL('capacity-designs.zip',base))).digest('hex'),data.designs)
validate(data,models)
const pathLengths=[0,0]
for(let i=0;i<models.length;i++){
  for(const mode of ['confirm','fixed','adaptive']){
    const path=probe(data,models,mode,i)
    const {exact,atLeast}=path.at(-1)
    assert(exact.includes(i))
    assert(exact.every(id=>atLeast.includes(id)))
    if(mode==='confirm')assert.equal(exact.includes(967),i===967)
    else assert.deepEqual(exact,[i])
    if(mode==='adaptive'){
      pathLengths[path.length-7]++
      assert.equal(path.length,[1,128].includes(models[i][5])?8:7)
    }
  }
}
assert.deepEqual(pathLengths,[324,648])
const max=probe(data,models,'confirm',967)[0].atLeast
assert.deepEqual(max,models.map((_,i)=>i).filter(i=>{
  const [b,w,,,z,q,k]=models[i]
  return b===32&&w===64&&k>=64&&(z===0||q<=128)
}))
assert.deepEqual(surviving(models,max)[6],[64,1024])
assert.deepEqual(probe(data,models,'adaptive',967).map(q=>q.reply),[32,16,8,8,10,15,15,14])
assert.equal(probe(data,models,'adaptive',967,[0])[0].exact.length,0)
assert.throws(()=>probe(data,models,'adaptive',972))
assert.throws(()=>probe(data,models,'adaptive',0,[33]))
const edges=[[64,22,6272,2,0,32],[64,22,6273,2,0,31],[65,22,6272,2,0,21],
  [1024,255,232448,1,0,0],[1,0,0,0,0,32],[1,1,0,0,128,1]]
for(const test of edges)assert.equal(fit(test.slice(0,5),1).maximum,test[5])
for(const tc of testCases)assert.equal(fit(tc.slice(0,5),tc[5]).failed.filter(Boolean).length,1)
for(const tc of [[0,0,0,0,0],[32,256,0,0,0],[1,0,232449,0,0],[1,0,0,17,1],[1,0,0,0,129],[1.5,1,1,1,1]])assert.throws(()=>fit(tc,1))
function independent(t,r,s,b,v,n){
  const w=(t+31)>>5
  const perPartition=Math.ceil(n*w/4)*Math.ceil(r/8)*256
  return n<=32&&n*w<=64&&perPartition<=16384&&n*128*Math.ceil((s+1024)/128)<=233472&&b*n<=64&&v*n<=128
}
let seed=41317
function rnd(m){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed%m}
let checks=0
for(let i=0;i<75000;i++){
  const n=1+rnd(32),t=1+rnd(1024),r=rnd(256),s=rnd(232449),b=rnd(17),v=rnd(129)
  const q=fit([t,r,s,b,v],n)
  const valid=k=>independent(t,r,s,b,v,k)
  assert.equal(q.failed.every(z=>!z),valid(n))
  assert(valid(q.maximum)&&!valid(q.maximum+1))
  assert.equal(q.failed[2],r>q.budget[2])
  assert.equal(q.failed[3],s>q.budget[3])
  assert.equal(q.failed[4],b>q.budget[4])
  assert.equal(q.failed[5],v>q.budget[5])
  assert.equal(fit([t,r,s,b,0],n).maximum,answer(models[967],[Math.ceil(t/32),r,s,b]))
  checks++
}
console.log('Checked',checks,'independent allocations, 972 adaptive paths, 972 fixed lists, 972 confirmations and',max.length,'one-sided survivors.')
