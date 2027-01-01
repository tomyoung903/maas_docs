import {big,two,select,examine,test} from './bounds.mjs'
import fs from 'node:fs'
import assert from 'node:assert/strict'
function read(file,fn=JSON.parse){return fn(fs.readFileSync(new URL(file,import.meta.url),'utf8'))}
const archive=read('earlier.json'),ticks=read('columns.json').ticks,db=read('certificates.json',big)
const input={archive,ticks,db}
assert.equal(examine(input),861)
const w=select(input,'all','range','flex')
assert.equal(w.num,111547n);assert.equal(w.den,36n)
assert.equal(w.rows[207].k,'85db39dac4b5b1e1')
assert.equal(w.rows[164].k,'6514ac4de266798e')
assert.equal(w.rows[164].counts[48],1854n)
assert.equal(w.rows[207].counts[48],39887n)
const p=two(39887,1854)
assert.equal(p.floor,223094);assert.equal(p.minimum,50927);assert(!p.ok)
assert(two(50927,1854).ok);assert(!two(50926,1854).ok)
assert(two(49536,0).ok);assert(!two(49535,0).ok)
for(const field of ['value','mix','prices','scale','offsets']){
 const z=structuredClone(w.source)
 if(field==='value')z.value[0]='0'
 if(field==='mix')z.mix[0][0]='0'
 if(field==='prices')z.prices[0][1]='0'
 if(field==='scale')z.scale='2'
 if(field==='offsets')z.offsets[0]='0'
 assert.throws(()=>test(archive,ticks,Object.keys(archive).sort(),'range','flex',z))
}
let state=500,rand=m=>(state=Math.imul(1664525,state)+1013904223>>>0)%m
for(let i=0;i<100000;i++){
 const x=rand(100001),y=rand(10001),e=rand(10001),z=two(x,y,e)
 const good=(a,b,v)=>30*a<=2154240+v&&30*b<=138240+v&&1986048<=40*a-30*b+2*v&&30*a-40*b<=2018304+2*v
 assert.equal(z.ok,good(x,y,72*e))
 assert.equal(z.ok,z.floor<=72*e)
 assert(good(x,y,z.floor))
 if(z.floor>0)assert(!good(x,y,z.floor-0.5))
 if(z.ok){assert(z.minimum<=x);assert(good(z.minimum,y,72*e))}
 if(z.minimum>0)assert(!good(z.minimum-1,y,72*e))
}
console.log('All 861 optima, 5 rejected corruptions and 100,000 independent interval tests passed.')
