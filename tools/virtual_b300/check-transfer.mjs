import {readFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {strict as assert} from 'node:assert'
import {validate,comparison,report,groups} from '../../docs/virtual-b300/transfer/calc.mjs'
const f='docs/virtual-b300/transfer/'
const d=JSON.parse(readFileSync(f+'clocks.json'))
const get=k=>JSON.parse(execFileSync('python3',['-BS','-c','from zipfile import ZipFile;import sys;print(ZipFile(sys.argv[1]).read(sys.argv[2]).decode())',f+'transfer.zip','scores/'+k+'.json']))
const s=get('transfer'),c=get('classes')
const near=(x,y)=>assert(Math.abs(x-y)<1e-9)
validate(d)
const p=comparison(d)
assert.equal(p.strict,360);assert.equal(p.repeat,180)
near(p.gain,s.comparison.gain[1])
let n=0
for(const m of d.rules)for(const board of ['A','B','AB'])for(const arms of [[0,1],[0],[1]]){
 const v=report(d,m,board,arms)
 const t=s.results[m][board][arms.length===2?'pooled':arms[0]?'repeat':'first']
 near(v.mape,t.mape);near(v.worst,t.worst)
 assert.equal(v.n,t.n);assert.equal(v.early,t.earlier);assert.equal(v.within20,t.within20)
 if(v.n===360)near(v.ratio,s.results[m].across.ratioAPE)
 for(const b of [4,12,44,68,72,74]){
  const x=report(d,m,board,arms,b)
  assert.equal(x.n*6,v.n);assert.equal(x.early,x.n)
  n++
 }
}
for(const b of 'AB')for(const k of Object.keys(c[b]))for(const m of ['median','range']){
 const x=groups(d,b,k,m),y=c[b][k][m]
 near(x.value,y.pct);assert.equal(x.count,y.classes)
 assert.equal(x.fail5,y.fail5)
 assert.equal(x.cases.reduce((s,w)=>s+w.size,0),180)
 assert.equal(x.high.lo-x.low.hi,x.num)
 assert.equal(x.high.lo+x.low.hi,x.den)
}
console.log(n,'slice checks, 20 class bounds, 360 improvements, 180 repeats')
