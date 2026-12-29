import {solve} from "../../docs/virtual-b300/four.mjs"
import assert from "node:assert/strict"
const x=[0,2,5,8],y=[1,3,7,10]
const expected={
  now:[23,[9,11,14,17],[12,16,19,22]],
  switch:[21,[9,11,15,18],[12,14,17,20]],
  hold:[21,[10,12,15,18],[11,13,17,20]],
  wave:[22,x.map(t=>t+11),y.map(t=>t+11)]
}
for(const [k,[ticks,z,w]] of Object.entries(expected)){
  const s=solve(k)
  assert.equal(s.ticks,ticks)
  assert.deepEqual(s.path,[x,y,z,w])
  assert.deepEqual(s.begins,k==="wave"?[0,0,11,11]:[0,0,9,11])
  console.log(k,ticks)
}
// Independent search over legal single-block schedules. A port mask marks
// all four occupied memory ticks. Include arbitrary gaps and delayed exits.
function possible(t,bad){
  let jobs=[]
  for(let a=0;a<=t-9;a++)for(let b=a+2;b<=t-7;b++)
    for(let c=b+3;c<=t-4;c++)for(let e=c+3;e<t;e++){
      const mask=(1<<a)|(1<<b)|(3<<c)
      jobs.push({a,b,c,e,mask})
    }
  const groups=new Map()
  function candidates(lo,prior){
    const key=lo*32+prior
    if(!groups.has(key))groups.set(key,jobs.filter(j=>j.a>=lo&&(!prior||j.b>prior&&!(j.mask&(3<<prior)))))
    return groups.get(key)
  }
  function loop(chosen,used){
    if(chosen.length===4)return true
    let start=chosen.length?chosen.at(-1).a+1:0
    if(chosen.length>=2){
      const ends=chosen.map(x=>x.e).sort((a,b)=>b-a)
      start=Math.max(start,1+ends[1])
    }
    if(start>t-9)return false
    const prior=chosen.length===3&&bad?chosen[2].c:0
    for(const j of candidates(start,prior)){
      if(used&j.mask)continue
      if(loop([...chosen,j],used|j.mask))return true
    }
    return false
  }
  return loop([],0)
}
for(const [n,b] of [[20,false],[21,false],[22,true],[23,true]]){
  assert.equal(possible(n,b),n>=(b?23:21));console.log("feasibility",n,b)
}
