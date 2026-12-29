import assert from "node:assert/strict"
import {readFileSync} from "node:fs"
import {bound,summary,unpaid,worst,intervals} from "../../docs/virtual-b300/schedule.mjs"
import {validate,proposals} from "../../docs/virtual-b300/schedule-machine.mjs"
const read=name=>readFileSync(new URL("../../docs/virtual-b300/"+name,import.meta.url))
const json=name=>JSON.parse(read(name+".json"))
const program=json("schedule-program"),results=json("schedule-results"),raw=read("schedule-table.bin")
const {samples,grid,proof}=results
assert.equal(samples.length,31)
assert.equal(grid.length,95)
assert.equal(grid.filter(([,n,p,m,f])=>Math.max(p,m)>f).length,81)
assert.equal(grid.filter(([,n,p,m,f,g])=>Math.max(p,m)>g).length,95)
assert.deepEqual(grid.filter(x=>x[6]===46).map(x=>x[1]),[736])
assert.equal(Math.min(...grid.map(x=>x[6])),46)
const other=json("duels-results").pairs
for(const [j,row]of grid.entries()){
  const [key,t,p,m,f,g,k]=row,x=other[j]
  assert.equal(x.family,key)
  assert.equal(t,x.t)
  assert.equal(x.b.flow_stream,Math.ceil(f*1000/2032))
  assert.equal(g,key==="swiglu"?bound(t).ticks:f)
  assert.equal(k,Math.max(p,m)-g)
  assert.equal(p,Math.ceil(t/148)*(key==="swiglu"?988:key==="rope"?2300:t===224?1084:758))
  assert.equal(m,Math.ceil(t*(key==="swiglu"?24576:key==="rope"?41472:32768)*2032/7672320))
}
let granted=0,clocks=0,replacements=0,measured=0,count=0,faster=0,all=0,mid=0,below=0
for(const s of samples){
  const t=s.t,z=bound(t)
  const x=validate(program,raw,t)
  assert.deepEqual([x.end,x.reused],proof[t])
  granted+=x.issued;replacements+=x.reused;clocks+=x.end
  const ref=other.find(q=>q.t===t&&q.family==="swiglu")
  for(const key of ["A","B"])assert.deepEqual(s[key].map(v=>v[5]),ref.samples[key])
  assert.deepEqual(s.order,ref.samples.first)
  const {same,other:otherTrials}=intervals(s)
  const a=[...same,...otherTrials]
  assert.equal(a.length,s.order.filter(n=>n===0).length)
  for(let j=0;j<6;j++){
    const q=summary(s,j)
    assert(Math.abs(worst(q.best,q.lo,q.hi)-q.error)<1e-10)
    for(const p of [q.best,q.lo,q.hi,Math.round(q.best),q.lo*.9,q.hi*1.1]){
      const m=Math.max(...a.map(v=>Math.abs(p-v[j])/v[j]))
      assert(Math.abs(worst(p,q.lo,q.hi)-m)<1e-10&&m+1e-10>=q.error)
    }
    count++
  }
  const u=unpaid(s),v=unpaid(s,true)
  assert.equal(u.below,s.B.filter(q=>q[5]*7672320<z.bytes*1000).length)
  assert.equal(v.below,s.B.filter(q=>(q[5]+111)*9000<z.bytes).length)
  assert.equal(u.median,ref.B)
  faster+=u.below
  all+=Number(u.below===41)
  mid+=Number(u.below>20)
  below+=Number(u.median*2032<z.ticks*1000)
  measured+=s.B.length*12
  if(t===2832){
    const q=summary(s,0)
    assert.deepEqual(q.a,{n:12,lo:6944,hi:7168,med:7056})
    assert.deepEqual(q.b,{n:10,lo:11137,hi:11552,med:11248.5})
    assert.equal(q.error,72/289)
    assert.equal(u.remaining,12885443);assert.equal(v.remaining,2072232)
  }
}
assert.deepEqual([granted,replacements,clocks,measured,count,faster,all,mid,below],[167455488,65647,642852,15252,186,444,9,11,12])
// Hostile schedule files must not be accepted as evidence.
assert.throws(()=>proposals(program,raw.subarray(0,500),304))
const start=program.entries[304][0]
for(const [index,value]of [[1,0],[2,0],[0,1],[3,1]]){
  const corrupt=Buffer.from(raw)
  corrupt[start+index]=value
  assert.throws(()=>validate(program,corrupt,304))
}
const mixed=structuredClone(program)
mixed.code[0][4]=(mixed.code[0][4]&~15)|15
assert.throws(()=>validate(mixed,raw,304))
console.log("Checked",granted,"individual grants,",count,"replay selections and",measured,"activity durations.")
