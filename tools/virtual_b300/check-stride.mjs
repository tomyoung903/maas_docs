import {strict as eq} from 'node:assert'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {checked,capacity,status,details} from '../../docs/virtual-b300/decode/stride.mjs'
const item=f=>readFileSync(new URL('../../docs/virtual-b300/decode/'+f,import.meta.url))
const sha=b=>createHash('sha256').update(b).digest('hex')
const data=JSON.parse(item('stride-results.json'))
eq.equal(sha(item('stride-predictions.zip')),data.prior)
eq.equal(sha(item('triple-predictions.zip')),'ba5709a3b253a91ed1d5409b594609bda9e7c5ec41e6592d56e9e9d9b6cd63b4')
const all=checked(data)
const sane=h=>eq(!/NaN|Infinity|undefined|<script/.test(h))
for(const [id,r]of Object.entries(all)){
  sane(status(id,r));sane(r.table)
  eq.equal(r.table.match(/<td class="sr-/g).length,75)
  if(id==='B'){
    eq.equal(r.infos.filter(x=>x.condition==='wait'&&x.period===74).length,21)
    eq.equal(r.infos.filter(x=>x.condition==='free'&&x.period===64).length,14)
    eq.equal(r.infos.filter(x=>x.condition==='overlap'&&x.period===128).length,40)
  }
  for(let d=0;d<=300;d++){
    const html=details(r,d);sane(html)
    for(const [k,cap]of [['all',1024],['local',256]]){
      const x=capacity(r.records,d,k)
      const pred=r.records.map(h=>Math.max(0,h.n-d)*h[k]/h.ticks)
      eq.equal(x.need,Math.ceil(Math.max(...pred)))
      eq.equal(x.at,pred.filter(s=>s>cap).length)
      eq.equal(x.bad,pred.filter(s=>s>cap-1).length)
      eq.equal(x.need<=cap,d>=1)
      eq.equal(x.need>=cap,d<=r.q.bounds[k].margin[cap-1][0])
      eq(html.includes(x.need.toLocaleString('en-US')+' <small>bytes per tick</small>'))
    }
  }
  for(const change of [
    z=>z.records.stable--,z=>z.windows[0][0]=4,z=>z.windows[1][2][2].pop(),z=>z.windows[0][2][0][2]=0,
    z=>z.adjacent.shared++,z=>z.adjacent.local++,z=>z.period.rows[0].value[0]++,
    z=>z.period.features[32].closed=true,z=>z.period.rows[0].value[1]+=50,z=>z.bounds.all.sharp[2][0]=0,
    z=>z.bounds.local.reject[255][2]--,z=>z.bounds.local.margin[255][0]++
  ]){
    const a=structuredClone(data);change(a.boards[id]);eq.throws(()=>checked(a))
  }
  console.log(id,'verified 6375 windows, 75 periods, 1200 changes, 602 rate views and 12 corruption tests')
}
