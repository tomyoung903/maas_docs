import {readFileSync} from 'node:fs'
import {strict as assert} from 'node:assert'
import {prepare} from '../../docs/virtual-b300/grid.mjs'
import {programs,forecast,sizes,compare,summary,rules,order,median} from '../../docs/virtual-b300/history.mjs'
const load=s=>JSON.parse(readFileSync(new URL('../../docs/virtual-b300/'+s,import.meta.url),'utf8'))
const model=prepare(load('grid-ticks.json')),data=load('sweep-activity.json')
const expected=JSON.parse(readFileSync(process.argv[2]+'/sweep/forecast.json','utf8'))
for(let u=1;u<=8;u++){
  const [a,b]=order(u)
  assert.equal(a.length,8)
  assert.equal(b.length,8)
  assert.equal(new Set(b).size,u)
  assert.equal(b.at(-1),0)
  assert.deepEqual(a.concat(b).sort(),[0,0,0,0,0,0,0,0,0,1,2,3,4,5,6,7])
}
const stats=[]
for(const i of programs.keys())for(const size of sizes){
  const x=compare(forecast(model,i,size),data)
  for(const r of x.arm){
    const f=expected.find(q=>q.mib===size&&q.program===i&&q.u===r.u)
    assert.equal(f.idealized,r.lru)
    assert.equal(f.local,r.local)
    assert.equal(f.original,r.stream)
    assert.equal(f.expected_hit,r.hit)
  }
  if(i===0&&size===48){
    assert.equal(x.arm[0].median,5952)
    assert.equal(x.arm[3].median,9312)
    assert.equal(x.arm[7].median,10144)
    assert.equal(x.worst.toFixed(5),(3360/15264).toFixed(5))
  }
  stats.push(x)
}
const all=stats.flatMap(x=>x.arm)
assert.equal(all.length,256)
assert.deepEqual(rules.map(k=>summary(all,k).mape.toFixed(4)),['33.9159','24.7234','50.3032'])
assert.deepEqual(rules.map(k=>summary(all,k).near),[0,8,0])
assert.equal(stats.reduce((v,x)=>v+x.wins,0),1045)
assert.equal(median(stats.flatMap(x=>x.paired)),1696)
assert.throws(()=>order(0))
assert.throws(()=>compare(forecast(model,1,48),[]))
console.log('256 cells, 8448 observations, 1056 pairs, all forecast and score fields match')
