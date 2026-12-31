import {audit,names,defaults,reason,construct,evaluate} from './read.mjs'
const $=id=>document.getElementById(id)
const put=(id,v)=>$(id).textContent=v
const html=(id,v)=>$(id).innerHTML=v
const num=x=>x.toLocaleString('en-US')
const amount=v=>Number.isFinite(v)?num(v):'∞'
const tick=x=>num(x)+(x===1?' tick':' ticks')
const opt=(v,name)=>'<option value="'+v+'">'+name+'</option>'
const legend=[['gap','Minimum gap','blue'],['own','Own wait','teal'],['later','Later wait','purple'],['unsafe','Can fail','orange']]
const keys=['','ff','bf','fp','ex','rc']
let list,data,path,limits,score,failure=0,saved=null

async function load(){
  const req=await fetch('records.bin')
  if(!req.ok)throw Error('Cannot load records')
  const bytes=await req.arrayBuffer()
  const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))).map(u=>u.toString(16).padStart(2,'0')).join('')
  if(hash!=='c38de15ea855ab84f7a5b154db5f1e0cc10d5bf212eb66146350a3a1e56a2864')throw Error('Record hash mismatch')
  return new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).json()
}
const fieldIds=['cap1','cap2','cap3','cap4','drop4','cap5','drop5']
function values(){
  const q=defaults()
  for(const id of fieldIds){
    const el=$(id)
    if(!el.validity.valid||el.value!==''&&!Number.isInteger(el.valueAsNumber))return null
    q[id.slice(0,-1)][+id.slice(-1)]=el.value===''?Infinity:el.valueAsNumber
  }
  return q
}
function read(){
  limits=values();failure=0
  $('failure').hidden=true
  if(!limits){
    put('verdict','Enter a whole number from 0 through 9,999 or clear the field.')
    $('verdict').className='orange';put('message','')
    for(const id of ['track','tally','r1','r2','r3','r4','r5'])put(id,'')
    $('shown').hidden=true
    return
  }
  score=evaluate(list,limits)
  const {stats,bad,fails}=score
  for(let k=1;k<=5;k++){
    const el=$('r'+k);el.className=fails[k]?'orange':'teal'
    el.textContent=fails[k]?num(fails[k])+' can fail':'Covered'
  }
  const n=bad.length
  $('verdict').className=n?'orange':'teal'
  put('verdict',num(5737-n)+' of 5,737 reads guaranteed')
  put('message',n?(n===1?'One read can issue too early.':num(n)+' reads can fail. Each has a legal schedule.'):'Every allowed schedule protects these inputs.')
  html('track',legend.map(([k,,c])=>stats[k]?'<i class="'+c+'" style="flex:'+stats[k]+'"></i>':'').join(''))
  html('tally',legend.map(([k,title,c])=>'<span><i class="'+c+'"></i>'+title+' <b>'+num(stats[k])+'</b></span>').join(''))
  $('failure').hidden=!n
  if(n)put('position','')
  draw()
}
function select(p,index){
  path=p;$('program').value=p.sig
  html('edge',p.edges.length?p.edges.map(([i,j,,,k],x)=>opt(x,names[k]+' · '+i+' → '+j)).join(''):opt(0,'No target read'))
  $('edge').value=index
  draw()
}
function example(type){
  const q=defaults();q.cap[4]=q.cap[5]=Infinity
  const k=keys.indexOf(type)
  if(k>0){
    if(k<=3)q.cap[k]=5
    else{q.cap[k]=k===4?41:28;q.drop[k]++}
  }
  if(type==='pipe'){q.cap[4]=38;q.cap[5]=42;q.drop[4]=q.drop[5]=0}
  if(type==='clear'){q.cap.fill(Infinity);q.drop.fill(Infinity)}
  for(const id of fieldIds){
    const v=q[id.slice(0,-1)][+id.slice(-1)]
    $(id).value=Number.isFinite(v)?v:''
  }
  for(const el of document.querySelectorAll('#examples button'))el.setAttribute('aria-pressed',el.dataset.try===type)
  read()
  const w=data.witness[k>0?type:'rc'],p=data.programs[w.program]
  select(p,p.edges.findIndex(e=>e[0]===w.edge[0]&&e[1]===w.edge[1]))
  if(score.bad.length){
    let pos=score.bad.findIndex(([x,n])=>x===path&&n===+$('edge').value)
    if(pos>=0){failure=pos;put('position',num(pos+1)+' of '+num(score.bad.length))}
  }
}
function showBad(next){
  if(!score.bad.length)return
  failure=next?(failure+1)%score.bad.length:0
  select(...score.bad[failure])
  put('position',num(failure+1)+' of '+num(score.bad.length))
  if(!next)$('inspect').scrollIntoView({block:'start'})
}
function clockRows(w,edge){
  const [i,j,s,u]=edge
  const bits=mask=>[0,1,2,3,4,5].filter(x=>mask&(1<<x)).join(', ')||'—'
  let first=Math.max(0,i-2),last=Math.min(path.code.length-1,j+2)
  const entries=path.code.map(([g,k,wr,mask],a)=>{
    const t=w.issue[a],d=w.cost[a],flag=a===i?'Producer':a===j?'Read':u>0&&a===s?'Writer':u>0&&a===u?'Wait':''
    return [a,names[k],t,d,t+d,wr===7?'—':wr,bits(mask),flag]
  })
  html('clock',entries.slice(first,last+1).map(a=>'<tr class="'+(a[7]?'special':'')+'">'+
    a.slice(0,7).map((v,k)=>'<td>'+v+(k===0&&a[7]?' · '+a[7]:'')+'</td>').join('')+'</tr>').join(''))
  saved={program:path.sig,display:path.title,edge,limits:{cap:limits.cap,drop:limits.drop},
    note:'Null means unlimited. Times in ticks. Rows are [gap, tag, write, mask].',
    code:path.code,roles:path.roles,issue:w.issue,delay:w.cost}
}
function draw(){
  if(!path)return
  const index=+$('edge').value,e=path.edges[index],n=path.edges.length
  saved=null
  $('edge').disabled=n===0;$('prev').disabled=!index;$('next').disabled=index>=n-1
  $('shown').hidden=!e||!limits
  put('recordMeta',path.panel+' panel · '+path.code.length+' instructions · '+n+' possible '+(n===1?'read':'reads')+
    (n?' · '+(index+1)+' of '+n:' in the six classes'))
  if(!e||!limits)return
  const [i,j,s,u,k,g,m]=e,q=limits,why=reason(e,q),bad=why==='unsafe',cap=q.cap[k],drop=q.drop[k]
  const gate=u>i,alt=gate&&s!==i
  const extra=path.extra.some(([a,b])=>a===i&&b===j)
  const r=path.roles[i][1][0]
  const title={gap:'Minimum gap covers the delay',later:'A later writer protects the read',own:'The read waits for its own producer',unsafe:'The read can issue one tick early'}
  put('edgeVerdict',title[why]);$('edgeVerdict').className=bad?'orange':'teal'
  const base=path.base,A=alt?base[s]-base[i]:0,B=gate?base[j]-base[u]:0,G=g-A-B
  const pieces=gate?[[A,'Head start','blue'],[G,'Writer to wait','purple'],[B,'After wait','blue']]:[[g,'Issue gap','blue']]
  if(bad)pieces.push([1,'Late','orange'])
  html('timeline','<div class="ends"><span>Write '+i+' · t + 0</span><span>Read '+j+' · t + '+g+'</span></div>'+
    '<div class="segments">'+pieces.filter(a=>a[0]).map(([len,label,c])=>'<i style="flex:'+len+'" class="'+c+'"></i>').join('')+'</div>'+
    '<div class="gaps">'+pieces.map(([len,label,c])=>'<div>'+label+'<b class="'+c+'">'+tick(len)+'</b></div>').join('')+'</div>')
  $('timeline').setAttribute('aria-label','Minimum gap '+tick(g)+'. '+pieces.map(([len,label])=>label+' '+tick(len)).join('. '))
  let text=names[k]+' at '+i+' writes register '+r+'. Instruction '+j+' can read it after at least '+tick(g)+'. '
  if(alt)text+='Writer '+s+' and wait '+u+' use barrier '+path.code[s][2]+'. The margin is '+A+' + '+B+' = '+tick(m)+'. '
  else if(gate)text+='Wait '+u+' observes barrier '+path.code[s][2]+' from the producer. Its delay can be arbitrarily long. '
  if(why==='gap')text+='The ceiling of '+tick(cap)+' fits in the gap.'
  if(why==='later')text+='A permitted decrease of '+tick(drop)+' fits in that margin.'
  if(bad){
    const proof=construct(path,e,q)
    text+='Set the producer delay to '+tick(proof.D)+'. '
    if(alt)text+='Give later operations of this class a delay of '+tick(proof.remaining)+'. '
    text+='The read can issue at tick '+proof.issue[j]+' while this result arrives at tick '+(proof.issue[j]+1)+'.'
    clockRows(proof,e)
  }
  put('logic',text)
  put('watch','Ceiling '+amount(cap)+(k===4||k===5?' · Decrease '+amount(drop):'')+
    ' · '+(extra?'Conservative set only':'Both dependency sets')+' · Local register labels')
  $('exhibit').hidden=!bad
}
function download(){
  if(!saved)return
  const a=document.createElement('a')
  a.download='dependency-'+saved.program+'-'+saved.edge[0]+'-'+saved.edge[1]+'.json'
  a.href=URL.createObjectURL(new Blob([JSON.stringify(saved,null,2)+'\n'],{type:'application/json'}))
  a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)
}
async function setup(){
  data=await load();list=audit(data)
  html('program',list.map(p=>opt(p.sig,p.title+' · '+p.panel)).join(''))
  for(const el of document.querySelectorAll('main [disabled]'))el.disabled=false
  for(const el of document.querySelectorAll('[data-try]'))el.onclick=()=>{
    example(el.dataset.try)
    if(el.closest('#conditions'))$('inspect').scrollIntoView()
  }
  for(const id of fieldIds)$(id).oninput=()=>{
    for(const el of document.querySelectorAll('#examples button'))el.setAttribute('aria-pressed','false')
    read()
  }
  $('program').onchange=()=>select(data.programs[$('program').value],0)
  $('edge').onchange=draw
  $('prev').onclick=()=>{$('edge').selectedIndex--;draw()}
  $('next').onclick=()=>{$('edge').selectedIndex++;draw()}
  $('first').onclick=()=>showBad(false);$('more').onclick=()=>showBad(true)
  $('save').onclick=download
  example('limit')
  const links=Array.from(document.querySelectorAll('.rail a[href^="#"]'))
  function updated(){
    let a=links[0]
    for(const el of links)if($(el.hash.slice(1)).getBoundingClientRect().top<=110)a=el
    if(innerHeight+scrollY>=document.documentElement.scrollHeight-3)a=links.at(-1)
    for(const el of links)if(el===a)el.setAttribute('aria-current','location');else el.removeAttribute('aria-current')
  }
  addEventListener('scroll',updated,{passive:true});updated()
  const anchor=location.hash.slice(1)
  if(anchor&&$(anchor))$(anchor).scrollIntoView()
}
setup().catch(e=>{put('verdict','Verification stopped. '+e.message);$('verdict').className='orange';throw e})
