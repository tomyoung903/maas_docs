import {readFileSync} from "node:fs"
import {strict as assert} from "node:assert"
import {families,variants,strict,margin,compare} from "../../docs/virtual-b300/duels.mjs"
const {pairs,scores}=JSON.parse(readFileSync(new URL("../../docs/virtual-b300/duels-results.json",import.meta.url)))
assert.equal(pairs.length,95)
let grants=0,bytes=0,batches=0,roster=[],earlier=0,later=0,closer=0,further=0,shifts=0,reuses=0
for(const x of pairs){
  const {A,B,first}=x.samples
  assert.equal(A.length,41)
  assert.equal(B.length,41)
  assert.equal(first.length,41)
  assert.equal(new Set(first).size,2)
  const med=a=>a.slice().sort((a,b)=>a-b)[20]
  assert.equal(med(A),x.A);assert.equal(med(B),x.B)
  assert.equal(x.bw,41);assert.equal(x.aw,0)
  const g=margin(x)
  for(const a of A)for(const b of B){
    assert.ok(a-b>=224)
    assert.ok(1025*(a-b)>=9*(a+b))
    assert.ok(a-b>=g.gap)
    batches++
  }
  assert.ok(217*(x.A-x.B)>=5*(x.A+x.B))
  const a=compare(x,"stream").lines
  assert.equal(Math.sign(a[0].lead),Math.sign(a[1].lead))
  if(a[1].lead<0){assert.equal(x.family,"rope");shifts++}
  assert.ok(a[2].lead>0)
  assert.equal(x.a.wave_local,x.a.split_local)
  assert.equal(x.b.wave_local,x.b.split_local)
  for(const [i,k]of ["a","b"].entries()){
    const v=x.events.stream[i]
    grants+=v.issues;bytes+=v.bytes
    if(v.reuses){assert.ok(v.next_issue>0&&v.next_issue<v.initial_end);reuses++}
    const d=x[k].flow_stream-x[k].split_stream
    earlier+=Number(d<0);later+=Number(d>0)
    if(d>0)roster.push([x.family,x.t,k,d])
    const y=x[k.toUpperCase()]
    const e=Math.abs(x[k].flow_stream-y)-Math.abs(x[k].split_stream-y)
    closer+=Number(e<0);further+=Number(e>0)
    for(const m of ["stream","local"]){
      const w=x.events[m][i]
      assert.equal(Math.ceil(1000*w.ticks/2032),x[k]["flow_"+m])
    }
  }
}
assert.deepEqual(roster,[["rope",2192,"a",11]])
assert.deepEqual([grants,bytes,earlier,later,closer,further,shifts,reuses],[2146639104,17652080640,141,1,72,70,27,142])
for(const g of ["all",...Object.keys(families)])for(const m of ["stream","local"]){
  const group=pairs.filter(x=>g==="all"||x.family===g)
  for(const k of Object.keys(variants)){
    const key=k+"_"+m,s=scores[g][key]
    let win=0,mape=0
    for(const p of group){
      const r=compare(p,m)
      const row=r.lines.find(h=>h.k===k)
      assert.equal(row.a,p.a[key]);assert.equal(row.b,p.b[key]);assert.ok(r.lo<=r.hi&&r.hi<=r.scale&&r.lo>0)
      win+=Number(row.a>row.b)
      mape+=Math.abs(row.a/p.A-1)+Math.abs(row.b/p.B-1)
    }
    assert.equal(s.exact,win)
    assert.equal(s.n,group.length)
    assert.ok(Math.abs(s.mape_pct-mape*50/s.n)<1e-9)
  }
}
for(let d=0;d<=400;d++){
  const r=strict(pairs,d)
  const reliable=pairs.filter(x=>x.samples.A.every(a=>x.samples.B.every(b=>a-d>b+d)))
  assert.equal(r.count,reliable.length)
  assert.equal(r.count===95,d<112)
  assert.equal(r.remaining,224-2*d)
}
assert.equal(pairs.filter(x=>{const {gap,sum}=margin(x);return 1025*gap===9*sum})[0].t,2064)
assert.equal(pairs.filter(x=>{const {medgap,medsum}=margin(x);return 217*medgap===5*medsum})[0].t,736)
console.log("Checked 95 pairs, all 401 noise settings,",batches,"cross-round pairs, 24 group scores and",grants,"warp issues per run.")
