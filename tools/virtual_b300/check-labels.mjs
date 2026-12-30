import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {verifyLabels,comparePooled,status,keys} from '../../docs/virtual-b300/warps/label-engine.mjs'
const read=p=>JSON.parse(readFileSync(new URL('../../docs/virtual-b300/'+p,import.meta.url)))
const sets=read('warps/labels.json')
const records=read('scheduling/warps.json')
let proofs=0,cases=0
for(const [code,board]of Object.entries(sets)){
  verifyLabels(board)
  const rec=records.find(t=>t.board===code)
  comparePooled(board,rec)
  for(const k of keys){
    let last=149
    for(let e=0;e<=320;e++){
      let n=0
      for(const t of board.labels){
        const a=status(t,k,e)
        assert(a.edges<=384&&a.violations<=a.edges&&a.changed.length)
        n+=a.unique
        cases++
      }
      assert(n<=last&&(e!==0||n===148)&&(e!==320||n===0));last=n
    }
    const x=board.labels.map(v=>v[k].radius)
    proofs+=x.length
    console.log(code,k,Math.min(...x),Math.max(...x))
  }
  for(const change of [
    b=>b.labels[17].free.radius++,b=>b.labels[29].balanced.witness[0]=5,
    b=>b.labels[12].gap[3]=1,b=>b.labels[125].free.nodes.pop(),
    b=>b.cuts[0].free[0]++,b=>b.labels[14].balanced.nodes.push(0),b=>b.labels[100].gap.pop()
  ]){
    const dup=structuredClone(board)
    change(dup)
    assert.throws(()=>{verifyLabels(dup);comparePooled(dup,rec)})
  }
}
assert(proofs===592&&cases===190032)
console.log(proofs,'proofs,',cases,'radius settings. Fourteen corruptions rejected.')
