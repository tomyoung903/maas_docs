import {compile,simulate,uniform,randomChoices,nanos,clock,gridReference,endpoints,D,L2,H} from './sim.mjs'
import {hashes} from './hashes.mjs'
const $=id=>document.getElementById(id)
const show=(id,s)=>$(id).textContent=s
const fmt=x=>x.toLocaleString('en-US',{maximumFractionDigits:4})
const title=s=>s[0].toUpperCase()+s.slice(1)
const label=k=>k.replace(/^prior\//,'').replace(/^forward\//,'').replaceAll('x1024','×1024').replaceAll('x4096','×4096')
const note=e=>{$('status').className='warning';show('status','Experiment stopped. '+e.message)}
const check=(g,s)=>{if(!g)throw Error(s)}
const card=(name,v,help,color='')=>'<div><span>'+name+'</span><b class="'+color+'">'+v+'</b><small>'+help+'</small></div>'
const fill=(id,items)=>{$(id).replaceChildren(...items.map(([k,v])=>new Option(v,k)))}
const num=id=>Number($(id).value)
const on=(id,f,event='change')=>$(id).addEventListener(event,()=>{try{f()}catch(e){note(e);throw e}})
const click=(id,f)=>on(id,f,'click')
const integer=(v,m,n)=>Number.isSafeInteger(v)&&v>=m&&v<=n
const range=(a,b)=>a===b?fmt(a):fmt(a)+'–'+fmt(b)
async function fetchBytes(k){
  const response=await fetch(k+'.json')
  check(response.ok,'Missing '+k)
  const bytes=await response.arrayBuffer()
  const sha=await crypto.subtle.digest('SHA-256',bytes)
  const hex=Array.from(new Uint8Array(sha),a=>a.toString(16).padStart(2,'0')).join('')
  check(hashes[k]===hex,'File changed for '+k)
  return [k,JSON.parse(new TextDecoder().decode(bytes))]
}
const {programs,constants,cases,samples,offset,report}=Object.fromEntries(await Promise.all(Object.keys(hashes).map(fetchBytes)).catch(e=>{note(e);throw e}))
const rules=['pipe','legacy','rate','wait','own','merge','slowpack','scalarpack']
const names=Object.keys(cases)
const prior=names.filter(x=>x.startsWith('prior/'))
const params=new URL(location.href).searchParams
const rule=()=>$('law').value
const key=()=>$('example').value
const item=()=>cases[key()]
const paired=()=>item().A&&num('blocks')===item().tiles
const edits=new Map()
let p,limits,run,base,allEnds,knee,depth,active,ready=false,goal=null
const editKey=(s,w,i)=>s+'-'+w+'-'+i
const slot=()=>editKey(num('sm'),num('warp'),num('read'))
const edited=(s,w,i)=>edits.get(editKey(s,w,i))||base(s,w,i)
const select=()=>edited(num('sm'),num('warp'),num('read'))
const readLabel=r=>r.miss?'L2 + HBM':'L2'
const svg=(id,h,alt)=>{
  const w=Math.max(250,$(id).clientWidth)
  const a=['<svg viewBox="0 0 '+w+' '+h+'" role="img" aria-label="'+alt+'" xmlns="http://www.w3.org/2000/svg">']
  const text=(x,y,v,anchor='middle',color='var(--muted)')=>a.push('<text fill="'+color+'" text-anchor="'+anchor+'" x="'+x+'" y="'+y+'">'+v+'</text>')
  const line=(x,y,u,v,color='var(--line)',width=1,dash='')=>a.push('<line x1="'+x+'" y1="'+y+'" x2="'+u+'" y2="'+v+'" stroke="'+color+'" stroke-width="'+width+'" stroke-dasharray="'+dash+'"/>')
  const dot=(x,y,r,color)=>a.push('<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+color+'"/>')
  const end=()=>{$(id).innerHTML=a.join('')+'</svg>'}
  return {w,text,line,dot,end}
}
function bars(){
  const rows=[['Model',nanos(limits[0].tick),run.nanos,nanos(limits[1].tick),'var(--teal)']]
  if(paired())for(const b of ['A','B'])rows.push(['Card '+b,...item()[b],'var(--orange)'])
  const height=rows.length*32+38
  const {w,text,line,dot,end}=svg('bars',height,'Modeled and observed times in nanoseconds')
  const left=48,right=w-10
  const max=Math.ceil(Math.max(...rows.map(o=>o[3]))/100)*100
  const x=v=>left+v/max*(right-left)
  const steps=w<460?3:5
  for(let k=0;k<=steps;k++){
    const v=Math.round(max*k/steps),px=x(v)
    line(px,4,px,height-25)
    text(px,height-7,k===steps?fmt(v)+' ns':fmt(v),k===steps?'end':'middle')
  }
  rows.forEach(([label,a,m,b,color],i)=>{
    const y=18+i*32
    text(0,y+4,label,'start')
    line(left,y,right,y,'var(--line)',2)
    line(x(a),y,Math.max(x(a)+2,x(b)),y,color,8)
    dot(x(m),y,4.7,'var(--bg)');dot(x(m),y,2.9,'var(--fg)')
    const place=x(b)<right-83
    text(place?x(b)+9:x(a)-9,y+4,fmt(m)+' ns',place?'start':'end',color)
  })
  end()
}
function timeline(){
  const {w,text,line,dot,end}=svg('timeline',179,'Issue and readiness for all four warps on the chosen SM')
  const l=53,r=w-11,x=t=>l+t/run.tick*(r-l)
  for(let z=0;z<=4;z++){
    const v=Math.round(z*run.tick/4)
    line(x(v),5,x(v),150)
    text(x(v),166,z===4?fmt(v)+' ticks':fmt(v),z===4?'end':'middle')
  }
  for(let i=0;i<4;i++)text(0,22+36*i,'Warp '+i,'start')
  const rows=[]
  const ids=[0,0,0,0]
  for(const a of run.packet){
    if(a.smId!==num('sm'))continue
    const j=ids[a.lane]++,sel=a.read&&a.lane===num('warp')&&j===num('read')
    const y=12+36*a.lane+6*j
    const color=a.read?(a.miss?'var(--blue)':'var(--teal)'):'var(--orange)'
    if(sel)line(x(a.at),y,x(a.ready),y,'var(--fg)',6)
    line(x(a.at),y,x(a.ready),y,color,sel?4:2)
    dot(x(a.at),y,3,color)
    dot(x(a.ready),y,2.3,color)
    const title=a.read?'Read '+(j+1):'Store'
    const edit=a.read?'<button type="button" data-w="'+a.lane+'" data-i="'+j+'" aria-label="Choose warp '+a.lane+', read '+(j+1)+'">'+title+'</button>':title
    rows.push('<tr'+(sel?' class="current"':'')+'><td>'+a.lane+'</td><td>'+edit+'</td><td>'+fmt(a.at)+'</td><td>'+fmt(a.served)+'</td><td>'+fmt(a.ready)+'</td><td>'+readLabel(a)+'</td></tr>')
  }
  end()
  $('packets').innerHTML=rows.join('')
}
function inspect(){
  const a=select()
  $('delay').value=a.delay
  $('route').value=a.miss?'miss':'hit'
  $('clear').disabled=!edits.size
  const diff=run.tick-active
  show('impact',edits.size+' edited read'+(edits.size===1?'':'s')+'. The finish '+(diff===0?'is unchanged at '+fmt(active)+' ticks.':'moves from '+fmt(active)+' to '+fmt(run.tick)+' ticks ('+(diff>0?'+':'')+diff+').'))
  show('credit',fmt(run.counters[2])+' reads across the grid. '+fmt(run.through)+' visit HBM. The smallest margin between service and the read response is '+run.slack+' ticks. Total queue time for reads is '+fmt(run.counters[15])+' ticks, summed over overlapping requests.')
  timeline()
}
function policy(){
  const [low,high]=limits,mode=$('mode').value
  $('seek').hidden=mode!=='tick'
  $('seeder').hidden=mode==='tick'
  if(mode==='tick'){
    const desired=num('target'),delta=desired-low.tick
    const a=Math.min(140,delta)
    const b=depth===1?a:(delta<=140?0:delta-140+knee)
    const miss=desired===high.tick
    show('chosen',fmt(desired)+' ticks')
    show('recipe',depth===1?'All reads wait '+(294+a)+' ticks.':'First wave '+(294+a)+' ticks, second wave '+(294+b)+' ticks.')
    return uniform(294+a,294+b,miss)
  }
  show('recipe','The same seed reproduces the same packet choices.')
  return randomChoices(num('seed'),mode)
}
function play(fresh=true){
  if(fresh)edits.clear()
  const [low,high]=limits
  base=policy()
  const opts={constant:$('mode').value==='tick',reverse:$('reverse').checked}
  const baseline=simulate(p,num('blocks'),base,opts)
  active=baseline.tick
  if(opts.constant)check(active===num('target'),'Could not construct requested tick')
  run=edits.size?simulate(p,num('blocks'),edited,{reverse:opts.reverse}):baseline
  check(low.tick<=run.tick&&run.tick<=high.tick,'The replay escaped the proven interval')
  const top=nanos(high.tick)
  const k=paired()?Math.min(item().A[0],item().B[0])-run.nanos:run.bus
  $('result').innerHTML=card('Simulated finish',fmt(run.nanos)+' ns',fmt(run.tick)+' whole ticks','teal')+
    card('Reachable interval',range(nanos(low.tick),top)+' ns',range(low.tick,high.tick)+' ticks')+
    (paired()?card('Gap to fastest sample',fmt(k)+' ns','Both boards · 42 observations','orange'):card('Store queue ends',fmt(k)+' ticks','Local work ends at '+fmt(run.local)))
  show('compare',paired()?'The model bar spans every reachable tick. The marker shows this run. The card bars show the full ranges and their medians. '+
      ['A','B'].map(b=>b+' runs from '+range(item()[b][0],item()[b][2])+' ns.').join(' '):
    item().tiles!==num('blocks')?'Custom grid. Only model output is shown.':'This case is in the prospective panel. No B300 measurement is included.')
  $('observed').hidden=!paired()
  $('rounds').innerHTML=!paired()?'':['A','B'].map(b=>'<div><b>Board '+b+' · ns</b>'+
    samples[b][key().slice(6)].map(t=>'<span>'+fmt(t)+'</span>').join('')+'</div>').join('')
  show('share','Copy link')
  bars();inspect()
}
function choose(grid=true,draw=true){
  if(grid)$('blocks').value=item().tiles
  const n=num('blocks')
  check(integer(n,1,148),'Choose 1 through 148 blocks')
  const src=programs[item().path]
  p=compile(src,constants[rule()])
  allEnds=Object.fromEntries(rules.map(r=>[r,endpoints(compile(src,constants[r]),n)]))
  limits=allEnds[rule()]
  const [low,high]=limits
  const width=high.tick-low.tick
  knee=280-width
  depth=width===140?1:2
  $('sm').max=n-1
  $('sm').value=Math.min(n-1,num('sm'))
  const old=num('read')
  fill('read',Array.from({length:p.reads},(_,i)=>[i,i+1]))
  $('read').value=Math.min(p.reads-1,old)
  $('target').min=low.tick
  $('target').max=high.tick
  $('target').value=high.tick
  $('ruleRows').innerHTML=rules.map(r=>{
    const [a,b]=allEnds[r]
    if(n===item().tiles)check(item().spans[r][0]===nanos(a.tick)&&item().spans[r][1]===nanos(b.tick),'Endpoint mismatch')
    return '<tr'+(r===rule()?' class="current"':'')+'><td>'+title(r)+'</td><td>'+fmt(a.tick)+'</td><td>'+fmt(b.tick)+'</td><td>'+(b.tick-a.tick)+'</td><td>'+range(nanos(a.tick),nanos(b.tick))+'</td></tr>'
  }).join('')
  if(draw)play()
}
function preset(k,r,mode='tick'){
  $('example').value=k
  $('law').value=r
  $('mode').value=mode
  $('seed').value=923
  $('reverse').checked=false
  $('sm').value=0
  $('warp').value='0'
  $('read').value='0'
  choose()
}
const presetA=()=>preset('prior/mish-16x4096','scalarpack')
const presetB=()=>preset('prior/mish-37x1024','scalarpack')
function link(){
  const u=new URL(location.href)
  u.search=''
  for(const k of ['example','law','blocks','mode','target','seed','sm','warp','read'])u.searchParams.set(k,$(k).value)
  u.searchParams.set('reverse',Number($('reverse').checked))
  if(edits.size)u.searchParams.set('edits',Array.from(edits,([k,r])=>[k,r.delay,+r.miss].join('-')).join('.'))
  u.hash=edits.size?'edit':'run'
  return u.href
}
function load(){
  const a=params.get('example')
  $('example').value=names.includes(a)?a:'prior/mish-16x4096'
  $('law').value=rules.includes(params.get('law'))?params.get('law'):'scalarpack'
  const read=(id,def)=>{
    const f=$(id),v=Number(params.get(id))
    f.value=params.has(id)&&integer(v,+f.min,+f.max)?v:def
  }
  read('blocks',item().tiles)
  choose(false,false)
  const pick=id=>{if(Array.from($(id).options).some(o=>o.value===params.get(id)))$(id).value=params.get(id)}
  for(const id of ['mode','warp','read'])pick(id)
  read('target',limits[1].tick);read('seed',923);read('sm',0)
  $('reverse').checked=params.get('reverse')==='1'
  for(const s of (params.get('edits')||'').split('.').slice(0,1776)){
    const [sm,w,i,d,m]=s.split('-').map(Number)
    if(integer(sm,0,num('blocks')-1)&&integer(w,0,3)&&integer(i,0,p.reads-1)&&integer(d,294,434)&&integer(m,0,1))
      edits.set(editKey(sm,w,i),{delay:d,miss:!!m})
  }
  play(false)
}
function budget(){
  const tag=[$('card').value,$('family').value,$('window').value].join('-')
  const proof=offset[tag]
  const [a,b]=goal?[proof.num,proof.den]:[num('goal'),100000]
  if(goal)$('goal').value=Math.round(100000*a/b)
  show('tolerance',fmt(100*a/b)+'%')
  const rows=prior.map(k=>{
    const s=cases[k]
    const [lo,hi]=s.spans[$('family').value]
    const [t,u,v]=s[$('card').value]
    const window=$('window').value
    const first=window==='median'?u:window==='range'?t:t-32
    const last=window==='median'?u:window==='range'?v:v+32
    return {k,lo,hi,first,last,lower:(b-a)*first-b*hi,upper:(b+a)*last-b*lo}
  })
  const left=rows.reduce((p,q)=>p.lower>=q.lower?p:q)
  const right=rows.reduce((p,q)=>p.upper<=q.upper?p:q)
  const l=Math.max(0,left.lower),h=right.upper
  const ok=l<=h
  check(ok===(a*proof.den>=b*proof.num),'Offset certificate mismatch')
  const value=t=>fmt(t/b)
  $('room').innerHTML=card('Best worst error',fmt(100*proof.num/proof.den)+'%','Exact fraction '+proof.error,'teal')+
    card('Minimum offset',value(l)+' ns','Largest lower bound')+
    card('Maximum offset',value(h)+' ns',ok?'Compatible':'Below the minimum',ok?'teal':'orange')
  $('pairRows').innerHTML=[left,right].map((r,i)=>'<tr><td><button type="button" data-example="'+r.k+'">'+label(r.k)+'</button></td><td>'+range(r.lo,r.hi)+'</td><td>'+range(r.first,r.last)+'</td><td>'+(i?'≤ '+value(h):'≥ '+value(l))+'</td></tr>').join('')
  show('answer',ok?(l===h?'Only '+value(l)+' ns works':'Any offset from '+value(l)+' to '+value(h)+' ns works')+
    ' in the relaxed test. This cannot establish a physical launch cost.':'The lower bound exceeds the upper bound by '+value(l-h)+' ns. No single delay works, even with an independent choice inside each predicted interval.')
}
const patterns=[[0,4,8,12],[0,12,16,20],[0,8,16,20],[0,8,12,16]]
const sizes=[52,71,67,56]
function minimum(witness=false){
  const j=num('pattern'),stores=patterns[j]
  if(witness)$('size').value=sizes[j]
  const n=num('size'),[_,a,__,c]=stores,tmax=c+Math.floor((n-1)/4)
  show('sizeN',n+' blocks')
  const ref=gridReference(stores,n),quick=clock(stores,n)
  check(ref.tick===quick.tick,'Reduced clock mismatch')
  const demands=Array.from({length:tmax+1},(_,t)=>{
    const remaining=stores.reduce((z,i)=>z+Math.min(n,Math.max(0,n-4*(t-i))),0)
    return t+Math.ceil((L2+remaining*H)/D)
  })
  const other=Math.max(ref.final,...demands.filter((v,t)=>t!==a))
  const gap=quick.tick-other
  check(gap>=0&&Math.max(ref.final,...demands)===quick.tick&&demands[a]===quick.bus,'Suffix bound mismatch')
  $('demands').innerHTML=card('Local work',ref.final+' ticks','Final store and local drain')+
    card('Second store check',quick.bus+' ticks',quick.after+' packets from tick '+a,'teal')+
    card('After removing tick '+a,other+' ticks',gap?gap+' tick'+(gap===1?'':'s')+' too early':'No change at this size',gap?'orange':'')
  const {w,text,line,dot,end}=svg('suffix',198,'Finish time required by each possible store check')
  const left=35,right=w-15,top=Math.max(...demands,ref.final),low=Math.min(...demands,ref.final)
  const step=Math.max(1,Math.ceil((top-low)/4)),x=t=>left+t*(right-left)/tmax,y=z=>29+(top-z)*34/step
  for(let i=0;i<=4;i++){
    const v=top-i*step
    line(left,y(v),right,y(v));text(left-8,y(v)+4,v,'end')
  }
  line(left,y(ref.final),right,y(ref.final),'var(--fg)',1,'4 4')
  demands.forEach((v,t)=>{
    if(t)line(x(t-1),y(demands[t-1]),x(t),y(v),'var(--teal)',1.2)
    if(t!==a)dot(x(t),y(v),2,'var(--teal)')
  })
  line(x(a),25,x(a),167,'var(--orange)',1,'3 3')
  dot(x(a),y(demands[a]),4.4,'var(--orange)')
  text(Math.max(left+16,x(a)),15,'Tick '+a,'middle','var(--orange)')
  const stride=w<530?8:4
  for(let s=0;s<=tmax;s+=stride)text(x(s),187,s)
  end()
  show('omitted',gap?'At '+n+' blocks the exact finish is '+quick.tick+' ticks. Every check except tick '+a+' would accept '+(quick.tick-1)+' ticks. The local work also fits.':'At '+n+' blocks the other checks still recover '+quick.tick+' ticks. Select the counterexample for a grid that needs tick '+a+'.')
}
function setup(){
  const ordered=names.slice().sort((a,b)=>Number(a.startsWith('forward'))-Number(b.startsWith('forward'))||a.localeCompare(b,'en',{numeric:true}))
  fill('example',ordered.map(k=>[k,(k.startsWith('prior')?'Archive · ':'Pending · ')+label(k)]))
  fill('law',rules.map(k=>[k,title(k)]))
  fill('family',rules.concat('all').map(k=>[k,k==='all'?'All eight':title(k)]))
  fill('pattern',patterns.map((x,i)=>[i,x.join(' · ')]))
  check(prior.length===140&&names.length===383&&Object.keys(offset).length===54,'Incomplete archive')
  const limits={A:Infinity,B:Infinity}
  for(const k of prior)for(const b of ['A','B']){
    const u=samples[b][k.slice(6)].slice().sort((x,y)=>x-y),s=cases[k]
    check(u.length===21&&[u[0],u[10],u[20]].every((x,i)=>x===s[b][i]),'Measurement mismatch')
    const slow=Math.max(...rules.map(r=>s.spans[r][1]))
    limits[b]=Math.min(limits[b],u[0]-slow)
  }
  check(limits.A===807&&limits.B===749&&report['B-pipe-median'].least==='1/32','Summary mismatch')
  load();minimum(true);budget()
  on('example',()=>choose())
  on('law',()=>choose(false))
  on('blocks',()=>{if($('blocks').checkValidity()&&num('blocks')>0)choose(false);else $('blocks').reportValidity()})
  click('reset',()=>choose())
  for(const id of ['one','closestA'])click(id,presetA)
  for(const id of ['two','closestB'])click(id,presetB)
  click('defer',()=>preset('forward/f16-gelu_tanh_backward-73','pipe'))
  click('triple',()=>preset('forward/f16-addcmul-146','pipe','free'))
  on('mode',()=>play())
  on('target',()=>play(),'input')
  on('seed',()=>{if($('seed').checkValidity())play();else $('seed').reportValidity()})
  click('shuffle',()=>{$('seed').value=(num('seed')+1)>>>0;play()})
  on('reverse',()=>play(false))
  const endpoint=i=>{$('mode').value='tick';$('target').value=limitsValue(i);play()}
  function limitsValue(i){return allEnds[rule()][i].tick}
  click('hot',()=>endpoint(0));click('cold',()=>endpoint(1))
  for(const id of ['sm','warp','read'])on(id,()=>{if($('sm').checkValidity())inspect();else $('sm').reportValidity()})
  $('packets').addEventListener('click',e=>{
    const b=e.target.closest('button[data-w]')
    if(b){$('warp').value=b.dataset.w;$('read').value=b.dataset.i;inspect()}
  })
  click('clear',()=>play())
  click('apply',()=>{
    for(const id of ['delay','sm'])if(!$(id).reportValidity())return
    edits.set(slot(),{delay:num('delay'),miss:$('route').value==='miss'})
    play(false)
  })
  $('share').addEventListener('click',async()=>{
    const u=link()
    try{await navigator.clipboard.writeText(u);show('share','Link copied')}
    catch{history.replaceState(null,'',u);show('share','Link in address bar')}
  })
  for(const id of ['card','window','family'])on(id,()=>budget())
  on('goal',()=>{goal=null;budget()},'input')
  click('tightest',()=>{goal=true;budget()})
  click('three',()=>{goal=null;$('goal').value=3000;budget()})
  $('pairRows').addEventListener('click',e=>{
    const b=e.target.closest('button[data-example]')
    if(!b)return
    const k=b.dataset.example
    const right=b.closest('tr').sectionRowIndex===1,j=right?0:1
    const family=$('family').value
    const r=family==='all'?rules.find(x=>cases[k].spans[x][j]===cases[k].spans.all[j]):family
    preset(k,r);endpoint(j)
    $('run').scrollIntoView()
  })
  on('pattern',()=>minimum(true))
  on('size',()=>minimum(),'input')
  click('witness',()=>minimum(true))
  ready=true
  let timer
  window.addEventListener('resize',()=>{clearTimeout(timer);timer=setTimeout(()=>{if(ready){bars();timeline();minimum()}},120)})
  const nav=Array.from(document.querySelectorAll('.rail a[href^="#"]'))
  const focus=()=>{
    const current=nav.filter(a=>document.querySelector(a.hash).getBoundingClientRect().top<160).at(-1)||nav[0]
    for(const x of nav)if(x===current)x.setAttribute('aria-current','location');else x.removeAttribute('aria-current')
  }
  window.addEventListener('scroll',focus,{passive:true})
  focus()
  show('status','')
}
try{setup()}catch(e){note(e);throw e}
