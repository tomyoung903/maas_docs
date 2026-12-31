import {readFileSync as read} from 'node:fs'
import assert from 'node:assert/strict'
import {audit,combined,admitted,band,price,active,responses} from '../../docs/virtual-b300/progress/rules.mjs'
const base=new URL('../../docs/virtual-b300/',import.meta.url)
const load=p=>JSON.parse(read(new URL(p,base)))
const d=load('capacity/designs.json')
const names=process.argv[2]||'AB'
assert(['A','B','AB'].includes(names))
const get=id=>load('progress/Fill'+id+'.json')
let rejected=0
const list=[...names].map(name=>{
  const z=get(name),info=audit(d,z)
  for(const change of [
    p=>p.profiles.pop(),p=>p.starts.pop(),p=>p.starts[11][1][0][1]++,p=>p.profiles[22][2]=10000,
    p=>p.profiles[14][9]++,p=>p.profiles[188][10]++,p=>p.profiles[6][6]++,p=>p.starts[0][0]++,
    p=>p.profiles[0][4][0]++,p=>p.starts[2][4]=149,p=>p.starts[220][1][1][0]++,
    p=>p.profiles[0][3]=4,p=>p.profiles[0][0]='wrong',p=>p.limits[85][1]++,p=>p.first[0]++,p=>p.triple[2][0]++
  ]){
    const bad=structuredClone(z)
    change(bad);assert.throws(()=>audit(d,bad));rejected++
  }
  for(const r of info.rows){
    const a=r.bins.flatMap(([v,n])=>Array(n).fill(v))
    a.push(r.y)
    const n=a.length-1
    let head=0
    for(let j=1;j<n;j++)head=Math.max(head,Math.min(r.e,a[j])-a[j-1])
    for(const i of active){
      const c=148*responses(i,r.x)
      const extra=c>n?Math.min(a[n],r.e)-a[n-1]:0
      assert.equal(price(i,r),Math.max(head,extra))
    }
  }
  return info
})
if(names==='AB')list.push(combined(list,get(names)))
for(const i of list){
  assert.equal(admitted(i,0).length,0)
  for(const t of i.thresholds){
    assert.equal(admitted(i,t.delay).length,t.total)
    assert.equal(admitted(i,t.delay-1).length,t.total-t.ids.length)
  }
  assert.throws(()=>admitted(i,-1))
  assert.throws(()=>admitted(i,1.5))
  const base=band(i,0),a=i.first.delay,b=i.other.delay
  for(let q=0;q<=512;q++){
    const safe=band(i,q)
    let n=0
    for(let d=a;d<b;d++){
      const cert=a+2*q<=d&&d+2*q<b
      assert.equal(cert,d>=safe.low&&d<=safe.high)
      n+=Number(cert)
    }
    assert.equal(safe.width,n)
    assert.equal(n>0,q<=base.limit)
  }
  assert.throws(()=>band(i,-1));assert.throws(()=>band(i,.2));assert.throws(()=>band(i,1e9+1))
  console.log(band(i,base.limit))
  console.log(i.rows.length,'launches',i.thresholds.map(r=>[r.delay,r.total]),i.first.i,i.other.i)
}
console.log('Corruptions rejected',rejected)
