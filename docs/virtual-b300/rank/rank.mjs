import {readings,boardSummary,crossing} from './measured.mjs'
import {fmt,pc,signed,us,stats,pair,lane,widths,clocks,validate} from './schedules.mjs'
const $=id=>document.getElementById(id)
const hours=['Wait for a wave','Refill each SM']
const bar=(v,total,cls)=>'<div class="rk-track"><i class="'+cls+'" style="width:'+(100*v/total).toFixed(5)+'%"></i></div>'
export function overview(rows,d,n,link){
  const cases=pair(rows,d,n)
  const [x,y]=cases
  const arm=[link+'0',link+'R']
  const measured=cases.every(r=>r.time>0)
  const max=Math.max(...cases.flatMap(r=>[...arm.map(k=>r.ns[k]),r.time||0]))
  const html=arm.map((k,i)=>{
    const cls=i?'teal':'purple'
    return '<div class="rk-row"><div class="rk-label"><strong class="'+cls+'">'+hours[i]+'</strong><b>'+signed(y.ns[k]/x.ns[k]-1,1)+'</b></div>'+
      cases.map(r=>'<span>'+r.t+' rows</span>'+bar(r.ns[k],max,cls)+'<b class="'+cls+'">'+us(r.ns[k])+'</b>').join('')+'</div>'
  }).join('')
  const obs=measured?'<div class="rk-row"><div class="rk-label"><strong>Measured</strong><b>'+signed(y.time/x.time-1,1)+'</b></div>'+cases.map(r=>'<span>'+r.t+' rows</span>'+bar(r.time,max,'rr-observed')+'<b>'+us(r.time)+'</b>').join('')+'</div>':''
  return html+obs+'<p class="eq">Two extra rows add <b>'+fmt(y.issues-x.issues)+' warp instructions</b> ('+signed(y.issues/x.issues-1)+'). The wave count goes from '+Math.ceil(x.t/148)+' to '+Math.ceil(y.t/148)+'.</p>'
}
export function figure(entry){
  const {r,traces,id,max,passes}=entry
  return traces.map(({log,t,sm,a,b,idle,ns},j)=>{
    const scale=500/max
    const z=x=>(x*scale).toFixed(3)
    let rect='',hi=''
    for(const [i,[unit,start,done]] of log.entries()){
      const line='<rect x="'+z(start)+'" y="'+(unit*2)+'" width="'+z(done-start)+'" height="1.84" data-row="'+i+'" class="rk-p'+passes[i]+'"><title>Block '+i+' · SM '+unit+' · '+fmt(start)+'–'+fmt(done)+' ticks</title></rect>'
      rect+=line
      if(i===id)hi='<rect class="rk-focus" x="'+z(start)+'" y="'+(unit*2-1)+'" width="'+z(done-start)+'" height="4" pointer-events="none"/>'
    }
    const axis=[0,1,2,3,4].map(k=>'<path d="M'+k*125+' 0v296" />').join('')
    const parts=[]
    for(let i=0;i<r.t;i++)if(log[i][0]===sm)parts.push('<span class="'+(i===id?'rk-chosen':'')+'">#'+i+'</span>')
    return '<article><div class="rk-panel"><strong class="'+(j?'teal':'purple')+'">'+hours[j]+'</strong><b>'+us(ns)+'</b></div>'+
    '<svg viewBox="-2 -3 504 302" aria-label="'+hours[j]+', simulated block schedule. Block '+id+' runs on SM '+sm+' from tick '+a+' to '+b+'." role="img" class="rk-wave"><g class="rk-grid">'+axis+'</g>'+rect+hi+'</svg>'+
    '<div class="rk-axis"><span>0</span><span>'+fmt(Math.round(max/2))+'</span><span>'+fmt(max)+' ticks</span></div>'+
    '<div class="rk-path"><span>SM '+sm+'</span><div>'+parts.join(' <span>→</span> ')+'</div></div>'+
    '<dl class="rk-desc"><dt>Block '+id+'</dt><dd>'+fmt(a)+'–'+fmt(b)+' ticks</dd><dt>Total time</dt><dd>'+fmt(t)+' ticks</dd><dt>Idle share across SMs</dt><dd>'+pc(idle/(148*t),1)+'</dd></dl></article>'
  }).join('')
}
export function statement(e){
  const {passes,id,traces:[x,y]}=e
  const difference=x.a-y.a
  const count=passes[id]
  return '<b>Block '+id+'</b> needs '+count+' selection pass'+(count===1?'':'es')+'. With refill it begins '+
    (!difference?'at the same tick':('<b class="teal">'+fmt(Math.abs(difference))+' ticks '+(difference>0?'earlier':'later')+'</b>'))+
    '. It runs for '+fmt(y.b-y.a)+' ticks, compared with '+fmt(x.b-x.a)+' when it waits for a wave.'
}
export function distribution(rows){
  return [148,296].map(n=>'<tr><th>'+(n-1)+' → '+(n+1)+'</th>'+
    ['stream0','streamR','local0','localR'].map(k=>{
      const [a,b,c]=stats(rows,n,k)
      return '<td><b>'+signed(b,1)+'</b><small>'+signed(a,1)+' to '+signed(c,1)+'</small></td>'
    }).join('')+'</tr>').join('')
}
export function table(rows,d,group){
  const a=rows.filter(r=>(!d||r.d===d)&&(group==='all'||r.fresh===(group==='new')))
  return a.map(r=>'<tr><th>'+fmt(r.d)+'</th><td>'+fmt(r.t)+'</td><td>'+(r.fresh?'New':'Familiar')+'</td><td>'+r.passes.map(fmt).join(' / ')+'</td><td>'+fmt(r.issues)+'</td>'+
     (r.time?'<td><b>'+us(r.time)+'</b><small>'+us(r.lo)+'–'+us(r.hi)+'</small></td><td class="purple">'+pc(Math.abs(r.ns.stream0/r.time-1))+'</td><td class="teal">'+pc(Math.abs(r.ns.streamR/r.time-1))+'</td>':'')+
     clocks.slice(0,4).map((k,i)=>'<td class="'+(i===0?'purple':i===2?'teal':'')+'">'+us(r.ns[k])+'</td>').join('')+'</tr>').join('')
}
function start(data,visits,report){
  validate(data,visits)
  const set=readings(data,report),board=$('rr-board'),mode=$('rr-mode'),at=$('rr-bound')
  for(const id of Object.keys(set))board.add(new Option('B300 · board '+id,id))
  let selected=set[board.value],rows=selected.rows
  function updateCross(){
    const x=crossing(selected,+at.value,mode.value,+width.value)
    $('rr-plot').innerHTML=x.plot
    $('rr-chart-text').innerHTML=x.note
    $('rr-chosen').innerHTML=x.detail
    $('rr-unit').textContent=mode.value==='extra'?'Extra nanoseconds':'Change in time'
  }
  const width=$('rk-width'),cut=$('rk-cut'),end=$('rk-end'),link=$('rk-link'),block=$('rk-block'),filter=$('rk-filter'),subset=$('rk-subset')
  for(const d of widths)for(const select of [width,filter])select.add(new Option(fmt(d),String(d)))
  width.value='4096'
  function draw(){
    const value=lane(rows,visits,+width.value,+cut.value,end.value==='after',link.value,+block.value)
    $('rk-number').textContent=block.value
    $('rk-charts').innerHTML=figure(value)
    $('rk-description').innerHTML=statement(value)
  }
  function refresh(plan=true){
    const n=+cut.value,after=end.value==='after'
    const total=after?n+1:n-1
    $('rk-example').innerHTML=overview(rows,+width.value,n,link.value)
    $('rk-count').textContent=total+' blocks'
    block.max=String(total-1)
    if(plan)block.value=block.max
    draw()
  }
  block.addEventListener('input',draw)
  $('rk-charts').addEventListener('click',e=>{
    const node=e.target.closest('[data-row]')
    if(node){block.value=node.dataset.row;draw()}
  })
  $('rk-last').onclick=()=>{block.value=block.max;draw()}
  end.onchange=()=>refresh()
  cut.onchange=()=>{at.value=cut.value;refresh();updateCross()}
  at.onchange=()=>{cut.value=at.value;refresh();updateCross()}
  mode.onchange=updateCross
  width.onchange=()=>{refresh(false);updateCross()}
  link.onchange=()=>refresh(false)
  $('rr-plot').addEventListener('click',e=>{
    const node=e.target.closest('[data-width]')
    if(!node)return
    width.value=node.dataset.width
    refresh();updateCross()
    $('rr-plot').querySelector('[data-width="'+width.value+'"]').focus({preventScroll:true})
  })
  const render=()=>{
    $('rk-table').innerHTML=table(rows,+filter.value,subset.value)
    $('rk-shown').textContent=$('rk-table').rows.length+' shapes'
    $('rk-table').closest('.scroll').scrollTop=0
  }
  filter.onchange=subset.onchange=render
  $('rk-distribution').innerHTML=distribution(rows)
  $('rk-lock').textContent=data.seal
  $('rk-archive').textContent=data.archive
  function chooseBoard(){
    selected=set[board.value];rows=selected.rows
    const s=boardSummary(selected)
    $('rr-kpis').innerHTML=s.kpis
    $('rr-table').innerHTML=s.table
    $('rr-summary').innerHTML=s.txt
    $('rr-digest').textContent=selected.source
    $('rr-caption').textContent='Board '+selected.id+' · 249 shapes · '+fmt(selected.trials)+' timed launches'
    refresh();render();updateCross()
  }
  board.onchange=chooseBoard;chooseBoard()
  $('rk-wait').hidden=true;$('rk-interactive').hidden=false
  const entries=[...document.querySelectorAll('.rail a[href^="#"]')]
  const track=()=>{
    let current=entries[0]
    for(const a of entries)if($(a.hash.slice(1)).getBoundingClientRect().top<112)current=a
    for(const a of entries)if(a===current)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current')
  }
  addEventListener('scroll',track,{passive:true});track()
}
if(typeof document!=='undefined'){
  Promise.all(['rank.json','slots.json','rank-results.json'].map(f=>fetch(f).then(r=>{if(!r.ok)throw Error('HTTP '+r.status);return r.json()})))
  .then(x=>start(...x)).catch(e=>{$('rk-wait').textContent='Could not verify the forecasts and hardware measurements. Refresh this page or use the offline replay.';console.error(e)})
}
