import fs from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {block,compile} from '../../docs/virtual-b300/radix.mjs'
const dir=process.argv[2]
const read=f=>JSON.parse(fs.readFileSync(dir+'/'+f))
const isa=read('radix-isa.json'),inputs=read('radix-words.json'),checks=read('replay.json')
function hash(bytes){return createHash('sha256').update(bytes).digest('hex')}
function rowLog(code,q,row,id,cta,reverse,h){
  const logs=Array.from({length:16},()=>[])
  const got=block(code,inputs.pointers[q],row,cta,reverse,(w,...r)=>logs[w].push(r.join(',')))
  h.update(['C',id,cta,got.round,got.stats.barriers,got.stats.issues,...got.words].join(' ')+'\n')
  let count=0
  for(let w=0;w<16;w++){
    h.update('W '+id+' '+w+' '+logs[w].join(' ')+'\n')
    count+=logs[w].length
  }
  assert.equal(got.stats.issues,count)
  return count
}
let sum=0
console.time('transitions')
for(const q of [0,1])for(const rev of [false,true]){
  const h=createHash('sha256')
  const code=compile(isa,32,4096,q)
  for(const [i,row] of inputs.primary.entries())sum+=rowLog(code,q,row,i,i%32,rev,h)
  const key=rev?'rev.log':'fwd.log'
  assert.equal(h.digest('hex'),checks[key],key)
  console.log('validated normal, edges, layout',q,rev)
}
for(const w of [2048,3072,4096,5120,7168,8192])for(const t of [148,1184]){
  const h=createHash('sha256')
  const code=compile(isa,t,w)
  const {words,ninth}=inputs.bits[w]
  const row=words.slice()
  for(const id of [...Array.from({length:30},(_,i)=>i+3),103,112,123,132]){
    row[ninth]=0x3fffffff^(1<<(32-id%100))
    sum+=rowLog(code,0,row,id,id<100?0:t-1,false,h)
  }
  const key=t+'-'+w+'.log'
  assert.equal(h.digest('hex'),checks[key],key)
  console.log('validated',key)
}
console.log(sum,'warp events across 568 cases')
console.timeEnd('transitions')
