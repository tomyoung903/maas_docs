// Run with Node. All certificate comparisons use integers, including strict inequalities.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {records,all,verify,essential,classify,modes,index,ok,ratio} from './engine.mjs'
const read=name=>{
  const b=readFileSync(new URL('./'+name+'.json',import.meta.url))
  if(name==='board')assert.equal(createHash('sha256').update(b).digest('hex'),'5bab9e0a5d0a37e0e9c95530a8baf9e25008681a44421d15f891b63c12287cd7')
  return JSON.parse(b)
}
const data=records(read('board')),ess=read('essential')
assert.equal(data.reduce((s,r)=>s+r.trials.length,0),1634)
const expect={free:[126,7874,1],direct:[26,96,229],common:[109,1773,4113],input:[109,4749,1137],flex:[126,7492,383]}
let count=0
const scores={}
for(const mode of Object.keys(modes)){
  const table=read(mode),test=ess.cases[mode],s=classify(table,32)
  assert.deepEqual([s.ready,s.compatible,s.conflict],expect[mode])
  const head=essential(data,mode,test)
  console.log(mode,'positions',test.rows.length,'full',ratio([head.n,head.d]))
  let p=0
  for(const i of all)for(let j=i;j<126;j++){
    assert.equal(index(j,i),p)
    const ids=i===j?[i]:[i,j]
    const result=verify(data,mode,ids,table[p])
    for(const k of ids){
      const [n,d]=table[index(k,k)][3].map(BigInt)
      assert.ok(result.n*d>=n*result.d)
    }
    assert.ok(result.n*head.d<=head.n*result.d)
    p++;count++
  }
  assert.equal(p,8001)
  if(mode==='free'){
    assert.deepEqual(s.pair,[45,54])
    assert.equal(classify(table,0).compatible,7872)
    assert.equal(classify(table,44).conflict,1)
    assert.equal(classify(table,45).conflict,0)
  }
  scores[mode]=table.map(r=>r[3].map(BigInt))
  for(const change of [c=>c[3][0]++,c=>c[0][0][1]++,c=>c[2]++,c=>c[1].splice(0,1)]){
    const c=structuredClone(table[index(45,54)])
    change(c);assert.throws(()=>verify(data,mode,[45,54],c))
  }
  const m=structuredClone(test);m.rows.pop()
  assert.throws(()=>essential(data,mode,m))
}
for(const [a,b]of [['direct','common'],['common','input'],['common','flex'],['input','free'],['flex','free']]){
  for(let i=0;i<8001;i++){
    const [x,y]=scores[a][i],[u,v]=scores[b][i]
    assert.ok(x*v>=u*y)
  }
}
const subsets=new Set()
for(const {ids,cert} of ess.power){
  assert.ok(ids.every(i=>[14,38,54,76].includes(i)))
  subsets.add(ids.slice().sort().join(','))
  verify(data,'free',ids,cert)
  assert.equal(ok(cert,32),!(ids.includes(14)&&ids.includes(54)&&ids.length>=3))
}
assert.equal(subsets.size,15)
console.log('All exact singles and pairs',count,'four-input subsets',subsets.size)
