// Run against a freshly produced Lean reference, never against model timings.
import fs from 'node:fs'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
import {input,typed,compiled,issue,boundary} from '../../docs/virtual-b300/warp.mjs'
const load=n=>fs.readFileSync(resolve(process.argv[2],n),'utf8').trim().split('\n')
const data=JSON.parse(fs.readFileSync(new URL('../../docs/virtual-b300/instructions.json',import.meta.url)))
const all={},idx={},numbers=s=>s?s.split(',').map(Number):[]
let v=0,states=0,schedule=0,extra=0
for(const [name,{isa,sass}] of Object.entries(data)){
  const k=+name.split('_')[2],xy=input(k)
  const I=typed(isa,xy),S=compiled(sass,xy)
  all[name]={I,S};idx[name]={I:0,S:0}
  assert.deepEqual(I.at(-1).out,S.at(-1).out)
  for(let j=0;j<12;j++){
    xy.A[j%2][j%k]=((2**32-1)*j)>>>0
    xy.B[j%k][j%32]=j*99181
    assert.deepEqual(typed(isa,xy).at(-1).out,compiled(sass,xy).at(-1).out)
    extra++
  }
}
for(const line of load('web.txt')){
  const [type,name,...d]=line.split('|')
  const i=idx[name][type]++,frame=all[name][type][i],pos=name+' '+i
  if(type==='I'){
    assert.equal(data[name].isa[i],d[0])
    assert.deepEqual(frame.value,numbers(d[1]),pos)
    v+=32
  }else{
    assert.equal(type,'S')
    assert.deepEqual(frame.read,numbers(d[0]),pos)
    assert.deepEqual(frame.write,numbers(d[1]),pos)
    assert.deepEqual([frame.rd,frame.wr,frame.loads,frame.macs,frame.swaps],d.slice(2).map(Number),pos)
  }
  states++
}
for(const [name,{I,S}]of Object.entries(all))assert.deepEqual(idx[name],{I:I.length,S:S.length})
for(const line of load('delays.csv').slice(1)){
  const [name,k,L,M]=line.split(',')
  for(const [col,which]of [[L,0],[M,1]]){
    const expr=col.split(';').map(t=>t.slice(0,-1).split('+').map(Number))
    for(const value of [...Array(129).keys(),1024,1000000]){
      const a=issue(all[name].S,which?0:value,which?value:0).t
      assert.equal(a,Math.max(...expr.map(([n,m])=>n+m*value)),name+' at '+value)
      schedule++
    }
  }
}
assert.equal(states,4408)
assert.equal(schedule,4716)
const obj=JSON.parse(fs.readFileSync(new URL('../../docs/virtual-b300/comparisons.json',import.meta.url)))
assert.equal(obj.length,60)
assert.equal(obj.filter(q=>q[3]>1.03*q[4]).length,48)
assert.equal(obj.filter(q=>q[4]>1.03*q[3]).length,0)
assert.equal(obj.filter(q=>Math.max(q[4],q[5])>1.03*Math.min(q[4],q[5])).length,2)
console.log({programs:Object.keys(all).length,states,laneValues:v,stress:extra,delayChecks:schedule})

const planes={kept:[],twice:[]},edges={}
let pairs=0
for(const line of load('planes.csv')){
  const [name,a,b,c]=line.split(',')
  if(name==='edge'){
    assert.equal(boundary(+a),+b)
    edges[a]=+b
  }else planes[name].push([+a,+b,+c])
}
assert.equal(planes.kept.length,25)
assert.equal(planes.twice.length,29)
assert.equal(Object.keys(edges).length,52)
for(const s of Object.keys(edges)){
  const L=+s,theta=edges[L]
  for(const M of new Set([...Array(49).keys(),theta-1,theta,theta+1,1000000])){
    const [k,r]=['kept','twice'].map((key,i)=>{
      const t=issue(all[i?'warp_reload_8':'warp_reuse_8'].S,L,M).t
      assert.equal(t,Math.max(...planes[key].map(([a,b,c])=>a+b*L+c*M)),key+' at '+L+','+M)
      return t
    })
    assert.equal(Math.sign(r-k),Math.sign(theta-M))
    pairs++
  }
}
console.log({pairs,scoreboards:2*pairs,scheduleTests:schedule+2*pairs})
