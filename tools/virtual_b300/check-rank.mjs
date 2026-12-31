import {strict as assert} from 'node:assert'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {validate,lane,widths,stats,pair,clocks,us,fmt} from '../../docs/virtual-b300/rank/schedules.mjs'
import {overview,figure,statement,distribution,table} from '../../docs/virtual-b300/rank/rank.mjs'
const data=k=>readFileSync(new URL('../../docs/virtual-b300/rank/'+k,import.meta.url))
const q=JSON.parse(data('rank.json')),v=JSON.parse(data('slots.json'))
for(const [name,k]of [['rank-predictions.zip','archive'],['slots.json','slotHash']])
  assert.equal(createHash('sha256').update(data(name)).digest('hex'),q[k])
const rows=validate(q,v)
const sane=html=>assert(!/NaN|Infinity|undefined|<script/.test(html))
let digits=0,cases=0,maps=0
for(const d of widths)for(const n of [148,296])for(const link of ['local','stream']){
  const a=overview(rows,d,n,link)
  sane(a)
  for(const t of pair(rows,d,n))for(const suff of ['0','R'])assert(a.includes(us(t.ns[link+suff])))
  for(const after of [false,true]){
    const total=after?n+1:n-1
    for(let i=0;i<total;i++){
      const x=lane(rows,v,d,n,after,link,i)
      const z=statement(x)
      sane(z)
      assert(z.includes('Block '+i))
      for(const t of x.traces){
        assert.equal(t.b-t.a,t.log[i][2]-t.log[i][1])
        assert(x.r.ticks[t.name]===t.t)
        digits++
      }
      if(i===0||i===total-1||[146,147,148,294,295].includes(i)){
        const b=figure(x)
        sane(b)
        assert.equal(b.match(/data-row=/g).length,2*total)
        assert.equal(b.match(/class="rk-focus"/g).length,2)
        for(const t of x.traces)assert(b.includes(us(t.ns))&&b.includes(fmt(t.a)+'–'+fmt(t.b)))
        maps++
      }
    }
    cases++
  }
}
assert.equal(digits,42624)
assert.equal(cases,96)
sane(distribution(rows))
const pct=(n,k)=>stats(rows,n,k).map(x=>Math.round(x*100000))
assert.deepEqual(pct(148,'stream0'),[79099,95184,97968])
assert.deepEqual(pct(296,'streamR'),[1106,20245,34546])
for(const d of [0,...widths])for(const state of ['all','new','archive']){
  const b=table(rows,d,state);sane(b)
  assert.equal((b.match(/<tr>/g)||[]).length,rows.filter(r=>(!d||r.d===d)&&(state==='all'||(state==='new')===r.fresh)).length)
}
for(const edit of [r=>r.t++,r=>r.passes[0]++,r=>r.ticks.stream0++,r=>r.ns.local0++,r=>r.floor.issue++,r=>r.busy++,r=>r.issues++,r=>r.input='wrong']){
  const bad=structuredClone(q)
  edit(bad.rows[1])
  assert.throws(()=>validate(bad,v))
}
for(const edit of [x=>x[0]++,x=>x[1]++,x=>x[2]=0]){
  const bad=structuredClone(v)
  edit(bad[4096].cases[149].streamR[148])
  assert.throws(()=>validate(q,bad))
}
console.log('Verified',digits,'simulated visits,',cases,'comparisons,',maps,'rendered chart pairs and 39 table filters')
import {readings,boardSummary,crossing} from '../../docs/virtual-b300/rank/measured.mjs'
const result=JSON.parse(data('rank-results.json'))
const reports=readings(q,result)
for(const r of Object.values(reports)){
  const x=boardSummary(r)
  for(const h of Object.values(x))sane(h)
  assert.equal(x.kpis.match(/<a /g).length,3)
  assert.equal(x.table.match(/<tr>/g).length,5)
  assert.equal(r.pts.length,24)
  for(const t of [148,296])for(const mode of ['ratio','extra'])for(const d of widths){
    const a=crossing(r,t,mode,d)
    for(const h of Object.values(a))sane(h)
    assert.equal(a.plot.match(/aria-pressed="true"/g).length,1)
    assert.equal(a.plot.match(/data-width=/g).length,12)
    assert.equal(a.plot.match(/class="rr-dot/g).length,36)
    assert.equal(a.plot.match(/class="rr-range/g).length,12)
    assert(a.detail.includes(fmt(d)+' scores per row'))
    for(const m of a.plot.matchAll(/left:([-\d.]+)%/g))assert(+m[1]>=0&&+m[1]<=100)
    for(const row of pair(r.rows,d,t)){
      assert(a.detail.includes(us(row.time)))
      for(const k of ['local','stream'])assert(overview(r.rows,d,t,k).includes(us(row.time)))
    }
  }
  for(const d of [0,...widths])for(const mode of ['new','archive','all']){
    const html=table(r.rows,d,mode)
    sane(html)
    const list=r.rows.filter(x=>(d===0||x.d===d)&&(mode==='all'||x.fresh===(mode==='new')))
    assert.equal((html.match(/<tr>/g)||[]).length,list.length)
    for(const row of list)assert(html.includes(us(row.time))&&html.includes(us(row.lo)+'–'+us(row.hi)))
  }
  if(r.id==='B'){
    assert(x.kpis.includes('25.06%')&&x.kpis.includes('33.36%'))
    assert(x.kpis.includes('6.59%')&&x.kpis.includes('27.95%'))
    assert(x.kpis.includes('425 ns')&&x.kpis.includes('1,257 ns'))
    assert.equal(r.delta.groups[148].preferWaves,9)
    assert.equal(r.delta.groups[296].preferRefill,12)
    assert.equal(r.proof.Edges.guaranteedRefill,24)
  }
  for(const edit of [
    r=>r.rows[0].samples[0]=-2,r=>r.rows[0].samples[1]=90000000,r=>r.rows[1].key='x',r=>r.verified++,
    r=>r.groups.all.stream0.mape+=.01,r=>r.groups.new.stream0.below++,r=>r.edge[148].stream0.ratioError-=.2,
    r=>r.proof.Edges.upper+=1,r=>r.proof.Fresh.points[1][1]++,r=>r.delta.rows[0].waves++,
    r=>r.delta.groups[0].middle+=100,r=>r.delta.rows[4].q++,r=>r.delta.rows[5].hi++
  ]){
    const x=structuredClone(result);edit(x.boards[r.id])
    assert.throws(()=>readings(q,x))
  }
  console.log('Verified board',r.id,r.trials,'timings, 48 interactive views, 39 tables, 13 corruption tests')
}
