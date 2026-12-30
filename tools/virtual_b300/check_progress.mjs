import {strict as assert} from 'node:assert'
import {graph,execute,admit} from '../../docs/virtual-b300/progress.mjs'
import fs from 'node:fs'
const x=JSON.parse(fs.readFileSync(new URL('../../docs/virtual-b300/progress-cluster.json',import.meta.url)))
let checks=0,events=0
for(const p of x.rows){
  for(let d=-1;d<p.k;d++){
    const g=graph(p,d)
    const baseline=execute(g)
    const goal=d<0?0:p.k===2?570:d===3?470:538
    assert.equal(baseline.missing,goal)
    const hashes=new Set()
    for(let i=0;i<100;i++){
      const q=execute(g,i===0?'fifo':i===1?'lifo':'random',i)
      assert.deepEqual(q.stuck,baseline.stuck)
      hashes.add(q.hash);checks++;events+=p.events
    }
    assert(hashes.size>=96)
    console.log(p.k,d,baseline.moves,baseline.missing,hashes.size)
  }
}
console.log('Schedules',checks,'event checks',events)
let total=0
// Independent enumeration. Retire on completion, or keep the complete
// group resident and admit others first whenever there is capacity.
for(const k of [1,2,3,4,5,6,7,8]){
  for(let m=1;m<=5;m++)for(let c=0;c<=m*k;c++){
    const done=new Set(),end=new Set()
    function visit(s){
      const id=s.join(',');if(done.has(id))return
      done.add(id)
      const free=c-s.reduce((x,y)=>x+y,0)
      let moved=false
      for(let i=0;i<s.length;i++)if(!i||s[i-1]!==s[i]){
        const t=s.slice()
        if(t[i]===k)t.splice(i,1)
        else if(free>0)t[i]++
        else continue
        moved=true;visit(t.sort((a,b)=>a-b))
      }
      if(!moved)end.add(s.length===0)
    }
    visit(Array(m).fill(0))
    assert.equal(end.has(true),admit(m,k,c,false).finish===m)
    assert.equal(end.has(false),admit(m,k,c,true).finish!==m)
    total+=done.size
  }
}
console.log('Checked',total,'admission states')
for(const m of [32,64])for(const k of [2,4])for(let c=0;c<=m*k;c++)for(let split of [false,true])admit(m,k,c,split)
