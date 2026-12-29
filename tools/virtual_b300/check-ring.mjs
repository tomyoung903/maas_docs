// Run with an extracted ring-replay.zip as the argument.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {ring} from '../../docs/virtual-b300/ring.mjs'
const root=process.argv[2]
const load=file=>JSON.parse(readFileSync(new URL('../../docs/virtual-b300/'+file,import.meta.url)))
const pack=load('ring-code.json')
let count=0
for(const [i,j]of [[31,0],[39,1]])for(const m of ['stream','local'])for(const q of ['test','fast']){
  const ref=readFileSync(root+'/'+i+'/ref/'+m+'-'+q+'.log','utf8').trim().split('\n')
  let row=0
  const out=ring(pack[j],m==='stream',q==='test',a=>{
    assert.equal(a.join(' '),ref[++row])
  })
  count+=row
  assert.equal('H '+out.summary.join(' '),ref[0])
  assert.equal(row,ref.length-1)
  assert.equal(out.transfers.length,34)
  assert.equal(out.atoms.length,64)
  for(let r=0;r<16;r++){
    const [a,b]=out.transfers.slice(r*2,r*2+2)
    assert.equal(a[7],b[7])
    assert.equal(a[8],b[8])
    assert.equal(a[6],'Tload')
    assert.equal(b[6],'Tload')
    assert.ok(Math.max(a[3],b[3])<=out.atoms[4*r][0])
  }
}
assert.equal(count,69783)
console.log('Compared all',count,'instruction events')
for(const op of ['Tload','Tcommit','TasyncBar']){
  const p=structuredClone(pack[1])
  for(const row of p.program)if(row[0]===op)row[0]='skip'
  assert.throws(()=>ring(p),/no runnable|phase debit|incomplete protocol/)
}
const refs=load('ring-observations.json')
assert.deepEqual(refs,JSON.parse(readFileSync(root+'/observations.json')))
console.log('Rejected three mutations and verified measurements separately')
