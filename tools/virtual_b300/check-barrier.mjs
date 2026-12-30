import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {unpack,verify,check,combine,predicts} from '../../docs/virtual-b300/barrier/engine.mjs'
const read=f=>readFileSync(new URL('../../docs/virtual-b300/barrier/'+f,import.meta.url))
const {boards,code,seal}=JSON.parse(read('summary.json'))
check(seal==='0f6f5fa8f01d4774179e56d0451d3f129ad042420e08055511d78dc591a1c1ae')
for(const [name,meta]of Object.entries(boards)){
 const zip=read('clocks-'+name+'.bin'),raw=gunzipSync(zip)
 const study=await unpack(zip,meta,code)
 for(const [i,spec]of study.specs.entries())for(let s=0;s<148;s++){
  const q=study.find(spec,s)
  check(q.grid===i&&q.x[0]===s)
 }
 const bad=(fn)=>{
  let refused=false
  try{fn()}catch{refused=true}
  check(refused,'Corrupt input accepted')
 }
 const short=raw.slice(0,raw.length-1)
 bad(()=>verify(short,meta,code))
 const copy=Buffer.from(raw)
 copy[5]=8
 bad(()=>verify(copy,meta,code))
 const m=structuredClone(meta)
 m.bias.open.bySM[m.bias.open.first].cycle[0][2]++
 bad(()=>verify(raw,m,code))
 const n=structuredClone(meta)
 n.scores['1/3/delay'].errors.free[0].mae+=1
 bad(()=>verify(raw,n,code))
 console.log(name,'454,656 lookups and 4 invalid cases checked.',combine(meta,'delay'))
}
