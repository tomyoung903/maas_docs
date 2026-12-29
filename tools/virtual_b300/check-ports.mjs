import {readFileSync} from 'node:fs'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
import {explore,follow,simulate,conditions,requiredWarps,unpack} from '../../docs/virtual-b300/issuer.mjs'
const json=JSON.parse(readFileSync(new URL('../../docs/virtual-b300/ports.json',import.meta.url)))
let runs=0,events=0,region=0,capacity=0
const specs={reuse:{gap:7,load:12,setup:2,latch:15},reload:{gap:7,load:5,setup:1,latch:Infinity}}
for(const row of readFileSync(resolve(process.argv[2],'ports.txt'),'utf8').trim().split('\n')){
  const [k,mode,...z]=row.split('|')
  if(k==='H'){assert.deepEqual(json[mode],z[0].split(',').map(Number));continue}
  if(k==='P'){
    assert.deepEqual(json[mode],z[0].split(',').map(Number))
    assert.deepEqual(conditions(json[mode]),specs[mode])
    continue
  }
  assert.equal(k,'V')
  const [w,l,s,r,n]=z.slice(0,5).map(Number)
  const ex=explore(json,mode,w,l,s,r),a=ex.first
  const inside=w>=requiredWarps(conditions(json[mode]),l,s,r)
  assert.equal(a.tick,n)
  for(const plan of [a,ex.staggered,ex.cyclic]){
    const rows=Array.from({length:w},()=>[])
    for(const item of plan.issued){
      const seq=rows[item.id]
      assert.equal(seq.length,item.pc)
      if(seq.length)assert.ok(item.tick>=seq.at(-1)+unpack(json[mode][item.pc-1]).gap)
      const mask=unpack(json[mode][item.pc]).mask
      if(mask)for(let i=0;i<seq.length;i++){
        const p=unpack(json[mode][i])
        if(p.write!==null&&mask&(1<<p.write))assert.ok(item.tick>=seq[i]+(p.global?l:s))
        if(p.read!==null&&mask&(1<<p.read))assert.ok(item.tick>=seq[i]+r)
      }
      seq.push(item.tick)
    }
    assert.ok(plan.issued.every((d,i)=>!i||plan.issued[i-1].tick<d.tick))
    assert.ok(rows.every(x=>x.length===json[mode].length))
  }
  assert.equal(a.issued.length,w*json[mode].length)
  assert.deepEqual(a.issued.map(d=>d.tick*16+d.id),z[6].split(',').map(Number))
  assert.equal(String(a.issued.every((d,i)=>d.tick===i&&d.id===i%w)),z[5])
  if(inside){assert.equal(a.idle,0);region++}
  if(a.idle===0)capacity++
  events+=a.issued.length;runs++
}
assert.deepEqual([runs,events,region],[320,171360,98])
for(const invalid of [-1,6<<5,6<<8,1<<18,NaN,0.25])assert.throws(()=>unpack(invalid))
assert.throws(()=>simulate(json.reuse,0,0,0,0))
assert.throws(()=>simulate(json.reuse,2,-1,0,0))
for(const mode of ['reload','reuse']){
  const words=json[mode]
  assert.equal(words.length,mode==='reuse'?59:67)
  for(let w=1;w<=16;w++){
    const c=conditions(words)
    for(const [l,s,r]of [[c.load*w,c.setup*w,0],[c.load*w+1,0,0],[0,c.setup*w+1,0],[0,0,15*w+1]]){
      const actual=w>=requiredWarps(c,l,s,r)
      const expected=w>=7&&l<=w*(mode==='reuse'?12:5)&&s<=w*(mode==='reuse'?2:1)&&(mode==='reload'||r<=w*15)
      assert.equal(actual,expected)
    }
  }
}
console.log({runs,events,region,capacity})
for(const mode of ['reuse','reload'])for(let w=1;w<=16;w++){
  const out=explore(json,mode,w,0,0,0)
  assert.equal(out.cyclic.idle===0,w>=7)
  assert.equal(out.staggered.idle===0,w>=4)
  if(w===3||w===4)console.log(mode,w,out.floor,out.cyclic.tick,out.first.tick,out.staggered.tick)
}
assert.throws(()=>follow(json.reuse,4,0,0,0,[0,0]))
assert.throws(()=>follow(json.reuse,4,0,0,0,[4,1,2,3,0]))
