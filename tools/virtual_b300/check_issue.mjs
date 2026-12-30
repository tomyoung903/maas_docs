// Counterexamples and independent exact checks for the interactive projection.
import {grants,limits} from '../../docs/virtual-b300/issue-clock.mjs'
import {strict as assert} from 'node:assert'
import {readFileSync} from 'node:fs'
const probe=JSON.parse(readFileSync(new URL('../../docs/virtual-b300/pair-probe.json',import.meta.url)))
for(let n=1;n<=512;n++){
  for(const owners of [1,2]){
    for(const d of [1,2]){
      const {finish,issued}=grants(n,owners,d)
      const want=owners===1?2*n:d===1?2*n+2:4*n-1
      assert.equal(finish,want)
      const ref=probe.expected.find(x=>x.warps===owners*4&&x.n===n)
      if(ref)assert.equal(ref[d===1?'one':'two'],want)
      const last=Array(owners).fill(-1),prev=last.slice(),ws=new Set()
      let next=0,reserved=0
      for(const [i,e]of issued.entries()){
        assert(e.t>=next&&e.id<owners)
        next=e.t+1
        if(e.op==='open'){
          assert(!ws.has(e.id)&&e.t===i)
          ws.add(e.id)
        }else if(e.op==='mul'){
          assert(ws.has(e.id))
          assert(e.t>=reserved)
          assert.equal(e.pc,last[e.id]+1)
          if(last[e.id]>=0)assert(e.t>=prev[e.id]+2)
          reserved=e.t+d
          last[e.id]=e.pc
          prev[e.id]=e.t
        }else{
          assert.equal(last[e.id],n-1)
          assert.equal(i,issued.length-1)
          assert.equal(e.t,finish)
        }
      }
    }
  }
}
for(let r=0;r<=192;r++){
  const a=limits(1,r),b=limits(2,r)
  assert.equal(a.intersection,4*r+1)
  assert.equal(b.intersection,Math.max(0,4*r-511))
  assert.equal(b.bands[0].hi,512+2*r)
  assert.equal(b.bands[1].lo,1024-2*r)
}
console.log('2048 schedules and 386 tolerance intervals passed')
