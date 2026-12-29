import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {check,pack,minimum} from '../../docs/virtual-b300/admission.mjs'
const data=()=>JSON.parse(readFileSync(new URL('../../docs/virtual-b300/admission-data.json',import.meta.url)))
for(const [n,{t,rows,c}] of check(data())){
 for(let q=0;q<=1024;q++)assert.equal(pack(rows,q).ok,q>=t)
 let p=pack(rows,t,true)
 assert.equal(p.sizes.reduce((a,b)=>a+b,0),n)
 console.log(n,t,c.k,c.sep,p.count,pack(rows,32).big)
}
for(const [j,v] of [[0,150],[1,1],[2,-1],[3,2176]]){
 const d=data();d.grids.at(-1).rows.at(-1)[j]=v
 assert.throws(()=>check(d))
}
assert.throws(()=>pack([{a:1,b:3}],1))
console.log('7,175 tolerances and five rejected mutations')
