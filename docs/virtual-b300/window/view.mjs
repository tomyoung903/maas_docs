import {machine,preset,ensure,denominator as D,hbm as H,l2 as L} from './window.mjs'
const $=id=>document.getElementById(id)
const fmt=x=>x.toLocaleString('en-US')
const num=(x,n=3)=>x.toLocaleString('en-US',{minimumFractionDigits:n,maximumFractionDigits:n})
const xml='http://www.w3.org/2000/svg'
const set=(id,s)=>$(id).textContent=s
const uniform=c=>Array(148).fill(c)
const examples={base:uniform(347),near:uniform(32),single:uniform(144),pair:preset(105,31,0),
  winner:preset(81,37,18),one:[...Array(147).fill(32),16]}
let sim,limits=[],undo=[],current,series=[],rows=[],pin,focusX,focusY,axis
function make(tag,label,parent){
  const e=document.createElement(tag)
  e.textContent=label
  if(parent)parent.append(e)
  return e
}
function vector(name,attrs,txt=''){
  const el=document.createElementNS(xml,name)
  for(const [n,v]of Object.entries(attrs))el.setAttribute(n,v)
  el.textContent=txt;$('suffix').append(el);return el
}
function shape(x){return x.map((s,i)=>Math.min(Math.floor(s/16),i<136?28:24))}
function compress(v){
  const a=[]
  for(const n of v){
    const last=a.at(-1)
    if(last&&last[0]===n)last[1]++
    else a.push([n,1])
  }
  return a.map(([s,c])=>s+(c===1?'':'x'+c)).join('.')
}
function expand(p){
  ensure(p.length<=1600,'bad link')
  const values=[]
  for(const v of p.split('.')){
    ensure(/^[1-9][0-9]{1,6}(x[1-9][0-9]{0,2})?$/.test(v),'invalid capacities')
    const [s,c=1]=v.split('x').map(Number)
    ensure(values.length+c<=148&&s>=16&&s<=1000000,'invalid capacity')
    for(let i=0;i<c;i++)values.push(s)
  }
  ensure(values.length===148,'link needs 148 SMs')
  return values
}
function spread(q){
  const sizes=new Map()
  for(const v of q)sizes.set(v,(sizes.get(v)||0)+1)
  const list=[...sizes].sort((a,b)=>a[0]-b[0])
  return list.length>6?list.length+' distinct limits · '+list[0][0]+'–'+list.at(-1)[0]+' slots':
    list.map(([k,n])=>fmt(n)+' × '+k).join('   ·   ')+' slots'
}
function tone(n){
  if(n===1)return ['#674423','#ffdc9f']
  if(n===2)return ['#522841','#ffbadb']
  if(n===9)return ['#134747','#74ede1']
  if(n===12)return ['#183d68','#9bd0ff']
  if(n===17)return ['#422e64','#dcb5ff']
  return ['hsl('+(185+3*n)+' 36% 23%)','hsl('+(185+3*n)+' 87% 85%)']
}
const cells=[]
function grid(){
  for(let k=1;k<=28;k++)$('paint').append(new Option(k+' slot'+(k>1?'s':''),k))
  $('paint').value='9'
  for(let i=0;i<148;i++){
    const button=make('button','',i<136?$('seven'):$('six'))
    button.addEventListener('click',()=>update(limits.map((s,n)=>n===i?Number($('paint').value)*16:s)))
    button.setAttribute('aria-describedby','paintHelp')
    cells.push(button)
  }
}
function draw(q){
  const k=shape(q)
  for(const [i,e]of cells.entries()){
    const [bg,fg]=tone(k[i])
    e.style.setProperty('--cell',bg);e.style.setProperty('--ink',fg)
    e.textContent=k[i]
    e.title='SM '+i+' · '+q[i]+' sectors · '+k[i]+' effective slot'+(k[i]>1?'s':'')
    e.setAttribute('aria-label',e.title+'. Select to change.')
  }
  set('group7',spread(k.slice(0,136)));set('group6',spread(k.slice(136)))
  const p=sim.replay(q)
  const r=sim.replay(q,false)
  ensure(p.ticks===r.ticks&&p.ticks>=2750&&p.ticks<=8837,'duration')
  const low=p.ns<=2333,err=low?2592-p.ns:p.ns-2656
  ensure(low||p.ns>=3756,'timing gap')
  const share=k.slice(0,136).filter(x=>x===2).length
  ensure((p.ns===2333)===(share>=133&&Math.min(...k)>=2),'best match criterion')
  current=p
  set('time',fmt(p.ns)+' ns');set('ticks',fmt(p.ticks)+' ticks at 2,032 MHz')
  set('miss',fmt(err)+' ns');set('direction',num(100*err/(low?2592:2656))+'% '+(low?'below the minimum':'above the maximum'))
  const backend=Math.ceil(p.back/D)
  set('last',backend>p.drain?'Store queue':backend<p.drain?'Local issue':'Same tick')
  set('winnerText','SM '+fmt(p.drain)+' · Stores '+fmt(backend)+' ticks')
  document.querySelector('.track').style.setProperty('--x',((p.ns-1354)/2995*100)+'%')
  const by=compress(q)
  for(const b of document.querySelectorAll('[data-example]'))b.setAttribute('aria-pressed',String(by===compress(examples[b.dataset.example])))
  $('capacity').value=q.every(z=>z===q[0])?q[0]:''
  $('capacity').placeholder='Mixed'
  let why='Every SM can accept at least two reads. '+share+' of 136 larger SMs have exactly two slots. The closest possible prediction requires at least 133.'
  if(!low)why='A one-slot SM cannot issue its next read until the previous one returns. Even one such SM forces the entire grid to take at least 3,756 ns.'
  if(p.ticks===4739)why='This is the closest possible prediction in this family. '+share+' of 136 larger SMs have two slots. All remaining SMs have at least two. Only the 2,592 ns reading passes a 10% test.'
  if(p.ticks===2750)why='No static allocation can finish earlier. The store bound reaches the optimum even though all local instructions have already completed.'
  if(p.ticks===2769&&k.every(n=>n===9))why='This is the fastest uniform limit. Allowing two limits saves 15 ticks. A third limit saves four more.'
  if(p.ticks===2754&&new Set(k.slice(0,136)).size===2)why='This hits the lower bound for two distinct limits on the 136 larger SMs. Another four ticks can be saved with three.'
  set('why',why)
  set('orders','Loads first and stores first both finish at tick '+fmt(p.ticks)+'. Final HBM completion is '+num(p.back/D,4)+' or '+num(r.back/D,4)+' ticks. The theorem covers intermediate orders too.')
  chart(p)
}
function update(q,save=true){
  if(save&&limits.length&&compress(q)!==compress(limits)){
    undo.push(limits)
    if(undo.length>80)undo.shift()
  }
  limits=q
  $('undo').disabled=undo.length===0
  set('message','')
  draw(q)
}
function chart(p){
  series=p.rows.filter(z=>z.store>0)
  const chart=$('suffix')
  chart.replaceChildren()
  const times=series.map(z=>z.t),prices=series.map(z=>z.bound/D)
  const high=Math.max(...prices),low=Math.min(...prices),delta=Math.max(high-low,1)
  const x=t=>70+807*(t-times[0])/Math.max(1,times.at(-1)-times[0]),y=t=>180-143*(t-low)/delta
  axis=x
  for(const a of [0,.5,1]){
    const v=low+a*delta
    vector('line',{x1:70,x2:877,y1:y(v),y2:y(v),stroke:'#333f4b','stroke-dasharray':a===1?'4 4':'0'})
    vector('text',{x:58,y:y(v)+5,'text-anchor':'end'},fmt(Math.round(v)))
  }
  const peak=series.findIndex(s=>s.t===p.point)
  const line=series.map(z=>x(z.t)+','+y(z.bound/D)).join(' ')
  vector('polyline',{points:line,fill:'none',stroke:'#5f93be','stroke-width':1.4})
  for(const z of series){
    vector('circle',{cx:x(z.t),cy:y(z.bound/D),r:z.t===p.point?5:2.4,fill:z.t===p.point?'#e4ad46':'#58a6ff'})
  }
  vector('text',{x:70,y:209},fmt(times[0]))
  vector('text',{x:470,y:209,'text-anchor':'middle'},'Issue tick')
  vector('text',{x:877,y:209,'text-anchor':'end'},fmt(times.at(-1)))
  vector('text',{x:70,y:18},'Finish bound · ticks')
  vector('text',{x:877,y:18,'text-anchor':'end',class:'hot'},'Peak '+num(high,2))
  focusX=vector('line',{stroke:'#45d6c4',y2:183,'stroke-dasharray':'4 3'})
  focusY=vector('circle',{r:7.5,fill:'none',stroke:'#45d6c4','stroke-width':2})
  $('cutRows').replaceChildren()
  rows=series.map((r,i)=>{
    const tr=make('tr','',$('cutRows')),td=make('td','',tr)
    const jump=make('button',fmt(r.t),td)
    jump.onclick=()=>select(i)
    for(const n of [fmt(r.store),fmt(r.future),num(r.bound/D,4),num(p.ticks-r.bound/D,4)])make('td',n,tr)
    return tr
  })
  $('event').max=series.length-1
  pin=peak
  select(peak)
}
function select(i){
  $('event').value=i
  const p=series[i],pixel=axis(p.t)
  const prices=series.map(z=>z.bound/D),lo=Math.min(...prices)
  const height=180-143*(p.bound/D-lo)/Math.max(1,Math.max(...prices)-lo)
  focusX.setAttribute('x1',pixel);focusX.setAttribute('x2',pixel);focusX.setAttribute('y1',height)
  focusY.setAttribute('cx',pixel);focusY.setAttribute('cy',height)
  rows.forEach((v,k)=>v.classList.toggle('current',i===k))
  set('cursor','Tick '+fmt(p.t))
  const f=$('math');f.replaceChildren()
  function term(n,desc){const span=make('span','',f);make('b',n,span);make('small',desc,span)}
  term(fmt(p.t),'issue tick');make('b','+',f)
  term(num(L/D,5),'one L2 service');make('b','+',f)
  term(fmt(p.future)+' × '+num(H/D,5),'stores × HBM service');make('b','≈',f)
  term(num(p.bound/D,4),'finish bound in ticks')
  set('cutText',(i===pin?'This is the tightest store bound. ':'')+
    'Rounding up gives tick '+fmt(Math.ceil(p.bound/D))+'. The grid ends at tick '+fmt(current.ticks)+
    '. The maximum L2 delay for this assignment rounds up to '+current.wait+' ticks, below the 294-tick return time.')
}
function table(){
  for(let i=1;i<=28;i++){
    const p=sim.replay(uniform(16*i)),tr=make('tr','',$('uniform'))
    const b=make('button',String(i),make('td','',tr))
    b.onclick=()=>{update(uniform(i*16));location.hash='try'}
    for(const v of [i===28?'≥ 448':16*i+'–'+(16*i+15),fmt(p.ticks),fmt(p.ns)+' ns',fmt(p.ns<=2333?2592-p.ns:p.ns-2656)+' ns'])make('td',v,tr)
  }
}
function actions(){
  for(const b of document.querySelectorAll('[data-example]'))b.onclick=()=>update(examples[b.dataset.example].slice())
  for(const b of document.querySelectorAll('[data-jump]'))b.onclick=()=>{update(examples[b.dataset.jump].slice());location.hash='try'}
  $('peak').onclick=()=>select(pin)
  $('event').oninput=e=>select(Number(e.target.value))
  $('suffix').onclick=e=>{
    const pt=new DOMPoint(e.clientX,e.clientY).matrixTransform($('suffix').getScreenCTM().inverse())
    const d=series.map(z=>Math.abs(axis(z.t)-pt.x))
    select(d.indexOf(Math.min(...d)))
  }
  $('apply').onclick=()=>{const a=$('capacity');a.required=true;if(a.reportValidity())update(uniform(a.valueAsNumber));a.required=false}
  $('capacity').onkeydown=e=>{if(e.key==='Enter')$('apply').click()}
  for(const id of ['large','small'])$(id).onclick=()=>update(limits.map((s,i)=>(i<136)===(id==='large')?16*Number($('paint').value):s))
  $('undo').onclick=()=>{if(undo.length)update(undo.pop(),false)}
  $('permutation').onclick=()=>{
    const q=limits.slice(),prior=current.ticks
    for(const [a,b]of [[0,136],[136,148]])for(let i=b-1;i>a;i--){
      const j=a+Math.floor(Math.random()*(i-a+1)),x=q[i];q[i]=q[j];q[j]=x
    }
    update(q);ensure(current.ticks===prior,'permutation')
    set('message','Same finish at '+fmt(prior)+' ticks.')
  }
  $('copy').onclick=async()=>{
    const u=new URL(location.href);u.hash='try';u.search='';u.searchParams.set('plan',compress(limits))
    try{await navigator.clipboard.writeText(u.href);set('message','Copied the assignment link.')}
    catch{history.replaceState({},'',u);set('message','The address bar now contains this assignment.')}
  }
  $('export').onclick=()=>{
    const data={sectors:limits,groupSizes:[136,12],ticks:current.ticks,ns:current.ns,criticalTick:current.point,stores:current.size}
    const a=make('a','');a.download='read-limits.json'
    a.href=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)+'\n'],{type:'application/json'}))
    a.click()
    setTimeout(()=>URL.revokeObjectURL(a.href),2000)
  }
}
async function file(name){
  const r=await fetch(name)
  ensure(r.ok,'could not fetch '+name)
  return r.json()
}
try{
  const [program,obs]=await Promise.all([file('program.json'),file('observed.json')])
  sim=machine(program)
  table();grid();actions()
  let q=examples.base.slice(),error=''
  const plan=new URL(location.href).searchParams.get('plan')
  if(plan!==null)try{q=expand(plan)}catch{error='Invalid link. Showing the default assignment.'}
  update(q,false)
  for(const b of ['A','B'])set(b,obs.samples[b].join(' · ')+' ns')
  set('message',error)
  $('result').hidden=$('inspector').hidden=false
  $('status').hidden=true
  const links=[...document.querySelectorAll('.rail a[href^="#"]')]
  const active=()=>{
    const ids=links.filter(a=>document.getElementById(a.hash.slice(1)).getBoundingClientRect().top<=150)
    const on=ids.at(-1)||links[0]
    for(const a of links)if(a===on)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current')
  }
  addEventListener('scroll',active,{passive:true});active()
}catch(e){$('status').hidden=false;$('status').classList.add('bad');set('status',e.message+' · Reload the page to retry.');console.error(e)}
