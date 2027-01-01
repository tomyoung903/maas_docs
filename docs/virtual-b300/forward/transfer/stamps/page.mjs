import {analyze,cmp,bestPhase,value,inside} from './stamps.mjs'
const $=id=>document.getElementById(id)
const set=(id,v)=>$(id).value=String(v)
const get=id=>$(id).value
const fill=(id,items)=>$(id).replaceChildren(...items.map(([k,v])=>new Option(v,k)))
const html=(id,s)=>$(id).innerHTML=s
const show=(id,s)=>$(id).textContent=s
const assert=(ok,msg)=>{if(!ok)throw Error(msg)}
const failed=e=>{$('status').className='warning';show('status','Trace explorer stopped. '+e.message)}
const on=(id,f,how='change')=>$(id).addEventListener(how,e=>{try{f(e)}catch(err){failed(err);throw err}})
const click=(id,f)=>on(id,f,'click')
const ns=(x,d=4)=>Number(x.toFixed(d))+' ns'
const signed=x=>(x>0?'+':'')+Number(x.toFixed(4))
const label=n=>n.replaceAll('_',' ').replace(/-(\d+)x(\d+)$/,(_,a,b)=>' · '+fmt(a)+' × '+fmt(b))
const fmt=v=>Number(v).toLocaleString('en-US')
const card=(name,v,help,c='')=>'<div><span>'+name+'</span><b class="'+c+'">'+v+'</b><small>'+help+'</small></div>'
const tags=Array.from({length:5},(_,i)=>'example'+i)
const cache=new Map()
let records,now,timer
async function read(){
  const response=await fetch('events.json')
  assert(response.ok,'Missing events')
  const buf=await response.arrayBuffer()
  const hash=await crypto.subtle.digest('SHA-256',buf)
  const hex=Array.from(new Uint8Array(hash),n=>n.toString(16).padStart(2,'0')).join('')
  assert(hex==='05124102e6c79ab0c6ffcdc90e0039bd49fef05473403b4c9c1b3ea0461372fb','Event file changed')
  records=JSON.parse(new TextDecoder().decode(buf))
  assert(records.length===1120,'Expected 1,120 traces')
}
function entry(i,drop){
  const key=i*10+drop
  if(!cache.has(key))cache.set(key,analyze(records[i].events,drop))
  return cache.get(key)
}
function plot(y,q) {
  const count=y.length/2,W=830,H=245,L=54,R=W-16,T=27,U=H-36
  const max=Math.max(1.2,Math.ceil(5*value(q.radius))/5*1.12)
  const gy=v=>(T+U)/2-v*(U-T)/2/max
  let svg='<svg viewBox="0 0 '+W+' '+H+'" role="img" aria-label="Signed endpoint errors in nanoseconds by launch, from '+(max*-1).toFixed(1)+' to '+max.toFixed(1)+'"><text x="9" y="15">ns</text>'
  svg+='<rect fill="var(--teal)" fill-opacity=".10" x="'+L+'" y="'+gy(1)+'" width="'+(R-L)+'" height="'+(gy(-1)-gy(1))+'"/>'
  for(const h of (max>2.6?[Math.floor(max),1,0,-1,-Math.floor(max)]:[1,0,-1])){
    const line='M'+L+','+gy(h)+'H'+R
    svg+='<path d="'+line+'" stroke="'+(Math.abs(h)===1?'var(--teal)':'var(--muted)')+'" stroke-opacity=".45" stroke-dasharray="'+(h?'3 4':'none')+'"/><text text-anchor="end" x="43" y="'+(gy(h)+4)+'">'+signed(h)+'</text>'
  }
  for(let i=0;i<count;i++){
    const x=L+(R-L)*(i+.5)/count
    svg+='<text x="'+x+'" y="'+(U+20)+'" text-anchor="middle">'+(i+1+now.drop)+'</text>'
    const [a,b]=y.slice(2*i,2*i+2)
    svg+='<path d="M'+(x-4)+','+gy(a)+'L'+(x+4)+','+gy(b)+'" stroke="var(--muted)" stroke-width="1" stroke-opacity=".45"/>'
    for(let j=0;j<2;j++){
      const v=y[i*2+j]
      svg+='<circle cx="'+(x+(j?4:-4))+'" cy="'+gy(v)+'" r="4.25" fill="var(--'+(j?'orange':'blue')+')"><title>Launch '+(1+i+now.drop)+' '+(j?'end':'start')+' · '+signed(v)+' ns</title></circle>'
    }
  }
  html('endpoints',svg+'</svg>')
}
function bandList(){
  const {r}=now
  html('intervals',r.all.map((b,k)=>{
    const where=k===0?'Coarsest':cmp([r.h[0],2*r.h[1]],b.h)===0?'Half period':'Additional'
    return '<div class="interval"><strong>'+where+'</strong><span>'+value(b.l).toFixed(8)+' – '+value(b.h).toFixed(8)+' ns<small>Exact bounds '+b.l.join('/')+' and '+b.h.join('/')+'</small></span><button type="button" id="mark'+k+'">Try midpoint</button></div>'
  }).join(''))
  r.all.forEach((band,k)=>click('mark'+k,()=>{
    const low=Math.ceil(band.l[0]*1e6/band.l[1]),hi=Math.floor(band.h[0]*1e6/band.h[1])
    assert(low<=hi,'Interval narrower than input step')
    showManual((Math.round((hi+low)/2)/1e6))
  }))
  show('aliases',r.above.length===2?'Two distinct intervals above half the maximum survive here. Their integer labels differ.':'Only the coarsest interval lies above half the maximum for this trace.')
}
function showManual(x){
  set('period',x);set('snap','custom')
  paint()
}
function paint(){
  const {r,drop}=now
  const mode=get('snap')
  let q
  if(mode==='custom'){
    const x=$('period').valueAsNumber
    const ok=Number.isFinite(x)&&x>=15&&x<=40&&Math.abs(x*1e6-Math.round(x*1e6))<0.000001
    $('period').setAttribute('aria-invalid',String(!ok))
    if(!ok){
      show('readout','Choose a period between 15 and 40 ns, with at most six decimal places.')
      html('endpoints','');html('outcome','');html('measurements','');$('share').disabled=true
      return
    }
    q=[Math.round(x*1e6),1e6]
  }else{
    q=mode==='fixed'?[32,1]:mode==='top'?r.h:r.price.period
    set('period',Number(value(q).toFixed(6)))
  }
  $('period').setAttribute('aria-invalid','false')
  $('share').disabled=false
  const result=bestPhase(r.ts,q)
  const pass=cmp(result.radius,[1,1])<=0
  assert(pass===r.all.some(b=>inside([b.l,b.h],q)),'Interval and phase checks disagree')
  const near=Math.abs(value(q)-32)<=.004001
  set('fine',Math.round((value(q)-32)*1e6))
  $('fine').setAttribute('aria-valuetext',ns(32+Number(get('fine'))/1e6,6))
  $('fine').parentElement.classList.toggle('far',!near)
  const M=value(result.radius)
  html('outcome',card('Selected period',ns(value(q),8),q.join('/')+' ns')+
    card('Worst endpoint error',ns(M,6),pass?'All endpoints within 1 ns':'Exceeds the 1 ns allowance',pass?'teal':'orange')+
    card('Best possible error',ns(value(r.price.radius),6),'For any period ≥ 17 ns'))
  plot(result.errors,result)
  const hit=result.errors.findIndex(v=>Math.abs(v)>=M-1e-7)
  show('readout','Launch '+(drop+1+Math.floor(hit/2))+' has a limiting '+(hit%2?'end':'start')+' point. '+(pass?'The selected spacing works for this trace.':'Even after sliding the ruler, this spacing fails.')+(mode==='custom'?'':' Presets use the exact fraction above.'))
  const cells=(...a)=>'<tr><td>'+a.join('</td><td>')+'</td></tr>'
  html('measurements',r.codes.map((_,i)=>{
    const u=2*i,v=u+1
    return cells(drop+i+1,fmt(r.ts[u]),fmt(r.ts[v]),fmt(r.ts[v]-r.ts[u]),signed(result.errors[u]),signed(result.errors[v]),fmt(result.ns[v]-result.ns[u]))
  }).join(''))
}
function go(i,drop,choice='fixed',manual=32){
  set('board',records[i].board);set('op',Math.floor(i%560/16));set('shape',i%16);set('mode',drop)
  set('snap',choice);set('period',manual)
  refresh()
}
function refresh(){
  const i=(get('board')==='A'?0:560)+16*Number(get('op'))+Number(get('shape'))
  const drop=Number(get('mode'))
  now={i,drop,r:entry(i,drop)}
  bandList();paint();spread()
}
function pair(){
  const [a,b]=get('pairBoard')==='A'?[556,214]:[1085,868],d=Number(get('pairMode'))
  const u=entry(a,d),v=entry(b,d)
  assert(cmp(u.h,v.l)<0,'No conflict')
  const x=p=>100*((value(p)-32)*1000+3)/7
  let s='<div class="axis"><span>31.997 ns</span><span>32.004 ns</span></div>'
  for(const [i,r]of [[a,u],[b,v]]){
    s+='<div class="strip"><button type="button" id="link'+i+'">'+label(records[i].name)+' ↑</button>'+
      '<span>'+value(r.l).toFixed(7)+' – '+value(r.h).toFixed(7)+' ns</span></div>'+
      '<div class="axis bar"><i style="left:'+x([32,1])+'%"></i><b style="left:'+x(r.l)+'%;width:'+(x(r.h)-x(r.l))+'%"></b></div>'
  }
  html('comparison',s)
  for(const i of [a,b])click('link'+i,()=>{go(i,d,'best');location.hash='run'})
  show('separation','The gap is '+((value(v.l)-value(u.h))*1000).toFixed(3)+' picoseconds. The vertical line marks 32 ns. Choose an input to inspect it above.')
}
function counter(){
  const duration=Number(get('clockx')),phase=Number(get('clockp')),t=phase+duration
  const k=Math.floor(t/100)
  html('ticks',card('Actual duration',(duration/100).toFixed(2)+' ticks','Held fixed when phase changes')+
    card('Start phase',(phase/100).toFixed(2),'Fraction of a counter tick')+
    card('Recorded value',k+' ticks','Difference of rounded endpoints','teal'))
  const x=v=>43+736*(v-3500)/700,y=41
  let s='<svg viewBox="0 0 830 105" role="img" aria-label="The end falls '+(t/100).toFixed(2)+' ticks after the tick preceding the start"><text x="43" y="16">End position after adding start phase</text><path stroke="var(--muted)" d="M43,41H779"/>'
  for(let j=35;j<=42;j++){
    const p=x(j*100)
    s+='<path d="M'+p+',31v20" stroke="var(--muted)"/><text x="'+p+'" y="67" text-anchor="middle">'+j+'</text>'
  }
  s+='<path d="M'+x(k*100)+',42H'+x(t)+'" stroke-width="4" stroke="var(--orange)"/><circle cx="'+x(t)+'" cy="'+y+'" r="5" fill="var(--orange)"/>'+
    '<path d="M'+x(k*100)+',77l-7,9h14Z" fill="var(--teal)"/><text x="'+x(k*100)+'" y="102" text-anchor="middle" fill="var(--teal)">Recorded</text></svg>'
  html('phaseChart',s)
  const rem=duration%100,limit=(100-rem)/100
  show('phaseHelp',rem?'Below a start phase of '+limit.toFixed(2)+', the counter records '+Math.floor(duration/100)+' ticks. At that phase or above, it records '+Math.ceil(duration/100)+'.':'An integer duration yields the same code at every phase.')
  phaseButton(rem)
}
function phaseButton(rem){
  $('flip').disabled=!rem
  $('flip').title=rem?'Cross the next mark while holding the duration fixed':'Use a non-integer duration to see a change'
}
function spread(){
  const {i}=now,r=entry(i,3)
  show('which','Board '+records[i].board+' · '+label(records[i].name)+' · 21 launches. The code differences below are forced at periods ≥ 17 ns with 1 ns allowance. They are independent of the demonstration sliders.')
  const d=new Map()
  for(const x of r.codes)d.set(x,1+(d.get(x)||0))
  html('distribution',Array.from(d).sort((a,b)=>a[0]-b[0]).map(([k,n])=>{
    return '<div class="freq"><span>'+fmt(k)+' ticks</span><div><i style="width:'+100*n/21+'%"></i></div><span>'+n+' / 21</span></div>'
  }).join(''))
  const span=r.high-r.low
  html('verdict',span<=1?'<strong class="teal">A constant duration is possible.</strong> For example, '+(r.low+.5)+' ticks can produce each of these codes with a suitable starting phase.':
    '<strong class="orange">A constant duration fails.</strong> The highest and lowest codes are '+span+' ticks apart. The underlying duration would have to vary by strictly more than '+(span-2)+' ticks.')
}
async function share(){
  const url=new URL(location.href)
  url.search='';url.hash='run'
  for(const [name,x]of Object.entries({trace:now.i,skip:now.drop,spacing:get('snap')}))url.searchParams.set(name,x)
  if(get('snap')==='custom')url.searchParams.set('ns',get('period'))
  try{await navigator.clipboard.writeText(url.href);show('share','Copied')}
  catch{history.replaceState(null,'',url.href);show('share','Link in address bar')}
  clearTimeout(timer);timer=setTimeout(()=>show('share','Copy link'),1700)
}
function setup(){
  fill('op',records.slice(0,560).filter((_,i)=>i%16===0).map((r,i)=>[i,r.name.split('-')[0].replaceAll('_',' ')]))
  fill('shape',records.slice(0,16).map((r,i)=>[i,r.name.split('-').at(-1).split('x').map(fmt).join(' × ')]))
  for(const id of ['board','op','shape','mode'])on(id,refresh)
  on('snap',paint);on('period',()=>{set('snap','custom');paint()},'input')
  on('fine',()=>showManual((32+Number(get('fine'))/1e6).toFixed(6)),'input')
  for(const name of ['clockx','clockp'])on(name,counter,'input')
  for(const name of ['pairBoard','pairMode'])on(name,pair)
  click('flip',()=>{const boundary=100-Number(get('clockx'))%100;set('clockp',Number(get('clockp'))>=boundary?0:boundary);counter()})
  const samples=[[21,0,'fixed'],[214,0,'fixed'],[516,0,'best'],[431,3,'best'],[319,3,'best']]
  tags.forEach((key,i)=>click(key,()=>go(...samples[i])))
  for(const [key,i]of [['stable',0],['slight',516],['extreme',319]])click(key,()=>go(i,3,'best'))
  click('share',share)
  const p=new URL(location.href).searchParams
  const i=Number(p.get('trace')??214),q=Number(p.get('ns')??32),mode=p.get('spacing')
  go(Number.isInteger(i)&&i>=0&&i<records.length?i:214,p.get('skip')==='3'?3:0,
    ['custom','best','top','fixed'].includes(mode)?mode:'fixed',q>=15&&q<=40?q:32)
  counter();pair()
  const links=Array.from(document.querySelectorAll('.rail a[href^="#"]'))
  const focus=()=>{
    const v=links.filter(a=>document.querySelector(a.hash).getBoundingClientRect().top<160).at(-1)||links[0]
    for(const x of links)if(x===v)x.setAttribute('aria-current','location');else x.removeAttribute('aria-current')
  }
  window.addEventListener('scroll',focus,{passive:true})
  focus();show('status','')
}
try{await read();setup()}catch(e){failed(e);throw e}
