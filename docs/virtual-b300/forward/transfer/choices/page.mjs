import {laws,names,asNS,limit,design,simulateDesign,infer,permanent,replies,diagnose} from './choices.mjs'
import {hashes} from './hashes.mjs'
const $=id=>document.getElementById(id)
const show=(id,s)=>$(id).textContent=s
const html=(id,s)=>$(id).innerHTML=s
const assert=(ok,reason)=>{if(!ok)throw Error(reason)}
const failed=e=>{$('status').className='warning';show('status','Experiment stopped. '+e.message)}
const fmt=x=>x.toLocaleString('en-US',{maximumFractionDigits:2})
const span=(x,y)=>x===y?fmt(x):fmt(x)+'–'+fmt(y)
const card=(name,v,help,color='')=>'<div><span>'+name+'</span><b class="'+color+'">'+v+'</b><small>'+help+'</small></div>'
const fill=(id,items)=>$(id).replaceChildren(...items.map(([k,v])=>new Option(v,k)))
const value=k=>$(k).value
const num=k=>Number(value(k))
const set=(k,x)=>$(k).value=String(x)
const on=(id,f,how='change')=>$(id).addEventListener(how,e=>{try{f(e)}catch(err){failed(err);throw err}})
const click=(id,f)=>on(id,f,'click')
const range=(a,n)=>Array.from({length:n},(_,i)=>i+a)
const tag=p=>(p.group==='prior'?'earlier BF16 ':'')+p.aliases[0].replace(/^f16-/,'FP16 ').replace(/^bf16-/,'BF16 ').replaceAll('_',' ')
const inputName=i=>past.rows[i].name.replaceAll('_',' ').replace(/-(\d+)x1024$/,' · $1 × 1,024')
async function fetchBytes(k){
  const response=await fetch(k+'.json')
  assert(response.ok,'Missing '+k)
  const bytes=await response.arrayBuffer()
  const sha=await crypto.subtle.digest('SHA-256',bytes)
  const hex=Array.from(new Uint8Array(sha),a=>a.toString(16).padStart(2,'0')).join('')
  assert(hashes[k]===hex,'File changed for '+k)
  return [k,JSON.parse(new TextDecoder().decode(bytes))]
}
const {probes,past,seven}=Object.fromEntries(await Promise.all(Object.keys(hashes).map(fetchBytes)).catch(e=>{failed(e);throw e}))
const indices=past.rows.map((_,i)=>i)
const controls=['pool','mode','unit','blocks','law','delay','offset','noise','errors']
const defaults=['prospect','adaptive3','q',128,2,369,0,16,'alternating']
const edits=[]
const url=new URL(location.href)
function example(extra={}){
  controls.forEach((name,i)=>set(name,extra[name]??defaults[i]))
  edits.length=0
  decision()
}
function config(){
  const pol=value('errors'),e=num('noise')
  return {pool:value('pool'),mode:value('mode'),n:num('blocks'),law:num('law'),p:num('delay')-294,unit:value('unit'),offset:num('offset'),e,
    custom:edits,errors:range(0,5).map(i=>pol==='zero'?0:((i%2===0)===(pol==='alternating')?1:-1)*e)}
}
function decision(){
  for(const id of controls){
    const f=$(id)
    if(f.value===''||!f.checkValidity()){f.reportValidity();return}
  }
  const cfg=config()
  const a=simulateDesign(probes,cfg)
  const q=cfg.unit==='q'
  const many=a.remain.length
  const custom=edits.some(x=>x!=null)
  const exact=cfg.mode==='exact'&&q&&cfg.e===0
  const branchable=cfg.mode.startsWith('adaptive')
  const diagnosis=!many?'No match':many===1?names[a.remain[0].law]:many+' classes'
  html('result',card('Consistent with all readings',diagnosis,!many?'The proposed worlds all fail':fmt(a.count)+' possible '+(a.count===1?'world':'worlds'),many===1?'teal':'orange')+
    card('Allowed error per reading','±'+cfg.e+' q','±'+fmt(asNS(cfg.e))+' ns before rounding')+
    card('Guaranteed if the model holds',a.covered?(exact?'All unknowns':'Rule class'):'No guarantee',q?'Class limit ±'+(a.critical-1)+' q':'Conservative test uses '+(cfg.e+4)+' q',a.covered?'teal':'orange'))
  const d=a.rows[1].z-a.rows[0].z,fast=d<4000
  if(branchable){
    const l=design(cfg.pool,cfg.mode,[0,3999]),r=design(cfg.pool,cfg.mode,[0,4000])
    const label=id=>tag(probes.find(p=>p.id===id))
    const branch=(ids,test,selected,detail)=>'<div class="arm'+(selected?' active':'')+'"><small>'+test+(selected?' · chosen':'')+'</small><b>'+label(ids[2])+'</b><span>'+detail+'</span></div>'
    html('branch','<div class="entry"><small>Probe 2 − probe 1</small><b>'+fmt(d)+' q</b><span>After grid removal</span></div><div class="fork">→</div>'+
      branch(l,'Below 4,000 q',fast,l.length===4?'Repeat to fill the budget':'Legacy or Rate')+
      branch(r,'At least 4,000 q',!fast,r.length===4?'Then '+label(r[3]):'Other four classes'))
  }else html('branch','<div class="entry"><b>Fixed design</b><span>The probe list is independent of the readings.</span></div>')
  show('observed',q?'Reading · q':'Reading · ns')
  html('questions',a.rows.map((r,i)=>{
    const left=infer(a.rows.slice(0,i+1),cfg.e)
    return '<tr><td><b>'+(i+1)+'</b> '+tag(r.path)+'</td><td><input type="number" required min="0" max="1000000000" step="1" data-row="'+i+'" aria-label="Reading '+(i+1)+' in '+(q?'quarter ticks':'nanoseconds')+'" value="'+r.v+'" class="'+(edits[i]!=null?'manual':'')+'"></td><td>'+fmt(r.grid)+'</td><td>'+span(...r.interval)+'</td><td>'+left.length+'</td></tr>'
  }).join(''))
  $('share').disabled=custom
  show('share','Copy example link')
  show('source',custom?'Manual values stay in this tab. Later probes reset when you edit an earlier one.':'The synthetic readings include the selected errors. Edit a reading to test another answer.')
  let remark=!many?'No class, read floor and shared cost can produce this transcript at the selected tolerance. No nearest candidate is substituted.':
    many===1?(a.count===1?'Only one world survives. ':'Only one rule class survives. ')+names[a.remain[0].law]+
      (a.count===1?' with a '+(a.remain[0].lag[0].p+294)+' tick read floor and '+a.remain[0].lag[0].low+' q of common cost.':
        ' has '+a.remain[0].lag.length+' possible read floors.'):'More than one class can explain these answers. Inspect the surviving costs below.'
  if(a.count>0&&!a.covered)remark+=' These particular answers do not establish a worst-case guarantee.'
  show('remark',remark)
  html('worlds',a.remain.flatMap(w=>w.lag.map(row=>'<tr><td>'+names[w.law]+'</td><td>'+(row.p+294)+'</td><td>'+span(row.low,row.high)+'</td><td>'+fmt(row.high-row.low+1)+'</td></tr>')).join('')||'<tr><td colspan="4">No consistent world.</td></tr>')
}
function changeReading(e){
  const f=e.target.closest('input[data-row]')
  if(!f)return
  if(!f.checkValidity()){f.reportValidity();return}
  const i=+f.dataset.row
  edits.length=i+1;edits[i]=+f.value
  decision()
}
function setupDecision(){
  fill('law',names.map((s,i)=>[i,s]))
  for(const id of controls)on(id,()=>{edits.length=0;decision()})
  on('questions',changeReading)
  click('first',()=>example({law:0}))
  click('second',()=>example())
  click('coarse',()=>example({unit:'ns',noise:12,offset:32,law:3}))
  click('recover',()=>example({mode:'exact',noise:0,offset:137,law:4,delay:349}))
  click('reject',()=>{example();edits[0]=0;decision()})
  click('clear',()=>{edits.length=0;decision()})
  click('share',async()=>{
    const u=new URL(location.href)
    u.search='';u.hash='run'
    for(const id of controls)u.searchParams.set(id,value(id))
    try{await navigator.clipboard.writeText(String(u));show('share','Link copied')}
    catch{history.replaceState(null,'',u);show('share','Link in address bar')}
  })
  controls.forEach((id,i)=>{
    const v=url.searchParams.get(id)
    if(v!==null)set(id,v)
    if(v===null||!value(id)||!$(id).checkValidity())set(id,defaults[i])
  })
  decision()
}
function tolerances(){
  const pool=value('which'),ns=value('scale')==='ns'
  const amount=x=>ns?fmt(asNS(x))+' ns':x+' q'
  const high=limit(pool,'fixed',5)-1
  const row=n=>{
    const pair=['fixed','adaptive'].map(s=>{
      const width=limit(pool,s,n)-1
      return '<div class="barRow"><div class="track"><span class="'+s+'" style="width:'+100*width/high+'%"></span></div><b>'+amount(width)+'</b></div>'
    })
    return '<div class="budget"><div>'+(n===5?'5+':n)+' probes</div><div>'+pair.join('')+'</div></div>'
  }
  html('tolerance','<div class="key"><span><i class="fixed"></i>Fixed order</span><span><i class="adaptive"></i>Adaptive order</span></div>'+range(2,4).map(row).join(''))
  show('gain','One probe always leaves ambiguity. With three, choosing the final question raises the guarantee from '+amount(limit(pool,'fixed',3)-1)+' to '+amount(limit(pool,'adaptive',3)-1)+'. A fourth adaptive probe reaches the limit for any number of probes.')
}
let answers=[]
function commonReply(){
  const pool=value('limitPool'),w=permanent(pool)
  const {path,pair,value:reply}=answers.find(z=>z.path.id===value('path'))
  const left=Math.min(...pair)-w.e,right=Math.max(...pair)+w.e
  const lo=Math.max(...pair)-w.e,hi=Math.min(...pair)+w.e
  html('adversary',w.worlds.map((k,i)=>card(names[k.law],fmt(pair[i])+' q',(294+k.p)+' ticks · cost '+fmt(k.offset)+' q',i?'purple':'blue')).join('')+
    card('Common reply',fmt(reply)+' q','Allowed error ±'+w.e+' q','teal'))
  const pos=x=>(x-left)*100/(right-left)
  const mark=x=>'<span class="dotmark" style="left:'+pos(x)+'%"></span>'
  const row=(i,x)=>'<div class="ruler"><b>'+['Pipe','Merge'][i]+'</b><div class="belt"><div class="band'+i+'" style="left:'+pos(x-w.e)+'%;width:'+(pos(x+w.e)-pos(x-w.e))+'%"></div>'+mark(x)+'<i style="left:'+pos(reply)+'%"></i></div><span>'+span(x-w.e,x+w.e)+' q</span></div>'
  html('overlap',row(0,pair[0])+row(1,pair[1]))
  const tight=answers.filter(a=>Math.abs(a.pair[1]-a.pair[0])===2*w.e).length
  show('limits','Times here exclude the known grid term. The green line marks a shared answer for '+tag(path)+'. '+(hi===lo?'Only one answer overlaps.':'Any integer from '+fmt(lo)+' through '+fmt(hi)+' q works.')+' All '+answers.length+' paths admit a common reply. On '+tight+' the intervals touch at a single point.')
}
function chooseTight(){
  const w=permanent(value('limitPool'))
  const a=answers.find(x=>Math.abs(x.pair[1]-x.pair[0])===2*w.e)
  set('path',a.path.id);commonReply()
}
function poolPaths(){
  answers=replies(probes,value('limitPool'))
  fill('path',answers.map(a=>[a.path.id,tag(a.path)]))
  chooseTight()
}
function archive(){
  const board=value('board'),mode=value('window'),t=num('tol')
  const key=[board,mode,t].join('-')
  const full=diagnose(past.rows,indices,key)
  const small=diagnose(past.rows,seven.core,key)
  assert(full.minimum===small.minimum&&full.minimum===past.tests[key].minimum,'Archive failed to reproduce')
  const survive=full.claims.filter(c=>c.bound===0).length
  const total=full.minimum
  html('record',card('Best possible · all 140',fmt(asNS(total))+' ns',total+' q of extra error',total?'orange':'teal')+
    card('Same test · seven inputs',fmt(asNS(small.minimum))+' ns','Preserves the best-class bound')+
    card('Fits with no extra change',survive+' of 6','One common cost per class'))
  html('ruleRows',full.claims.map((m,i)=>'<tr class="'+(m.bound===total?'chosen':'')+'"><td>'+names[i]+'</td><td>'+m.bound+' q</td><td>'+fmt(asNS(m.bound))+'</td><td>'+inputName(m.l)+'</td><td>'+inputName(m.h)+'</td></tr>').join(''))
  const j=full.claims.findIndex(c=>c.bound===total),win=full.claims[j]
  show('explain',total?'For '+names[j]+', the limiting inputs require a common cost of at least '+fmt(win.lo)+' q and at most '+fmt(win.hi)+' q before any extra allowance. Closing that gap requires ±'+total+' q per reading. The highlighted rows achieve the minimum.':'At least one class can explain this window with a common cost. The data do not identify a cause for that cost.')
}
const groups=seven.mandatory.map(g=>g.needed)
function selection(){
  html('selection',groups.map((g,j)=>{
    const box='<input id="use'+j+'" class="use" type="checkbox" checked>'
    const pick=g.length===1?inputName(g[0]):'<select id="pick'+j+'" aria-label="Alternative in group '+(j+1)+'">'+g.map(i=>'<option value="'+i+'">'+inputName(i)+'</option>').join('')+'</select>'
    return '<div class="item"><label for="use'+j+'">'+box+'<span>'+(g.length===1?pick:'Group '+(j+1))+'</span></label>'+(g.length===1?'':pick)+'</div>'
  }).join(''))
  restore()
}
function restore(){
  groups.forEach((g,i)=>{$('use'+i).checked=true;if(g.length>1)set('pick'+i,seven.core[i])})
  score()
}
let next=0
function tryOther(){
  restore()
  const t=seven.rejected[next]
  next=(next+1)%seven.rejected.length
  set('pick5',t.x);set('pick6',t.y)
  score()
}
function score(){
  const selected=groups.flatMap((g,j)=>$('use'+j).checked?[g.length===1?g[0]:num('pick'+j)]:[])
  let count=0,largest={n:0}
  const names={median:'Median',range:'Full range',padding:'Range ±32 ns'}
  const comparisons=Object.keys(names).flatMap(w=>[0,3].map(t=>[w,t]))
  html('scoreRows',comparisons.map(([w,t])=>{
    const name=names[w]+(t?' · 3%':'')
    const values=['A','B'].map(b=>{
      const code=[b,w,t].join('-')
      const full=past.tests[code].minimum
      const bound=selected.length?diagnose(past.rows,selected,code).minimum:0
      const gap=full-bound
      assert(gap>=0,'Selected rows exceed full panel')
      if(!gap)count++
      if(gap>largest.n)largest={n:gap,b,name,full,bound}
      return '<td>'+fmt(full)+' q</td><td class="'+(gap?'orange':'teal')+'">'+fmt(bound)+' q</td>'
    }).join('')
    return '<tr><td>'+name+'</td>'+values+'</tr>'
  }).join(''))
  show('preserved',selected.length+' inputs · '+count+' of 12 bounds preserved')
  $('preserved').className=largest.n?'orange':'teal'
  show('loss',largest.n?'The largest drop occurs on board '+largest.b+' for '+largest.name.toLowerCase()+'. The bound falls from '+largest.full+' to '+largest.bound+' q, losing '+fmt(asNS(largest.n))+' ns. These values are recomputed across all six classes.':'All twelve minima agree with the full archive. Try removing a row or replacing a member of group six or seven.')
}
function setup(){
  assert(probes.length===104&&past.rows.length===140&&laws.join()===past.laws.join(),'Input mismatch')
  setupDecision()
  for(const id of ['which','scale'])on(id,tolerances)
  tolerances()
  on('limitPool',poolPaths);on('path',commonReply);click('tight',chooseTight)
  poolPaths()
  for(const id of ['board','window','tol'])on(id,archive)
  archive()
  on('selection',score)
  click('reset7',restore);click('alternative',tryOther);selection()
  const nav=Array.from(document.querySelectorAll('.rail a[href^="#"]'))
  const focus=()=>{
    const current=nav.filter(a=>document.querySelector(a.hash).getBoundingClientRect().top<160).at(-1)||nav[0]
    for(const x of nav)if(x===current)x.setAttribute('aria-current','location');else x.removeAttribute('aria-current')
  }
  window.addEventListener('scroll',focus,{passive:true})
  focus()
  show('status','')
}
try{setup()}catch(e){failed(e);throw e}
