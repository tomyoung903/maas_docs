// From the maas_docs root: node tools/virtual_b300/check-routes.mjs
import {readFileSync as read} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {strict as assert} from 'node:assert'
import {gunzipSync} from 'node:zlib'
import {createHash} from 'node:crypto'
import {asset,shape,decodeTile,channel,canonical} from '../../docs/virtual-b300/routes/routed.mjs'
import {maps,settings,study} from '../../docs/virtual-b300/routes/study.mjs'
const sha=b=>createHash('sha256').update(b).digest('hex')
const folder='docs/virtual-b300/routes/'
const zip=folder+'routes.zip'
const zread=name=>execFileSync('python3',['-BS','-c','from zipfile import ZipFile;import sys;sys.stdout.buffer.write(ZipFile(sys.argv[1]).read(sys.argv[2]))',zip,name],{maxBuffer:20<<20})
const gzip=name=>JSON.parse(gunzipSync(zread('evidence/'+name+'.json.gz')))
const table=gzip('clocks')
const meta=JSON.parse(zread('evidence/study.json'))
const manifest=JSON.parse(zread('manifest.json'))
const idx=JSON.parse(read(folder+'assets/tiles.json'))
assert.equal(Object.keys(idx.tiles).length,64)
const actual=JSON.parse(read(folder+'observations.json'))
assert.deepEqual(actual,JSON.parse(zread('evidence/observations.json')))
for(const f of ['dispatch.mjs','routed.mjs','study.mjs','assets/tiles.json'])assert.equal(sha(read(folder+f)),manifest[f])
assert(read(folder+'index.html','utf8').includes(sha(read(zip))))
assert.deepEqual(Object.keys(actual.modes).sort(),[...Object.keys(maps),'stream'].sort())
assert.equal(actual.groups.all.n,352)
assert.equal(Object.keys(actual.actual).length,292)
assert.equal(meta.counts.issues,386427484)
assert.equal(meta.counts.locks,23727584)
for(const [b,t] of [[-2,5],[75,128],[63,4097],[2.1,2],[0,1],[2,0],[2,-1],[2,NaN],[2,8193],[4,0.5],[4,Infinity]])assert.throws(()=>shape(b,t))
assert.throws(()=>settings(74,129,'unknown'))
assert.throws(()=>settings(74,129,'240-2-0','unknown'))
let n=0
for(let b=2;b<=74;b+=2)for(let t=1;t<=8192;t++){
  assert.equal(shape(b,t),Math.floor((t-1)/128)+1);n++
}
assert.equal(n,303104)
let addresses=0
for(let u=0;u<3000;u++){
 const x=BigInt((u*49474747+17)%2**38)
 for(const w of [240,256,1])for(const m of [0,1,2]){
   const f=m===0?x:m===1?x>>2n:x^(x>>8n)^(x>>16n)^(x>>24n)^(x>>32n)
   assert.equal(channel(Number(x),m,w),Number(f%BigInt(w)))
   addresses++
 }
}
let templates=0
function get(q){
 const z=read(folder+'assets/'+asset(q))
 assert.equal(sha(z),idx.tiles[q].packed)
 assert.equal(z.length,idx.tiles[q].bytes)
 assert.equal(sha(z),manifest['assets/'+asset(q)])
 return JSON.parse(gunzipSync(z))
}
for(let q=1;q<=64;q++){
 const z=get(q)
 assert.equal(z.q,q)
 const input=decodeTile(z,2,q*128-127)
 assert.equal(input.program.copies,2)
 assert.equal(input.wire.length,16)
 templates++
}
const checks=JSON.parse(zread('evidence/checks.json'))
function one(b,t,mode,discount){
 const q=shape(b,t),k=b+'-'+q,z=get(q)
 const x=decodeTile(z,b,t)
 if(checks[k])assert.equal(sha(canonical(z,b)),checks[k].program)
 const r=study(x,mode,discount),data=table[k]
 assert.equal(r.cfg.t,t)
 assert.equal(r.cfg.b,b)
 if(data){
   for(const [name,phase]of [['cold',1],['repeat',2],['control',0]]){
     if(!phase&&mode!=='240-2-0')continue
     const m={inputs:115,output:2048,frame:128,kv:1,lse:1024}[discount]
     const v=phase?data.values[mode+'-'+phase]:data.discounts[m]
     const stats=Object.fromEntries(meta.discountFields.slice(4).map((f,i)=>[f,v[i]]))
     for(const [f,u]of Object.entries(r[name])){
       if(Number.isSafeInteger(u))assert.equal(u,stats[f]??0,k+' '+mode+' '+name+' '+f)
     }
     assert.deepEqual(r[name].traffic,v.slice(30,38))
     assert.equal(r[name].ticks,Math.max(...r[name].ends.map(e=>Math.max(e.time+1,e.done))))
   }
 }
 return r
}
const m='240-2-0'
const a=one(74,129,m,'output')
assert.equal(a.cold.ns,19730);assert.equal(a.repeat.ns,19730);assert.equal(a.control.ns,11893)
assert.equal(a.repeat.compare.earlier,868)
assert.equal(a.repeat.compare.readyChanges,0)
assert.deepEqual([...new Set(a.cold.ends.map(t=>t.pc))],[6851])
assert.deepEqual([...new Set(a.control.ends.map(t=>t.pc))],[7334])
assert.equal(a.control.bands[5].through,23916)
const delta=a.cold.miss-a.repeat.miss
assert.equal(delta*32,32736736)
assert.equal(one(74,256,m,'inputs').control.ns,19730)
const z=one(74,129,'256-0-0','output')
assert.equal(z.repeat.ticks-z.cold.ticks,1)
assert(!z.repeat.compare.sameOrder)
const s=one(4,127,m,'frame')
assert(!s.control.compare.sameOrder)
assert.equal(s.control.ns,8554)
for(const mode of Object.keys(maps))one(4,129,mode,'kv')
one(4,129,m,'lse')
const fresh=one(26,333,'256-0-0','output')
assert.equal(fresh.control.ns,15587)
assert(!actual.actual['26-333'])
console.log('Passed',n,'shape checks,',addresses,'address checks,',templates,'templates and the preset timing checks.')
