import {reply,trace,skipped,diagnostic,cache,bits,observable} from './model.mjs'
const el=id=>document.getElementById(id)
const set=(id,v)=>{el(id).value=String(v)}
const write=(id,v)=>{el(id).textContent=String(v)}
const html=(id,v)=>{el(id).innerHTML=v}
const listen=(id,fn,event='click')=>el(id).addEventListener(event,fn)
const val=id=>el(id).value
const num=n=>n.toLocaleString('en-US')
const clamp=(x,a,b)=>Math.min(b,Math.max(a,Math.round(x)))
function read(id){
 const a=el(id),x=Number(a.value)
 return clamp(Number.isFinite(x)?x:Number(a.defaultValue),Number(a.min),Number(a.max))
}
const interval=(l,h)=>l===h?num(l):num(l)+' – '+num(h)
const ids=['q','error','mode','run','skip','cap','err','drift','delay','ageA','ageB','historyStep','alphabet','horizon']
let steps=[],past=[],replace=false,copyTimer
const query=new URLSearchParams(location.search)
function resetLink(){
 const params=new URLSearchParams()
 for(const k of ids)params.set(k,val(k))
 if(replace)params.set('swap','1')
 const s=location.pathname+'?'+params.toString()+location.hash
 if(location.protocol!=='file:'&&s!==location.pathname+location.search+location.hash)history.replaceState(null,'',s)
}
function fromQuery(id){
 if(!query.has(id))return
 const f=el(id),v=query.get(id)
 if(f.tagName==='SELECT'){
  if([...f.options].some(o=>o.value===v))set(id,v)
 }else if(/^\d{1,11}$/.test(v)){
  set(id,clamp(Number(v),Number(f.min),Number(f.max)))
 }
}
function field(id,fn){
 const target=el(id)
 listen(id,()=>{
   if(val(id)===''||!target.validity.valid)return
   fn();resetLink()
 },'input')
 listen(id,()=>{
   if(target.tagName!=='SELECT')set(id,read(id))
   fn();resetLink()
 },'change')
}
function action(id,fn){listen(id,()=>{fn();resetLink()})}
function shift(key,delta,draw){set(key,read(key)+delta);draw()}
const tickLabel=n=>num(n)+' tick'+(n===1?'':'s')
function showStep(){
 const run=read('run'),s=steps[run-1]
 write('runLabel','Run '+run+' of '+steps.length)
 el('prev').disabled=run===1
 el('next').disabled=run===steps.length
 for(const [i,b] of [...el('bars').children].entries())b.setAttribute('aria-pressed',String(i===run-1))
 for(const [i,r] of [...el('route').children].entries())r.classList.toggle('picked',i===run-1)
 let t=run===1?'One packet gives the first interval. ':'Send '+num(s.n)+' packets. '
 t+='The final tick is '+num(s.tick)+' and the report is '+num(s.y)+'. '
 if(s.cut!==null)t+='The report is '+(s.y<=s.compare?'at or below ':'above ')+num(s.compare)+', so keep the '+(s.y<=s.compare?'lower':'upper')+' half of the estimate range. '
 t+='The possible initial values are '+interval(s.lo,s.hi)+'.'
 if(s.lo===s.hi)t=t.replace('The possible initial values are '+num(s.lo)+'.','Only q = '+num(s.lo)+' remains.')
 write('step',t)
}
function drawRoute(initial=false){
 const q=read('q'),e=read('error')
 steps=trace(q,e,val('mode'))
 const last=steps.at(-1),max=steps[0].hi-steps[0].lo+1
 write('runs',steps.length+' / 11')
 write('cost',num(last.total)+' packets across all runs')
 write('estimate',num(last.a)+' units')
 write('accuracy','Error here · '+num(Math.abs(last.a-q))+' units')
 write('range',interval(last.lo,last.hi))
 write('possible',last.lo===last.hi?'One possible value':num(last.hi-last.lo+1)+' possible values')
 const bar=(s,i)=>{
   const size=s.hi-s.lo+1
   const h=7+87*Math.log2(size)/Math.log2(Math.max(2,max))
   return '<button aria-label="Run '+(i+1)+', '+num(size)+' possible values"><small>'+num(size)+'</small><i style="height:'+h+'px"></i><span>'+(i+1)+'</span></button>'
 }
 html('bars',steps.map(bar).join(''))
 html('route',steps.map((s,i)=>'<tr><td>'+(i+1)+'</td><td>'+num(s.n)+'</td><td>'+num(s.tick)+'</td><td>'+num(s.y)+'</td><td>'+interval(s.lo,s.hi)+'</td><td>'+num(s.hi-s.lo+1)+'</td></tr>').join(''))
 for(const [i,b] of [...el('bars').children].entries())b.onclick=()=>{set('run',i+1);showStep();resetLink()}
 el('run').max=String(steps.length)
 set('run',steps.length)
 if(initial)fromQuery('run')
 write('limit',e?'With reports accurate to ±'+tickLabel(e)+', the worst-case guarantee is ±'+num(999*e)+' units. '+(val('mode')==='high'?'The same reports also fit q = '+num(q+1998*e)+' with every timer early.':'Try the late timer to reach the worst case.'):'Every report is exact. The estimate must equal the initial backlog.')
 showStep()
}
function drawSkip(){
 const k=read('skip'),{x,y,a,b}=skipped(k)
 write('skipLabel','Omit length '+k)
 write('leftQ','q = '+x)
 write('rightQ','q = '+y)
 const rows=[...new Set([1,Math.max(1,k-1),k,Math.min(k+1,999),999,k+999])].sort((a,b)=>a-b)
 html('fixedRows',rows.map(n=>{
  const l=reply(x,n),r=reply(y,n)
  return '<tr'+(l!==r?' class="picked"':'')+'><td>'+num(n)+'</td><td>'+num(l)+'</td><td>'+num(r)+'</td><td>'+(n===k?'Omitted':l===r?'Same tick':'Same boundary as '+k)+'</td></tr>'
 }).join(''))
 write('omission','All 998 other lengths in the first cycle agree. Only lengths congruent to '+(k%999)+' modulo 999 separate this pair. At length '+k+', the two ticks are '+num(a)+' and '+num(b)+'.')
}
function drawBusy(){
 const x=diagnostic(read('cap'),read('err'),read('drift'),read('delay'))
 const v=el('result')
 v.className=x.pass?'good':'warn'
 write('result',x.pass?'Hit and miss must differ':'Hit and miss can agree')
 el('enough').disabled=x.gap===null||x.gap===read('delay')
 write('explain',x.gap===null?'No delay can separate all cases. The timer can hide the 140-tick gap between the two floors.':'The shortest guaranteed delay is '+tickLabel(x.gap)+'. '+(x.pass?'At least one reported time must differ.':'These two starting conditions can give identical reports.'))
 el('alias').hidden=x.pass
 if(!x.pass){
   html('collision',x.rows.map((r,i)=>'<tr><td>'+(i?'Wait '+num(r.lag):'Immediate')+'</td><td>'+num(r.hit)+'</td><td>'+num(r.miss)+'</td><td class="warn">'+num(r.report)+'</td></tr>').join(''))
   write('witness','In the hit case the initial waits are '+num(x.r)+' and '+tickLabel(x.t)+'. In the miss case both debts are '+tickLabel(x.c)+'.')
 }
}
const tag=x=>x===0?'X':String(x)
function drawCache(){
 const i=read('historyStep'),s=past[i],end=past.length-1
 const valid=new Set([0,...past.slice(1,i+1).map(row=>row.tag)])
 for(const id of ['A','B']){
  const rows=id==='A'?s.a:s.b
  html('stack'+id,'<b>'+id+'</b>'+rows.map(n=>'<span class="'+(!n?'tested':valid.has(n)?'ready':'old')+'">'+tag(n)+'</span>').join(''))
 }
 write('cacheName','Read '+i+' of '+end)
 el('back').disabled=!i
 el('forward').disabled=el('finish').disabled=i===end
 el('historyStep').disabled=!end
 let t='X starts valid in both sets. All other tags have an empty sector mask.'
 if(i)t='Read '+tag(s.tag)+'. A takes '+tickLabel(s.timeA)+' and B takes '+tickLabel(s.timeB)+'. '
 if(i===end&&i)t+='The timing difference exposes the earlier eviction.'
 else if(i&&s.a.includes(0)!==s.b.includes(0))t+='X is already gone from '+(s.a.includes(0)?'B':'A')+'. Read X to expose it.'
 else if(i)t+='The two replies still agree.'
 if(!end)t='Both starting states are identical. Choose different ages or try the example with different newer tags.'
 write('cacheRead',t)
}
function planCache(initial=false){
 const a=read('ageA'),b=read('ageB')
 replace=replace&&a===b&&a>0
 past=cache(a,b,replace)
 const end=past.length-1
 el('historyStep').max=String(end)
 set('historyStep',Math.max(0,end-1))
 if(initial)fromQuery('historyStep')
 write('cachePlan',(replace?'Both ages are '+a+'. One newer tag differs. ':'')+(end?'Read in this order · '+past.slice(1).map(x=>tag(x.tag)).join(' → '):'Age zero means most recent.'))
 drawCache()
}
const saved=new Map()
function drawCount(){
 const n=Number(val('alphabet')),h=read('horizon')
 if(!saved.has(n))saved.set(n,Array.from({length:16},(_,i)=>observable(n,i+1)))
 const series=saved.get(n),top=bits(series.at(-1)),count=series[h-1]
 write('hname','Read budget · '+h)
 html('bitBars',series.map((x,i)=>'<button aria-pressed="'+(i+1===h)+'" aria-label="'+(i+1)+' reads, '+bits(x)+' bits"><small>'+bits(x)+'</small><i style="height:'+90*bits(x)/top+'px"></i><span>'+(i+1)+'</span></button>').join(''))
 for(const [i,b]of [...el('bitBars').children].entries())b.onclick=()=>{set('horizon',i+1);drawCount();el('bitBars').children[i].focus({preventScroll:true});resetLink()}
 write('count','A fixed-width representation needs '+bits(count)+' bits to answer every list of up to '+h+(h===1?' read. ':' reads. ')+(h===16?'Longer tests expose no additional distinctions.':'The full history criterion needs '+top+' bits.'))
 write('big',num(count)+' distinct classes')
}
function boot(){
 for(const k of ids)if(!['run','historyStep'].includes(k))fromQuery(k)
 replace=query.get('swap')==='1'
 drawRoute(true);drawSkip();drawBusy();planCache(true);drawCount()
 for(const k of ['q','error','mode'])field(k,()=>drawRoute())
 field('run',showStep)
 field('skip',drawSkip)
 for(const k of ['cap','err','drift','delay'])field(k,drawBusy)
 for(const k of ['ageA','ageB'])field(k,()=>{replace=false;planCache()})
 for(const k of ['alphabet','horizon'])field(k,drawCount)
 field('historyStep',drawCache)
 action('prev',()=>shift('run',-1,showStep));action('next',()=>shift('run',1,showStep))
 action('skip1',()=>{set('skip',1);drawSkip()})
 action('skip999',()=>{set('skip',999);drawSkip()})
 action('enough',()=>{const x=diagnostic(read('cap'),read('err'),read('drift'),read('delay'));if(x.gap!==null){set('delay',x.gap);drawBusy()}})
 action('back',()=>shift('historyStep',-1,drawCache));action('forward',()=>shift('historyStep',1,drawCache))
 action('finish',()=>{set('historyStep',past.length-1);drawCache()})
 for(const [k,a,b,swap]of [['ageHard',0,1,false],['ageFast',15,0,false],['ageSame',8,8,true]]){
  action(k,()=>{set('ageA',a);set('ageB',b);replace=swap;planCache()})
 }
 for(const [name,fields,draw] of [['run',['q','error','mode'],drawRoute],['busy',['cap','err','drift','delay'],drawBusy]]){
   for(const b of document.querySelectorAll('button[data-'+name+']')){
     b.onclick=()=>{b.dataset[name].split(',').forEach((x,i)=>set(fields[i],x));draw();resetLink()}
   }
 }
 listen('share',async()=>{
   resetLink()
   try{await navigator.clipboard.writeText(location.href);write('share','Link copied')}
   catch{write('share','Use address bar')}
   clearTimeout(copyTimer);copyTimer=setTimeout(()=>write('share','Copy link'),2200)
 })
 const sections=[...document.querySelectorAll('main>header,main>section')]
 const toc=[...document.querySelectorAll('.rail a[href^="#"]')]
 function mark(){
   const target=sections.filter(x=>x.getBoundingClientRect().top<130).at(-1)||sections[0]
   for(const a of toc){
     if(a.hash==='#'+target.id)a.setAttribute('aria-current','location')
     else a.removeAttribute('aria-current')
   }
 }
 for(const a of document.querySelectorAll('.live'))a.hidden=false
 window.addEventListener('scroll',mark,{passive:true});mark()
}
boot()
