const masks=['Separate','Query','KV','Query + KV','Lengths + table','Outputs','All inputs and outputs','Repeat target graph']
const codes=[0,1,2,3,4,8,15,31]
const names=new Map(codes.map((k,i)=>[k,masks[i]]))
const get=s=>document.getElementById('su-'+s)
const opt=(v,t)=>'<option value="'+v+'">'+t+'</option>'
const fmt=n=>n.toLocaleString('en-US')
const us=(x,d=4)=>(x/1000).toFixed(d).replace(/(\.\d{3})0$/,'$1')
const delta=x=>(x>0?'+':'')+us(x)+' µs'
const pct=f=>(f*100).toFixed(2)+'%'
const frac=([a,b])=>pct(a/b)
const assert=q=>{if(!q)throw Error('Bad history data')}
function mid(rows){
  const u=rows.slice().sort((a,b)=>a-b)
  assert(u.length===24)
  return u[11]+u[12]
}
export function validate(data) {
  assert(data.seal==='7d1786bf7d82e229d08483731b749c4020f95207f8b5f560f9d37f8f027ce386')
  const cards=Object.keys(data.boards)
  assert(cards.length>=1&&cards.every(k=>['A','B'].includes(k)))
  for(const k of cards){
    const s=data.boards[k]
    assert(s.board===k&&s.passed===s.rows.length&&s.total===20&&s.rows.length+s.skipped.length===20)
    let o=0,p=0
    const ids=new Set()
    for(const r of s.rows){
      const points=r.points,by=new Map(points.map(x=>[x.mask,x]))
      assert(points.length===8&&r.differences.length===8&&!ids.has(r.id))
      ids.add(r.id)
      assert([6,30,54,70].includes(r.b)&&[192,640,1536,3072,4096].includes(r.t))
      assert(points.every((x,i)=>x.id===r.id&&x.mask===codes[i]&&mid(x.samples)===x.time))
      for(const q of points){
        assert(q.min===Math.min(...q.samples)&&q.max===Math.max(...q.samples)&&q.min>0)
        const c=Math.ceil(q.bytes*2032/7672320)
        assert(q.pause===Math.ceil((c+q.local)*1000/2032))
        o+=Math.abs(2*q.overlap/q.time-1)
        p+=Math.abs(2*q.pause/q.time-1)
      }
      for(const d of r.differences){
        const [a,b]=d.pair.map(m=>by.get(m))
        assert(d.diff===a.time-b.time&&d.paired===mid(a.samples.map((x,i)=>x-b.samples[i])))
        assert(d.wins===a.samples.filter((x,i)=>x>b.samples[i]).length)
        assert(d.pause===a.pause-b.pause&&d.overlap===a.overlap-b.overlap)
      }
    }
    const N=8*s.passed
    assert(N===s.score.pause.n&&N===s.score.overlap.n)
    assert(Math.abs(o/N*100-s.score.overlap.mape)<1e-6&&Math.abs(p/N*100-s.score.pause.mape)<1e-6)
    const pair=repeatPair(s)
    const tests=s.delays.sameGrid
    for (const m of ['median','ranges']){
      const [x,y]=pair
      const a=m==='median'?x.time:x.min*2
      const b=m==='median'?y.time:y.max*2
      const [n,d]=tests[m].error
      assert((a-b-2*x.overlap+2*y.overlap)*d===(a+b)*n)
    }
  }
  return cards
}
export function repeatPair(s) {
  return [3072,192].map(t=>{
    const q=s.rows.find(r=>r.b===30&&r.t===t).points.find(a=>a.mask===31)
    assert(q.bytes===0&&q.overlap===q.pause)
    return q
  })
}
export function panel(s){
  const z=s.contrasts[0]
  const values=[[s.score.overlap.mape.toFixed(2)+'%','Overlap · mean error'],[s.score.pause.mape.toFixed(2)+'%','Pause · mean error'],[z.faster+' / '+z.n,'KV reuse faster by median']]
  return '<div class="hist-minimum">'+values.map(([a,n])=>'<div><b>'+a+'</b><span>'+n+'</span></div>').join('')+'</div>'+
   '<p>The target ran faster with only KV shared in '+z.count+' of '+24*z.n+' paired trials. On '+z.apartFaster+' shapes every retained call with shared KV beat every call with separate buffers. The median saving across shapes was <b>'+us(z.medianDiffNs)+' µs</b>.</p>'+
   '<p class="muted">These are absolute percentage errors on '+s.score.overlap.n+' target medians, weighted equally. The overlap clock finished before every recorded trial for '+s.score.overlap.before+' of them. The pause clock did so for '+s.score.pause.before+'. The checks covered '+fmt(s.verified)+' output elements. '+s.skipped.length+' shapes were excluded.</p>'
}
export function render(r,h) {
  const diff=r.differences[h],pair=diff.pair
  const scale=Math.max(...r.points.flatMap(v=>[v.max,v.pause,v.overlap]))*1.04
  const place=q=>(100*q/scale).toFixed(5)+'%'
  const marker=(x,c)=>'<i class="hist-point" style="left:'+place(x)+';background:var(--'+c+')"></i>'
  const body=r.points.map(q=>{
    const active=pair.includes(q.mask)
    const middle=q.time/2
    return '<tr'+(active?' class="focus"':'')+'><th scope="row">'+names.get(q.mask)+'</th><td class="hist-viz"><div class="hist-samples"><i class="hist-fill" style="width:'+place(middle)+'"></i>'+
      marker(q.overlap,'purple')+marker(q.pause,'orange')+marker(middle,'teal')+'</div></td><td>'+us(q.overlap)+'</td><td>'+us(q.pause)+'</td><td><b>'+us(middle)+'</b></td><td>'+us(q.min)+'–'+us(q.max)+'</td></tr>'
  }).join('')
  return '<table><thead><tr><th>Shared tensor</th><th>Time (µs)</th><th class="purple">Overlap</th><th class="orange">Pause</th><th class="teal">Measured</th><th>Range</th></tr></thead><tbody>'+body+'</tbody></table>'
}
export function contrast(r,j){
  const d=r.differences[j],name=names.get(d.pair[1])
  const separate=['The trial ranges favor the first condition.','The trial ranges overlap.','The trial ranges favor the second condition.'][d.disjoint+1]
  return '<b>'+names.get(d.pair[0])+' minus '+name+'</b> gives <b>'+delta(d.diff/2)+'</b> between medians. The median paired difference is '+delta(d.paired/2)+'. The second condition won '+d.wins+' of 24 pairs. '+separate+' The two predicted savings are '+delta(d.overlap)+' with overlap and '+delta(d.pause)+' with the core paused.'
}
export function explain(s) {
  const stats=s.delays.sameGrid
  const items=repeatPair(s).map((q,i)=>'<tr><th scope="row">'+(i?'192':'3,072')+'</th><td>'+us(q.pause)+'</td><td>'+us(q.time/2)+'</td><td>'+us(q.min)+'–'+us(q.max)+'</td><td>'+us(q.time/2-q.pause)+'</td></tr>').join('')
  return '<div class="scroll"><table><thead><tr><th>Context</th><th>Both models</th><th>Median</th><th>Measured range</th><th>Time missing</th></tr></thead><tbody>'+items+'</tbody></table></div>'+
    '<div class="hist-witness">A single added delay must miss at least one median by <b>'+frac(stats.median.error)+'</b>. Even if we choose the two most favorable times inside the measured ranges, the error is at least <b>'+frac(stats.ranges.error)+'</b> on one shape.</div>'
}
function init(data){
  const cards=validate(data),board=get('board'),shape=get('shape'),select=get('pair')
  board.innerHTML=cards.map(k=>opt(k,'B300 '+k)).join('')
  if(cards.includes('B'))board.value='B'
  let s
  function draw(){
    const r=s.rows.find(x=>x.id===Number(shape.value))
    const h=Number(select.value)
    get('plot').innerHTML=render(r,h)
    get('effect').innerHTML=contrast(r,h)
  }
  function choose(){
    const prev=shape.value
    s=data.boards[board.value]
    const shapes=s.rows.slice().sort((a,b)=>a.b-b.b||a.t-b.t)
    shape.innerHTML=shapes.map(r=>opt(r.id,'B = '+r.b+' · T = '+fmt(r.t))).join('')
    const def=shapes.find(x=>x.b===54&&x.t===1536)
    if(prev&&shapes.some(r=>String(r.id)===prev))shape.value=prev
    else if(def)shape.value=String(def.id)
    get('numbers').innerHTML=panel(s)
    get('answer').innerHTML=explain(s)
    draw()
  }
  select.innerHTML=data.boards[cards[0]].contrasts.map((d,i)=>opt(i,d.pair.map(x=>names.get(x)).join(' − '))).join('')
  board.onchange=choose
  shape.onchange=select.onchange=draw
  choose()
  get('wait').hidden=true
  get('main').hidden=false
}
if(typeof document!=='undefined'&&get('wait'))fetch('swap-results.json').then(r=>r.json()).then(init).catch(e=>{get('wait').textContent='Could not verify the timing records. Reload this page or use the results archive.';console.error(e)})
