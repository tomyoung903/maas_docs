import {readFileSync} from 'node:fs'
import {strict as assert} from 'node:assert'
import {parseMachine,simulate} from '../../docs/virtual-b300/chip.mjs'
const load=s=>readFileSync(new URL('../../docs/virtual-b300/'+s,import.meta.url),'utf8')
const root=process.argv[2]
const source=load('chip-ui.mjs')
for(const name of ['joint','alt']){
  const rows=JSON.parse(load('chip-'+name+'.json'))
  const launches=parseMachine(load('chip-'+name+'.txt'))
  const text=readFileSync(root+'/'+name+'/fabric.csv','utf8').trim().split(/\r?\n/)
  const keys=text.shift().split(',')
  const primary=rows.filter(x=>x.primary)
  assert.equal(rows.length,name==='joint'?49:2)
  assert.equal(rows.length,launches.length)
  assert.equal(text.length,2*rows.length)
  assert.equal(new Set(rows.map(x=>[x.op,x.t,x.d].join(':'))).size,rows.length)
  assert.equal(new Set(primary.map(x=>x.op)).size,name==='joint'?19:2)
  assert.equal(rows.reduce((s,x)=>s+x.samples.length,0),name==='joint'?1219:42)
  const sum={}
  for(const row of text){
    const fields=row.split(',')
    const n=+fields[0],mode=fields[1]
    const x=rows[n],r=simulate(launches[n],mode)
    for(const [i,k]of keys.entries())if(i>0)assert.equal(String(r[k]),fields[i],name+' '+k+' '+row)
    assert.equal(r.series.reduce((t,v)=>t+v.duration,0),r.ticks)
    assert.ok(source.includes(x.op+":'"))
    assert.equal(x.traffic.sectors*32,r.request_bytes)
    assert.ok(x.footprint.union<=x.traffic.sectors)
    const ys=x.samples.slice().sort((a,b)=>a-b),y=ys[Math.floor(ys.length/2)]
    assert.ok(ys.length%2===1&&y>=64&&r.ns>=64&&y<=12800&&r.ns<=12800)
    const a=sum[mode]??={low:0,err:0,near:0}
    const e=Math.abs(1-r.ns/y)*100
    a.err+=e/rows.length
    a.low+=Number(r.ns<y)
    a.near+=Number(e<=10)
  }
  if(name==='joint'){
    assert.equal(sum.stream.err.toFixed(2),'57.68')
    assert.equal(sum.stream.low,46)
    assert.equal(sum.stream.near,2)
  }
  console.log(name,rows.length,primary.length,sum)
}
