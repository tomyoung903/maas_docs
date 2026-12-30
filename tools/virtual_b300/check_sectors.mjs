import assert from 'node:assert/strict'
import fs from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {createHash} from 'node:crypto'
import {parseMachine,selection,decode,execute,differences} from '../../docs/virtual-b300/sector-machine.mjs'
const load=f=>fs.readFileSync(new URL('../../docs/virtual-b300/'+f,import.meta.url))
const reference=f=>gunzipSync(fs.readFileSync(new URL('./sector-'+f+'.gz',import.meta.url)))
const machine=parseMachine(load('chip-joint.txt').toString())
const input=load('sector-input.bin')
const order=JSON.parse(reference('ordered.json'))
const [keys,...records]=reference('forecast.csv').toString().trim().split('\n').map(x=>x.split(','))
const forecast=records.map(r=>Object.fromEntries(keys.map((k,i)=>[k,k==='policy'?r[i]:+r[i]])))
assert.equal(machine.length,49)
let entries=0,n=0
for(const [i,k]of machine.entries()){
  for(const layout of [0,1]){
    const map=decode(gunzipSync(selection(input,i+49*layout)))
    const free=[]
    for(const striped of [false,true]){
      for(const mode of ['all','pending','keep','warm']){
        const result=execute(k,map,mode,striped)
        const row=forecast.find(r=>r.layout===layout&&r.index===i&&r.striped===+striped&&r.policy===mode)
        for(const key of ['ns','ticks','tail','grants','logical','sent','same','joining','hits']){
          assert.equal(result[key],row[key],[i,mode,layout,striped,key].join(' '))
        }
        assert.equal(row.events,result.packets)
        if(!striped&&layout===0)free.push(result)
        n++
      }
    }
    if(layout===0){
      const [cold,,,warm]=free
      const slow=execute(k,map,'all',false,warm.log)
      const fast=execute(k,map,'warm',false,cold.log)
      const change=differences(cold,warm),r=order[i]
      assert.deepEqual(change.first,r.first)
      assert.equal(change.count,r.changed)
      const h=createHash('sha256')
      for(const [j,x]of [cold,fast,warm,slow].entries()){
        const target=r.times[j]
        assert.deepEqual(x.series.map(w=>w.duration),target.waves)
        assert.deepEqual(x.series.map(w=>w.firstStore),target.link.map(w=>w.first_store))
        assert.deepEqual(x.series.map(w=>w.last),target.link.map(w=>w.last))
        assert.equal(x.tail,target.tail)
        assert.equal(x.changed,target.deviations)
        assert.equal(x.idle,target.idle)
        assert.equal(x.log.length,r.count)
        h.update(x.log.map(e=>j+','+e.join(',')+'\n').join(''))
        entries+=x.log.length
      }
      assert.equal(h.digest('hex'),r.trace)
    }
  }
}
assert.equal(entries,2323092)
assert.equal(n,784)
console.log('All '+n+' schedules and '+entries+' grant positions checked')
