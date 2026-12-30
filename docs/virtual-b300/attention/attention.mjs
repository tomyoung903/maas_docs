const $=id=>document.getElementById(id)
const n=v=>v.toLocaleString('en-US')
const us=v=>(v/1000).toFixed(3)
const percent=v=>(100*v).toFixed(2)+'%'
const dif=(a,b)=>(a>b?'+':'')+percent(a/b-1)
function require(v,msg='Invalid timing record'){if(!v)throw new Error(msg)}
export const choices={range:[128,86,false],medians:[161,132,true],batch:[121,86,false],heads:[85,73,false]}
export function stats(rows,k='ns'){
  const d=rows.map(r=>Math.abs(r[k]/r.median-1))
  return {n:rows.length,mape:d.reduce((a,b)=>a+b,0)/rows.length,within10:d.filter(v=>v<.100000000001).length,lower:rows.filter(r=>r[k]<r.median).length}
}
export function sub(rows,h,s){return rows.filter(r=>(!h||h===r.heads)&&(!s||s===r.stages))}
export function pair(rows,key,tenth){
  const [i,j,med]=choices[key], a=rows[i],b=rows[j]
  require(a.ticks<=b.ticks&&a.localTicks<=b.localTicks&&a.fastest>b.slowest)
  const l=r=>med?r.median:r.fastest, h=r=>med?r.median:r.slowest
  const bars=[a,b].map(r=>({r,lo:l(r)*(1000-tenth)/1000,hi:h(r)*(1000+tenth)/1000}))
  return {a,b,bars,med,threshold:(l(a)-h(b))/(l(a)+h(b)),possible:(1000-tenth)*l(a)<=(1000+tenth)*h(b)}
}
export function check(data){
  require(data.forecast==='6bff75e604e801b3e217444ddcbed2025f8da4d9adfb86b39e868a35377f3e97','Forecast identity changed')
  const rows=data.rows
  require(rows.length===255)
  let trials=0,issues=0,sectors=0
  for(const [id,r] of rows.entries()){
    require(r.id===id&&r.stages===r.steps.length&&r.steps.length>=1&&r.steps.length<=2)
    require(r.fastest>0&&r.fastest<=r.median&&r.median<=r.slowest)
    require(r.ns===Math.ceil(r.ticks*1000/2032)&&r.local===Math.ceil(r.localTicks*1000/2032))
    require(r.steps.reduce((s,x)=>s+x.ticks,0)===r.ticks)
    for(const s of r.steps){
      issues+=s.issues;sectors+=s.sectors
      const grid=s.blocks.reduce((v,a)=>v*a,1)
      require(Math.ceil(grid/(148*s.slots))===s.waves&&s.issues<=s.ticks*592)
    }
    trials+=r.count
  }
  require(issues===24922268496&&trials===5975&&sectors===7321477024)
  for(const [g,key] of [['all','ns'],['local','local'],['stage1','ns'],['stage2','ns'],['second','secondHat'],['first','firstHat'],['active','ns']]){
    const xs=g==='all'||g==='local'?rows:sub(rows,0,g==='stage1'?1:2)
    const vals=['second','first','active'].includes(g)?xs.map(x=>({...x,median:x[g]})):xs
    const out=stats(vals,key)
    for(const k in out)require(Math.abs(data.groups[g][k]-out[k])<1e-11,'Summary mismatch')
  }
  return rows
}
function drawComparison(rows){
  const key=$('pair').value,tenth=Math.round(10*Number($('allowed').value))
  const {a,b,bars,med,threshold,possible}=pair(rows,key,tenth)
  $('pct').textContent=(tenth/10).toFixed(1)+'%'
  const out=$('compare')
  const desc=r=>'#'+r.id+' · '+n(r.tokens)+' tokens, '+r.heads+' heads'
  const tr=r=>'<tr><td>'+desc(r)+'</td><td>'+n(r.ticks)+'</td><td>'+n(r.localTicks)+'</td><td>'+(med?n(r.median):n(r.fastest)+' – '+n(r.slowest))+'</td></tr>'
  let html='<div class="scroll"><table><thead><tr><th>One kernel per input</th><th>With link · ticks</th><th>Local · ticks</th><th>'+(med?'Median':'Recorded range')+' · ns</th></tr></thead><tbody>'+tr(a)+tr(b)+'</tbody></table></div>'
  html+='<p>Both clocks predict that <b class="blue">#'+a.id+'</b> finishes first. Every trial of <b class="purple">#'+b.id+'</b> is faster.</p>'
  html+='<div class="muted">Allowed outputs at this error, in microseconds</div>'
  const range=a.slowest*1.36
  for(const [i,x] of bars.entries()){
    html+='<div class="stripe '+(i?'purple':'blue')+'"><b>#'+x.r.id+'</b><div><i style="left:'+(x.lo/range*100)+'%;width:'+((x.hi-x.lo)/range*100)+'%"></i></div><span>'+us(x.lo)+' – '+us(x.hi)+'</span></div>'
  }
  const gap=bars[0].lo-bars[1].hi
  html+='<div class="verdict '+(possible?'good':'bad')+'"><b>'+(possible?'This pair allows a tie.':'Impossible for this pair.')+'</b> '
  html+=possible?'The two bands overlap.':'The first band starts '+us(gap)+' µs after the second ends.'
  html+=' The threshold for these two inputs is <b>'+percent(threshold)+'</b> to two decimal places.</div>'
  out.innerHTML=html
}
export function plotXY(r,k){
  return [54+Math.log2(r.tokens/32)*65,22+(.55-(r[k]/r.median-1))*260]
}
function plot(rows,k,id){
  let s='<svg viewBox="0 0 604 355" role="group" aria-label="Percentage error versus sequence length">'
  for(const v of [-50,-25,0,25,50]){
    const y=22+(.55-v/100)*260
    s+='<line x1="54" x2="574" y1="'+y+'" y2="'+y+'" stroke="'+(v?'var(--line)':'var(--muted)')+'" /><text x="43" y="'+(y+4)+'" text-anchor="end">'+v+'%</text>'
  }
  for(let i=0;i<9;i++){
    const x=54+i*65
    s+='<path d="M'+x+' 22V308" stroke="var(--line)" stroke-dasharray="3 3"/><text x="'+x+'" y="324" text-anchor="middle">'+n(32*2**i)+'</text>'
  }
  s+='<text x="314" y="349" text-anchor="middle">Tokens per sequence</text>'
  for(const r of [...rows.filter(r=>r.id!==id),rows.find(r=>r.id===id)]){
    const [x,y]=plotXY(r,k),active=r.id===id
    const label='#'+r.id+' · '+r.tokens+' tokens, '+r.heads+' heads, '+dif(r[k],r.median)
    s+='<circle role="button" tabindex="'+(active?0:-1)+'" data-id="'+r.id+'" aria-label="'+label+'" aria-pressed="'+active+'" cx="'+x+'" cy="'+y+'" r="'+(active?6.9:4.7)+'" fill="var(--'+(r.stages===2?'purple':'teal')+')"><title>'+label+'</title></circle>'
  }
  return s+'</svg>'
}
function details(r,k){
  const term=(a,b)=>'<dt>'+a+'</dt><dd>'+b+'</dd>'
  let h='<dl>'+term('Predicted',us(r[k])+' µs')+term('B300 median',us(r.median)+' µs')+term('Signed error','<b class="'+(r[k]>r.median?'orange':'blue')+'">'+dif(r[k],r.median)+'</b>')+term(r.count+' runs, µs',us(r.fastest)+' – '+us(r.slowest))+term('Total ticks',n(k==='local'?r.localTicks:r.ticks))+'</dl>'
  if(r.stages===2)h+='<div class="muted">Measured medians, µs</div><dl>'+term('Split',us(r.first))+term('Gap',us(r.gap))+term('Combine',us(r.second))+'</dl>'
  for(const [i,s] of r.steps.entries()){
    h+='<div class="muted">'+(r.stages===2?(i?'Combine':'Split'):'Attention')+' · '+s.blocks.join(' × ')+' grid</div><dl>'+term('Blocks per SM',s.slots)+term('Waves',s.waves)+term('Warp issues',n(s.issues))+term('Sector requests',n(s.sectors))+'</dl>'
  }
  return h
}
function start(rows){
  let visible=rows,id=128
  const select=$('inspect'),mode=$('clock'),heads=$('heads'),kind=$('kind')
  const options=Array.from(new Set(rows.map(r=>r.heads))).sort((a,b)=>a-b)
  for(const h of options)heads.add(new Option(h,h))
  function pick(i,keyboard=false){
    id=i;select.value=String(i)
    $('plot').innerHTML=plot(visible,mode.value,id)
    $('detail').innerHTML=details(rows[i],mode.value)
    for(const el of $('rows').children)el.classList.toggle('focus',Number(el.dataset.row)===i)
    if(keyboard)$('plot').querySelector('[aria-pressed=true]').focus({preventScroll:true})
  }
  function filter(){
    const k=mode.value,s=Number(kind.value)
    for(const opt of heads.options)opt.disabled=!sub(rows,Number(opt.value),s).length
    if(heads.selectedOptions[0]?.disabled)heads.value='0'
    visible=sub(rows,Number(heads.value),s)
    if(!visible.includes(rows[id]))id=visible[0].id
    const summary=stats(visible,k)
    $('totals').innerHTML='<span><b>'+visible.length+'</b> shapes</span><span><b>'+percent(summary.mape)+'</b> mean absolute error</span><span><b>'+summary.within10+'</b> within 10%</span><span><b>'+summary.lower+'</b> early</span>'
    select.replaceChildren(...visible.map(r=>new Option('#'+r.id+' · '+n(r.tokens)+' tokens, '+r.heads+' heads',r.id)))
    $('rows').innerHTML=visible.map(r=>'<tr data-row="'+r.id+'"><td><button type="button" data-goto="'+r.id+'">#'+r.id+'</button></td><td>'+n(r.tokens)+'</td><td>'+r.heads+'</td><td>'+r.stages+'</td><td>'+us(r.ns)+'</td><td>'+us(r.local)+'</td><td>'+us(r.median)+'</td><td class="'+(r[k]>r.median?'orange':'blue')+'">'+dif(r[k],r.median)+'</td><td>'+r.count+'</td></tr>').join('')
    pick(id)
  }
  function open(i,move){
    id=i;heads.value='0';kind.value='0';mode.value='ns';filter()
    if(move){$('charts').scrollIntoView();select.focus({preventScroll:true})}
  }
  for(const el of [mode,heads,kind])el.onchange=filter
  select.onchange=()=>pick(Number(select.value))
  $('reset').onclick=()=>open(128,false)
  $('open21').onclick=()=>open(21,true)
  $('plot').onclick=e=>{const t=e.target.closest('circle[data-id]');if(t)pick(Number(t.dataset.id))}
  $('plot').onkeydown=e=>{
    const ix=visible.indexOf(rows[id])
    const sign=({ArrowLeft:-1,ArrowUp:-1,ArrowRight:1,ArrowDown:1})[e.key]
    if(sign){e.preventDefault();pick(visible[(ix+sign+visible.length)%visible.length].id,true)}
  }
  $('rows').onclick=e=>{const v=e.target.closest('button[data-goto]');if(v){pick(Number(v.dataset.goto));$('charts').scrollIntoView();select.focus({preventScroll:true})}}
  $('pair').onchange=$('allowed').oninput=()=>drawComparison(rows)
  drawComparison(rows);filter()
  $('pending').hidden=true;$('ready').hidden=false
}
if(typeof document!=='undefined'){
  const links=[...document.querySelectorAll('.rail a[href^="#"]')]
  function active(){
    const current=links.filter(a=>$(a.hash.slice(1)).getBoundingClientRect().top<=120).pop()||links[0]
    for(const a of links)if(a===current)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current')
  }
  active();window.addEventListener('scroll',active,{passive:true})
  fetch('results.json').then(r=>{if(!r.ok)throw new Error('Download failed');return r.json()}).then(check).then(start).catch(e=>{
    $('pending').textContent='Could not load results. '+e.message+'. Download the replay below to check locally.'
    console.error(e)
  })
}
