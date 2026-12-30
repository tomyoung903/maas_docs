// Test all schedules before reading any benchmark observations.
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {engine} from '../../docs/virtual-b300/matrix-clock.mjs'
import {cooperative} from '../../docs/virtual-b300/cooperative.mjs'
import {ring} from '../../docs/virtual-b300/ring.mjs?v=82'
const bytes=k=>fs.readFileSync(new URL('../../docs/virtual-b300/'+k,import.meta.url))
const target=JSON.parse(fs.readFileSync(new URL('./matrix-schedules.json',import.meta.url)))
const C=await engine(bytes('cooperative.wasm'))
const detail=process.argv.includes('--detail')
let count=0,schedules=0
for(const alt of [false,true]){
  const a=JSON.parse(bytes(alt?'matrix-alt.json':'matrix-code.json'))
  assert.equal(a.length,6)
  for(const [k,p] of a.entries())for(const [policy,want]of Object.entries(target[k])){
    const mode=policy==='resident'?'local':policy
    let clock,claims=[]
    if(p.cluster[0]===1){
      clock=ring(p,mode!=='local',true,null,alt?[p.grid[0]-1,p.grid[1]-1,0]:[0,0,0],mode==='cold')
    }else if(!detail)clock=C.simulate(p,mode)
    else{
      let batch=[],at=0,grants=0
      C.start(p,mode)
      const js=cooperative(p,mode,true,grant=>{
        if(grant[4]&&p.program[grant[2]][0]==='Cnext')claims.push([grant[0],grant[7]])
        if(at===batch.length){batch=C.take();at=0}
        if(!batch.length)throw Error('Missing grant')
        for(let j=0;j<12;j++){
          if(batch[at+j]!==grant[j])assert.deepEqual([...batch.subarray(at,at+12)],grant.slice(0,12),'different grant '+grants)
        }
        at+=12;grants++
      })
      assert.equal(batch.length,at)
      assert.equal(C.take().length,0)
      clock=C.result(p)
      assert.equal(grants,clock.issues)
      assert.deepEqual(clock.workers,js.workers)
      assert.deepEqual(clock.summary,js.summary)
      count+=grants
    }
    if(clock.tiles>clock.grid){
      const proof=bytes('Ticket.lean').toString()
      const ticks=JSON.parse(proof.match(/def streamRequests : List Nat := (\[[\d,]+\])/)[1])
      const expected=mode==='local'?Array(74).fill(904):ticks
      assert(proof.includes('localRequests : List Nat := List.replicate 74 904'))
      const first=[]
      const tickets=clock.claims||claims
      for(const [i,t]of tickets)first[i]??=t
      assert.deepEqual(first,expected)
      assert.equal(tickets.length,80)
      assert.equal(new Set(tickets.slice(0,74).map(v=>v[0])).size,74)
    }
    assert.deepEqual(clock.summary,want)
    console.log(k,mode,alt?'relocated':'default',clock.issues,clock.ns)
    schedules++
  }
}
assert.equal(schedules,34)
console.log('Lean schedules',schedules,'individual cooperative grants',count)
