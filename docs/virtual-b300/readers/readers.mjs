import {fmt,pr,tid,warps,bench,checked,lengths} from './evidence.mjs'
const $=id=>document.getElementById('rd-'+id)
const signed=t=>t===0?'0':(t>0?'+':'−')+fmt(Math.abs(t))
const range=(a,b)=>a===b?fmt(a):fmt(a)+'–'+fmt(b)
const plural=(n,s)=>fmt(n)+' '+s+(n===1?'':'s')
export function scores(d){
  const {unit,shared}=d.scores.all,r=d.robust.robust.all.unit
  const kpis=[
    ['#results','Four paths',pr(unit.error),'Mean absolute error'],
    ['#results','Single path',pr(shared.error),'Mean absolute error'],
    ['#choose','Over all repeats',pr(r.peak),'Largest four-path error']]
    .map(([h,a,b,c])=>'<a href="'+h+'">'+a+'<b>'+b+'</b><small>'+c+'</small></a>').join('')
  const bands=[1,2,3].map(i=>{
    const u=d.rank[i]
    return '<tr><th>'+i+'</th><td>'+fmt(u.n)+'</td><td>'+fmt(i*16384)+'</td><td>'+range(u.lo,u.hi)+'</td><td>'+pr(d.scores[['','single','pair','triple'][i]].unit.error)+'</td></tr>'
  }).join('')
  const {third}=d.scores
  const text='All 4,095 reader combinations ran three times. The 3,840 combinations involving a new warp had a mean absolute error of <b>'+pr(third.unit.error)+'</b> with four paths and '+pr(third.shared.error)+' with one.'
  const uncertainty='For four paths the possible mean ranges from '+(Math.floor(r.bounds[0]*1e5)/1e3).toFixed(3)+'% to '+(Math.ceil(r.bounds[1]*1e5)/1e3).toFixed(3)+'%. The tight uniform bound is '+fmt(d.ppm)+' parts per million.'
  const z=d.lines
  const lines='We ran 41 masks at five instruction widths and five loop lengths. Of 205 cases, <b>'+z.filter(s=>s.integer>0).length+' ruled out every fixed integer period</b> with a constant offset. Even allowing fractional periods and offsets, '+z.filter(s=>s.best>0).length+' still failed. Only <b>'+z.filter(s=>s.best>1).length+'</b> failed when we widened each timing interval by one tick on both sides.'
  const gap=Math.max(...z.map(s=>s.best)),integer=Math.max(...z.map(s=>s.integer))
  const limits=' Across these cases, the worst required tolerance is <b>'+fmt(integer)+' ticks</b> with an integer period and offset, and <b>'+fmt(gap)+' ticks</b> when both may be fractional.'
  const [a,b]=[d.certificates['4'].robust,d.certificates['12'].robust]
  const separate='At width 32, the six-test design excluded sharing at every integer limit through <b>'+a+' bytes per tick per path</b>, even using the slowest repeat of each test. The nine-test design reached '+b+'. These are limits on what the tests can distinguish. The full set of '+fmt(d.counts.total)+' observations requires at least <b>'+fmt(d.limits.aggregate.minimum)+' bytes per tick in aggregate</b>, or <b>'+d.limits.local.minimum+' per path</b> under the proposed grouping, after omitting two rounds per active warp.'
  return {stats:kpis,detail:text,bands,uncertainty,affine:lines+limits,separation:separate}
}
export function timing(v){
  const bar=(a,t,c)=>'<div class="rd-timing"><span>'+a+'</span><div class="rd-track"><i style="--tint:var(--'+c+');width:'+(100*t/Math.max(49152,v.y))+'%"></i></div><b>'+fmt(t)+' ticks</b></div>'
  return bar('B300 median',v.y,'blue')+bar('Four paths',v.unit,'teal')+bar('One shared path',v.shared,'orange')+
    '<p class="rd-annotation">Three runs spanned <b>'+range(v.lo,v.hi)+' ticks</b>. The four-path error was <b>'+pr(v.err)+'</b>. The single-path error was <b>'+pr(v.err2)+'</b>.</p>'
}
export function interpolation(x){
  const series=x.offset,lo=Math.min(...series.flat()),hi=Math.max(...series.flat())
  const width=Math.max(1,hi-lo)+4,left=lo-2
  const intervals=series.map(([a,b],i)=>'<div class="rd-interval"><span>'+fmt(lengths[i])+'</span><div class="rd-band"><b style="left:'+(100*(a-left)/width)+'%;width:'+(100*(b-a)/width)+'%"></b></div><span>'+signed(a)+(a===b?'':' to '+signed(b))+'</span></div>').join('')
  const exact=x.frac[1]===1?plural(x.frac[0],'tick'):x.frac.join('/')+(x.best>1?' ticks':' of a tick')
  const z=x.integer===0?'A startup offset of <b>'+signed(x.lo)+' ticks</b> works at all five lengths.':'The common offset would need to be at least <b>'+signed(x.lo)+'</b> and at most <b>'+signed(x.hi)+'</b> ticks. No integer period works. Widening both ends by <b>'+plural(x.integer,'tick')+'</b> is enough.'
  const verdict=z+(x.integer===0?'':x.best===0?' Allowing fractional periods also resolves this conflict.':' Even allowing fractions, the minimum widening is <b>'+exact+'</b>.')
  return {intervals,verdict,key:'Mask '+tid(x.m)+' · measured minus '+x.k+' ticks × rounds'}
}
function hexPair(a,b){
  return [...a].map((x,i)=>x===b[i]?x:'<mark>'+x+'</mark>').join('')
}
export function bitView(pair){
  const {a,b,u,v,flips}=pair
  function row(id,src,other){
    return '<div class="rd-caption"><b>Program '+id+'</b><span>Dependency interval · '+src.span+' ticks</span></div><div class="rd-slots">'+src.ids.map((z,i)=>{
      const on=src.edge.i<=i&&i<=src.edge.j,alt=z!==other.ids[i],description='Load '+(i+1)+', slot '+z+(alt?', changed':'')+(on?', inside a longest interval':'')
      return '<i aria-label="'+description+'" title="'+description+'" class="'+(on?'rd-on':'')+(alt?' rd-changed':'')+'">'+z+'</i>'
    }).join('')+'</div>'
  }
  const j=17,words=flips?'<p>Final load at byte '+fmt(u.pc+16*j)+' in each kernel</p><div class="rd-word">'+hexPair(u.words[j],v.words[j])+'<br>'+hexPair(v.words[j],u.words[j])+'</div>':''
  const desc=flips===1?'Bit 110 changes the final producer slot from 3 to 2. The first load waits for slot 2. No other bit differs across the two 20-instruction loops.':flips?'The final two loads exchange slots 2 and 5. That changes six bits in total. The first load still waits for slot 2.':'All 2,560 bits of these loops match. We predict equal periods even though their setup code differs.'
  const implication=flips?' The second program can take up to <b>'+(v.span-u.span)+' more ticks per round</b> under the shared-delay rule.':''
  return row(a,u,v)+row(b,v,u)+'<p>'+desc+implication+'</p>'+words
}
function display({boards,assays}){
  let board=boards.B,mask=7
  const hw=$('board'),cases=$('case'),width=$('width'),grid=$('grid')
  for(const name of Object.keys(boards))hw.add(new Option('B300 · board '+name,name))
  hw.value='B'
  for(const w of [8,16,32,64,128])width.add(new Option(w+' words',w))
  function show(){
    const n=bench(board,mask)
    for(let j=0;j<4;j++){
      const path=$('col-'+j)
      path.classList.toggle('rd-top',n.counts[j]===n.peak)
      path.querySelector('strong').textContent=plural(n.counts[j],'reader')
    }
    for(const button of grid.querySelectorAll('button')){
      const active=Boolean(mask>>button.dataset.w&1)
      button.setAttribute('aria-pressed',active)
      button.setAttribute('aria-disabled',active&&n.ids.length===1)
    }
    for(const b of document.querySelectorAll('[data-select]'))b.setAttribute('aria-pressed',+b.dataset.select===mask)
    $('mask').textContent=tid(mask)+' · '+plural(n.ids.length,'warp')+' · '+4*n.ids.length+' MiB read'
    $('size').textContent='Busiest path · '+plural(n.peak,'reader')
    $('times').innerHTML=timing(n)
  }
  grid.innerHTML=Array.from({length:4},(_,j)=>'<div class="rd-column" id="rd-col-'+j+'"><small>Path '+(j+1)+'</small>'+[j,j+4,j+8].map(i=>'<button data-w="'+i+'" aria-label="Warp '+i+' on path '+(j+1)+'">'+i+'</button>').join('')+'<strong></strong></div>').join('')
  for(const b of grid.querySelectorAll('button'))b.onclick=()=>{const k=mask^(1<<b.dataset.w);if(k){mask=k;show()}}
  for(const b of document.querySelectorAll('[data-select]'))b.onclick=()=>{mask=+b.dataset.select;show()}
  function line(){
    const q=board.lines.find(r=>r.w===+width.value&&r.m===+cases.value)
    for(const [k,v]of Object.entries(interpolation(q)))$(k).innerHTML=v
  }
  function setCases(preferred=+cases.value){
    cases.replaceChildren()
    for(const x of board.lines.filter(x=>x.w===+width.value).sort((a,b)=>a.m-b.m))
      cases.add(new Option(warps(x.m).join(', ')+' · '+tid(x.m),x.m))
    if([...cases.options].some(o=>+o.value===preferred))cases.value=preferred
    line()
  }
  function worst(){
    const z=board.lines.reduce((a,b)=>a.best>=b.best?a:b)
    width.value=z.w;setCases(z.m)
  }
  function update(){
    board=boards[hw.value]
    for(const [id,val]of Object.entries(scores(board)))$(id).innerHTML=val
    show();worst()
  }
  function pick(index){
    for(const b of document.querySelectorAll('[data-compare]'))b.setAttribute('aria-pressed',+b.dataset.compare===index)
    $('bits').innerHTML=bitView(assays[index])
  }
  for(const b of document.querySelectorAll('[data-compare]'))b.onclick=()=>pick(+b.dataset.compare)
  hw.onchange=update;width.onchange=()=>setCases();cases.onchange=line;$('worst').onclick=worst
  pick(0);update()
  $('load').hidden=true;$('panel').hidden=false
  // A fragment can be requested before the certificate and readings load.
  const dest=document.getElementById(location.hash.slice(1))
  if(dest&&$('panel').contains(dest))dest.scrollIntoView({block:'start'})
}
if(typeof document!=='undefined'){
  const read=k=>fetch(k+'.json').then(r=>{if(!r.ok)throw Error('HTTP '+r.status);return r.json()})
  Promise.all([read('triple-results'),read('control')]).then(([a,b])=>display(checked(a,b))).catch(e=>{
    $('load').textContent='Could not validate the complete dataset. Use the replay packages below.';console.error(e)
  })
}
