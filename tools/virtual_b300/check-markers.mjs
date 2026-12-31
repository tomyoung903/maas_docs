// Recompute all published capacities, marker bounds and surviving model sets.
import {readFileSync as read} from 'node:fs'
import assert from 'node:assert/strict'
import {auditMarkers,witness} from '../../docs/virtual-b300/capacity/markers.mjs'
const base=new URL('../../docs/virtual-b300/capacity/',import.meta.url)
const get=k=>JSON.parse(read(new URL(k+'.json',base)))
const d=get('designs'),s=get('samples')
const check=auditMarkers(d,s)
console.log(check)
assert(check.runs===Object.keys(s.boards).length*442)
let bad=0,duos=0
for(const [board,records]of Object.entries(s.boards)){
  for(const [plan,q]of Object.entries(records)){
    let done=0
    const trials={low:0,hit:0,excess:0,missing:0,driver:0}
    for(const [i,v]of q.rows.entries()){
      if(v.goal===v.driver)trials.driver++
      if(!v.best){trials.missing++;continue}
      trials[v.top[2]===v.goal?'hit':v.top[2]<v.goal?'low':'excess']++
      for(const change of [v=>v.best[1]++,v=>v.best[2]++,v=>v.best[4]--,v=>v.best[3]++,
        v=>v.best[6]=v.best[5],v=>v.best[7]=v.best[8],v=>v.radius[0]++,v=>v.radius[1]++,
        v=>v.best[9][0][0]=v.grid,v=>v.best[9][0][1]++,v=>v.best[9][0][2]++,
        v=>v.best[9][0][3]=v.best[5]+1,v=>v.best[9][0][4]=v.best[6]-1,
        v=>v.best[9][0][5]=v.best[7]+1,v=>v.best[9][0][6]=v.best[8]-1]){
        const z=structuredClone(v);change(z)
        assert.throws(()=>witness(z,i,q.cases))
        bad++
      }
      if(v.best[4]>1){
        const z=structuredClone(v)
        z.best[9][1][0]=z.best[9][0][0]
        assert.throws(()=>witness(z,i,q.cases));bad++;duos++
      }
      done++
    }
    console.log(board,plan,done,trials)
  }
}
for(const change of [
  z=>z.confirm.models.markerModels['1'].lower.push(972),
  z=>z.confirm.adaptive.path[0][1]++,
  z=>z.allocation.started=z.allocation.sealed,
  z=>z.allocation.rows[0].tries++,
  z=>z.confirm.outputs++,
  z=>z.allocation.cases++,
  z=>z.confirm.matches.excluded=1000]){
  const obj=structuredClone(s)
  change(Object.values(obj.boards)[0])
  assert.throws(()=>auditMarkers(d,obj));bad++
}
assert(duos>0&&bad>=15*check.descriptors/2)
console.log('Rejected',bad,'corruptions')
