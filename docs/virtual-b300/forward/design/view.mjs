import {cases,run,interval,sequences,size,oracle,requireValid} from '../build/choices.mjs'
import {frozen,fmt,name,labels} from '../forecast.mjs'
const $=k=>document.getElementById(k)
const put=(k,v)=>$(k).textContent=v
const show=(k,v)=>$(k).innerHTML=v
let book,margin=46,mode='adaptive',log=[]
const caseName=row=>name(row)+' · '+fmt(row.tiles)+(row.tiles===1?' block':' blocks')
const href=(row,law='D')=>'../?case='+encodeURIComponent(row.key)+'&rule='+law+'#run'
const card=key=>book.get(cases[key])
const list=keys=>keys.map(s=>'<b class="blue">'+s+'</b>').join(' · ')
function fail(e){$('fault').hidden=false;put('fault',e?.message||String(e))}
function updateOverlap(){
  const r=book.get($('joint').value)
  const t=oracle(r,margin)
  show('counter',`Both <a href="${href(r,'DS')}">DS (${fmt(r.ns.DS)} ns)</a> and <a href="${href(r,'S')}">S (${fmt(r.ns.S)} ns)</a> accept <b>${fmt(t)} ns</b>. This is one possible answer, chosen by the proof.`)
}
function overlap(){
  const r=card('strong')
  requireValid([...book.values()].filter(x=>interval(x.ns.DS,66)[1]<interval(x.ns.S,66)[0]||interval(x.ns.S,66)[1]<interval(x.ns.DS,66)[0]).length===1,'Unexpected number of separating cases')
  const offsets=[-2,-1,0,1,2,3]
  const axis='<div class="cells"><b>Margin</b>'+offsets.map(d=>'<span>'+fmt(1408+d)+'</span>').join('')+'</div>'
  let rows=''
  for(const e of [66,67]){
    const a=interval(r.ns.DS,e)[1],b=interval(r.ns.S,e)[0]
    rows+=`<div class="cells"><b>${e} ns</b>`+offsets.map(d=>{
      const n=1408+d
      const both=n>=b&&n<=a
      return `<span class="${both?'mix':n<=a?'one':'twoRule'}">${both?'Both':n<=a?'DS':'S'}</span>`
    }).join('')+'</div>'
  }
  show('intersection',axis+rows)
  put('overlap','At 66 ns, DS ends at 1,408 ns and S starts at 1,409 ns. At 67 ns, both accept 1,408 and 1,409 ns.')
}
function chart(row,s){
  const all=s.left.map(k=>({k,ns:row.ns[k],range:interval(row.ns[k],margin)}))
  const min=Math.min(...all.map(x=>x.range[0])),max=Math.max(...all.map(x=>x.range[1]))
  const threshold=!log.length?sequences(mode,margin).threshold:null
  const point=x=>100*(x-min)/(max-min)
  const marks=[min,Math.floor((max+min)/2),max]
  const axis=`<div class="bound head"><span>Rule</span><div class="ruler">${marks.map(x=>`<span style="left:${point(x)}%">${fmt(x)}</span>`).join('')}</div><span>Allowed ns</span></div>`
  const rows=all.map(({k,ns,range:[a,b]})=>{
    const split=threshold&&min<=threshold&&threshold<=max?`<i class="split" style="left:${point(threshold)}%"></i>`:''
    return `<div class="bound"><a title="${labels[k]} · ${fmt(ns)} ns" href="${href(row,k)}">${k}</a>
      <div class="railBar"><i class="band" style="left:${point(a)}%;width:${point(b)-point(a)}%"></i><i class="target" style="left:${point(ns)}%"></i>${split}</div>
      <span>${fmt(a)}–${fmt(b)}</span></div>`
  }).join('')
  show('bands',axis+rows)
  $('branchKey').hidden=!threshold
  put('desc',threshold?'If more than one rule remains, use the lower branch for a reading at or below '+fmt(threshold)+' ns and the upper branch above it.':'Time runs left to right in ns. Select a rule to replay its prediction.')
}
function draw(){
  const total=size(mode,margin)
  put('slack',margin+' ns')
  $('margin').setAttribute('aria-valuetext',margin+' extra nanoseconds')
  $('undo').disabled=$('reset').disabled=!log.length
  for(const b of $('offsets').children)b.setAttribute('aria-pressed',String(+b.dataset.value===margin))
  for(const tr of $('bounds').children)tr.classList.toggle('focus',+tr.dataset.low<=margin&&margin<=+tr.dataset.high)
  put('hint','')
  $('ns').value=''
  if(total===Infinity){
    $('next').hidden=true;$('unsure').hidden=false
    put('record','');put('strategy','')
    show('tracker','<b class="orange">No guarantee</b> · Even 1,134 cases can leave two rules.')
    updateOverlap()
    return
  }
  $('unsure').hidden=true
  const s=run(book,mode,margin,log.map(q=>q.t))
  const seq=sequences(mode,margin)
  const label=mode==='fixed'?'Fixed':'Adaptive'
  const pick=k=>`<a href="${href(card(k))}">${caseName(card(k))}</a>`
  const plan=seq.fixed?seq.fixed.map(pick).join(' → '):
    `${pick(seq.first)} → if still tied, use ${pick(seq.low[0])} at or below ${fmt(seq.threshold)} ns or ${pick(seq.high[0])} above it.${total===3?' Finish with '+pick('tiny')+' if needed.':''}`
  show('strategy',`<details><summary>${label} plan · at most ${total} cases</summary><p>${plan}</p></details>`)
  const remaining=s.left.length
  show('tracker',remaining>1?`<b>${remaining} rules remain</b> · ${list(s.left)}`:
    remaining===1?`<b class="teal">Only ${s.left[0]} fits</b> · Check this rule against the other cases.`:
    '<b class="orange">No rule fits.</b> These readings reject all six at this allowance.')
  show('record',s.log.map((z,i)=>`<div><span>${i+1}. ${caseName(book.get(z.caseId))}</span><span class="muted">${log[i].source}</span><b>${fmt(z.t)} ns</b><span>${z.left.length} left</span></div>`).join(''))
  $('next').hidden=!s.next
  if(!s.next)return
  const row=card(s.next)
  put('step',`Case ${log.length+1} of up to ${total}`)
  put('case',name(row))
  put('dims',`${fmt(row.tiles)} ${row.tiles===1?'block':'blocks'} · ${fmt(row.tiles*1024)} values`)
  $('open').href=href(row,s.left[0])
  chart(row,s)
  show('examples',s.left.map(k=>`<button type="button" data-law="${k}" title="Try ${labels[k]}">${k} · ${fmt(row.ns[k])} ns</button>`).join(''))
}
function enter(t,source){
  const newLog=[...log,{t,source}]
  try{run(book,mode,margin,newLog.map(z=>z.t))}
  catch(e){put('hint',e.message);return}
  log=newLog;draw()
}
function update(e,m){
  $('margin').value=margin=e;$('mode').value=mode=m;log=[];draw()
}
async function setup(){
  book=await frozen()
  for(const r of [...book.values()].sort((a,b)=>a.op.localeCompare(b.op)||a.tiles-b.tiles))$('joint').add(new Option(caseName(r),r.key))
  $('joint').value=cases.strong
  show('offsets',[0,1,32,46,47,54,55,66,67].map(v=>`<button data-value="${v}" type="button">${v} ns</button>`).join(''))
  $('mode').disabled=$('margin').disabled=false
  $('mode').onchange=()=>update(margin,$('mode').value)
  $('margin').oninput=()=>update(+$('margin').value,mode)
  $('offsets').onclick=e=>{if(e.target.dataset.value)update(+e.target.dataset.value,mode)}
  $('joint').onchange=updateOverlap
  $('reading').onsubmit=e=>{e.preventDefault();enter($('ns').valueAsNumber,'Entered')}
  $('examples').onclick=e=>{
    const k=e.target.dataset.law
    if(!k)return
    const q=run(book,mode,margin,log.map(z=>z.t))
    enter(card(q.next).ns[k],'Simulated '+k)
  }
  $('undo').onclick=()=>{log.pop();draw()}
  $('reset').onclick=()=>{log=[];draw()}
  const url=new URLSearchParams(location.search)
  const value=url.get('extra')
  overlap()
  update(value!==null&&/^\d+$/.test(value)&&+value<=67?+value:46,url.get('mode')==='fixed'?'fixed':'adaptive')
  const nav=Array.from(document.querySelectorAll('nav a[href^="#"]'))
  function mark(){
    let here=nav[0]
    for(const el of nav)if($(el.hash.slice(1)).getBoundingClientRect().top<115)here=el
    if(scrollY+innerHeight>=document.documentElement.scrollHeight-2)here=nav.at(-1)
    for(const el of nav)if(el===here)el.setAttribute('aria-current','location');else el.removeAttribute('aria-current')
  }
  addEventListener('scroll',mark,{passive:true})
  if(location.hash&&$(location.hash.slice(1)))$(location.hash.slice(1)).scrollIntoView()
  mark()
}
setup().catch(e=>{fail(e);throw e})
