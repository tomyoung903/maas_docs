import {files,check,sweep,floors,exceeds,calendar,steps,kind,span} from './logic.mjs'
import {digest} from './sim.mjs'

const $=id=>document.getElementById(id),fmt=n=>n.toLocaleString('en-US')
const delta=n=>(n>0?'+':n<0?'−':'')+fmt(Math.abs(n))
const text=(k,t)=>{$(k).textContent=t},html=(k,t)=>{$(k).innerHTML=t}
const press=(ids,k)=>ids.forEach(id=>$(id).setAttribute('aria-pressed',String(k===id)))
const color=x=>x>0?'orange':x<0?'teal':'muted'
const num=x=>x.toFixed(2)+'%',label=x=>x===1?'tick':'ticks'
const policy=['At issue','Separate · whole','Separate · split','Shared · whole','Shared · split']
const ranges=['atCopy','atConflict','both']
let data,example='32-64',viewMode='atConflict',timeline,stepsList,bookings,list,minimum
let worker=null,answer=null
function section(){
  let current='top'
  for(const s of document.querySelectorAll('header,main>section'))if(s.getBoundingClientRect().top<=135)current=s.id
  if(innerHeight+scrollY>=document.documentElement.scrollHeight-3)current='verify'
  for(const a of document.querySelectorAll('.rail>a[href^="#"]')){
    if(a.hash==='#'+current)a.setAttribute('aria-current','location')
    else a.removeAttribute('aria-current')
  }
}
function populate(){
  const x=data.analysis.cases[example]
  $('task').value='one'
  $('batch').value=example.split('-')[0]
  $('live').value=8192
  $('rank').value=x.changed
  $('memory').value='0000'
  $('placement').value=3
  fields()
}
function select(key){
  const x=data.analysis.cases[key],slow=key==='32-64'
  const b=key.split('-')[0],c=slow?'load':'store'
  example=key
  press(['b32','b56'],'b'+b)
  const [u,v]=x.views
  const shift=v.slot[1]-u.slot[1]
  text('context','Batch '+b+' · 8,192 live tokens · cold cache · vLLM CUTLASS MLA decode. The two runs split the first '+fmt(x.changed-1)+' wide copies. Only the second run splits copy '+fmt(x.changed)+'.')
  html('outcome',[
    ['Copy finish','teal','−3 ticks',fmt(x.finishes[0])+' → '+fmt(x.finishes[1])],
    ['Next affected '+c,color(shift),delta(shift)+' ticks',fmt(u.slot[1])+' → '+fmt(v.slot[1])],
    ['Full launch',color(x.costDiff),delta(x.costDiff)+' ticks',fmt(u.ticks)+' → '+fmt(v.ticks)]
  ].map(([l,k,n,s])=>'<div>'+l+'<b class="'+k+'">'+n+'</b><small>'+s+'</small></div>').join(''))
  text('cause',slow?
    'The split copy ends at tick 48,379. A tensor read can start immediately, so the following tensor read moves from 48,453 to 48,450. When warp 6 asks for a load at 48,451, the second read already owns both ports. The load has to wait until 48,498.':
    'The split copy ends at tick 16,051. Warp 0 can now start its four-tick store at 16,052. A whole copy would still occupy SM 0 until 16,054. This time, finishing the copy early also brings the final exit forward.')
  html('differences','<div class="card"><h3>Which copy changed?</h3><p>Warp '+x.warp+' issues the copy at tick '+fmt(x.issue)+' at instruction '+x.pc+'. The four pieces arrive at '+x.arrivals.map(fmt).join(', ')+' in source order. The last arrival sets the earliest whole write.</p></div>'+
    '<div class="card"><h3>When did the issue order change?</h3><p>The first '+fmt(x.firstDecision)+' scheduling choices match. At the next choice, the whole run issues warp '+x.heads[0][0]+' and the split run issues warp '+x.heads[1][0]+'. The split run executes '+fmt(x.issueDiff)+' more instructions in polling loops.</p></div>')
  bookings=[calendar(x,0),calendar(x,1)]
  stepsList=steps(x,data[key])
  $('step').value=1
  text('searchTitle','Batch '+b+' · Find a '+(slow?'slowdown':'speedup'))
  draw()
  interval()
  if(!worker)populate()
}
function draw(){
  const x=data.analysis.cases[example]
  const [lo,hi,t]=timeline=span(x,viewMode)
  const fraction=a=>(a-lo)*100/(hi-lo)
  press(ranges,viewMode)
  const ticks=Array.from({length:5},(_,i)=>'<span style="left:'+25*i+'%">'+fmt(Math.floor(lo+(hi-lo)*i/4))+'</span>').join('')
  const lines=bookings.map((pair,index)=>'<div class="lineGrid">'+pair.map((items,s)=>{
    const marks=items.filter(r=>r.a<hi&&r.b>lo).map(r=>{
      const left=fraction(Math.max(r.a,lo)),width=fraction(Math.min(r.b,hi))-left
      return '<div data-type="'+r.key+'" title="'+r.what+' · ['+r.a+', '+r.b+')" style="background:'+kind[r.key][0]+';left:'+left+'%;width:'+width+'%">'+(width>26&&r.key!=='prior'?kind[r.key][1]:'')+'</div>'
    }).join('')
    return '<div class="lbl"><b>'+(s?'':index?'Split':'Whole')+'</b><span>SM '+s+'</span></div><div class="track">'+marks+'</div>'
  }).join('')+'</div>').join('')
  html('chart','<div class="stamps">'+ticks+'</div>'+lines+'<div class="gridv"><div class="needle" id="needle"></div></div>')
  Object.assign($('tick'),{min:lo,max:hi-1,value:t})
  tick()
}
function tick(){
  const [lo,hi]=timeline,t=+$('tick').value
  $('needle').style.left=((t+.5-lo)*100/(hi-lo))+'%'
  const q=bookings.map((pair,i)=>{
    const labels=pair.map((records,s)=>{
      const r=records.find(e=>e.a<=t&&t<e.b)
      return 'SM '+s+' '+(r?r.what:'unreserved')
    })
    return '<div><b>'+(i?'Split':'Whole')+'</b> · '+labels.join(' &nbsp; / &nbsp; ')+'</div>'
  })
  html('when','<span class="blue">Tick '+fmt(t)+'</span>'+q.join(''))
}
function point(e){
  const [lo,hi]=timeline,r=$('needle').parentElement.getBoundingClientRect()
  if(e.clientX<r.x||e.clientX>r.right)return
  $('tick').value=Math.floor(lo+(e.clientX-r.x)*(hi-lo)/r.width)
  tick()
}
function interval(){
  const i=+$('step').value,s=stepsList[i-1]
  $('prev').disabled=i===1
  $('next').disabled=$('last').disabled=i===stepsList.length
  text('splitCount','Step '+i+' of '+stepsList.length+' · '+(2+i)+' readings')
  const vals=[[s.lo,s.m,s.l,s.c,s.left],[s.m,s.hi,s.c,s.r,s.right]]
  const q=vals.map(([a,b,x,y,v],j)=>'<tr'+(j!==s.take?' class="focus"':'')+'><td>'+(j!==s.take?'Keep':'Drop')+'</td><td>'+fmt(a)+' → '+fmt(b)+'</td><td>'+fmt(x)+' → '+fmt(y)+'</td><td>'+delta(y-x)+'</td><td>'+v.toFixed(4)+'</td></tr>')
  html('bracket','<div class="scroll"><table><thead><tr><th>Decision</th><th>Cutoffs</th><th>Runtime in ticks</th><th>Change</th><th>Signed change per copy</th></tr></thead><tbody>'+q.join('')+'</tbody></table></div><p class="muted">'+(s.b===s.a+1?'Only copy '+fmt(s.b)+' changes.':'The next interval has '+fmt(s.b-s.a)+' possible changes.')+' A positive score points toward the requested '+(example==='32-64'?'slowdown':'speedup')+'.</p>')
}
function chart(width,bars,marker,description){
  return '<svg viewBox="0 0 '+width+' 140" role="img" aria-label="'+description+'" preserveAspectRatio="none">'+bars+marker+'</svg>'
}
function renderSweep(){
  const r=$('sweepRule').value,p=+$('phase').value
  list=sweep(data.predictions,r,p)
  const s=data.metrics.score[r+'4'].placement[p?'repeatVs3':'coldVs3']
  html('counts','<span>Faster <b>'+s.faster+'</b></span><span>Slower <b>'+s.slower+'</b></span><span>Ties <b>'+s.tied+'</b></span><span>Median <b>'+delta(s.median)+' ticks</b></span><span>Range <b>'+delta(s.min)+' to '+delta(s.max)+'</b></span>')
  const limit=Math.max(1,Math.abs(s.min),Math.abs(s.max))
  const bars=list.map((d,i)=>{
    const h=66*d.delta/limit
    return '<rect x="'+(i*5)+'" width="4" y="'+(70-Math.max(0,h))+'" height="'+Math.max(1,Math.abs(h))+'" fill="var(--'+color(d.delta)+')"><title>Batch '+d.b+' · '+d.q+' tiles · '+delta(d.delta)+' ticks</title></rect>'
  })
  html('strip',chart(list.length*5,bars.join(''),'<path d="M0 70 H985" stroke="#8391a3" stroke-width=".8"/><rect id="cross" width="4" height="140" fill="#fff" opacity=".62"/>','Signed change in ticks when all copies split. Faster calls extend down.'))
  inspect()
}
function inspect(){
  const i=+$('which').value-1,d=list[i]
  $('cross').setAttribute('x',i*5)
  text('shape','Batch '+d.b+' · '+fmt(128*d.q-127)+'–'+fmt(128*d.q)+' tokens · Whole '+fmt(d.a)+' → split '+fmt(d.d)+' ticks · '+delta(d.delta)+' ticks')
}
function table(){
  html('rows',data.metrics.rules.map(k=>{
    const s=data.metrics.score[k],m=s.both
    return '<tr'+(['00003','12103'].includes(k)?' class="focus"':'')+'>'+[k,policy[k.at(-1)],num(s.archive.mape),num(m.first.mape),num(m.repeat.mape),num(m.predReduction),m.sameDirection,m.ratioInRange].map(v=>'<td>'+v+'</td>').join('')+'</tr>'
  }).join(''))
}
function bound(){
  const t=+$('allowed').value
  const n=minimum.filter(v=>exceeds(v,t)).length
  text('failed',n+' of 180 above '+num(t/100))
  const bars=minimum.map((v,i)=>{
    const h=Math.max(1,19*v.value)
    return '<rect x="'+(i*5)+'" width="4" y="'+(135-h)+'" height="'+h+'" fill="var(--'+(exceeds(v,t)?'orange':'teal')+')"><title>'+v.k+' · '+v.value.toFixed(5)+'%</title></rect>'
  })
  html('floorBars',chart(900,bars.join(''),'<path d="M0 '+(135-t*.19)+' H900" stroke="#e6edf3" stroke-dasharray="5 3"/>',n+' pairs would exceed '+num(t/100)))
}
function fields(){
  const one=$('task').value==='one'
  $('ordinal').hidden=$('rank').disabled=!one
  $('port').hidden=$('placement').disabled=one
  text('taskHelp',one?'The first run splits all wide copies before the selected number. The second also splits that copy. Each starts cold on the shared port.':
  'The first call starts cold. The next call keeps the cache and clears the port calendar. Both use the selected destination rule.')
  answer=null
  $('save').disabled=true
  if(!worker){$('simStatus').classList.remove('error');text('simStatus','Ready. Runs locally on your CPU.');html('result','')}
}
function enable(busy){
  for(const k of ['task','batch','live','rank','placement','memory','start','reset','useShape'])$(k).disabled=busy
  $('save').disabled=busy||!answer
  $('cancel').disabled=!busy
  if(!busy){
    $('rank').disabled=$('task').value!=='one'
    $('placement').disabled=$('task').value==='one'
  }
}
function stop(reason,failed=false){
  worker?.terminate()
  worker=null
  enable(false)
  $('simStatus').classList.toggle('error',failed)
  text('simStatus',reason)
}
function completed(q){
  const hybrid=!!q.pair
  const [u,v]=hybrid?q.pair.views.map(t=>t.summary):[q.cold,q.repeat]
  const change=v.ticks-u.ticks
  const key=q.b+'-'+q.q
  let check='',desc=''
  if(hybrid){
    const a=q.pair,f=a.first
    desc='Copy '+fmt(a.rank)+' at tick '+fmt(a.views[0].pieces[0].t)+' finished at '+a.views.map(e=>fmt(e.finish)).join(' → ')+'. '+(f?'The first '+fmt(f.index)+' scheduling decisions match.':'Every scheduling decision matches.')
    const r=data.analysis.cases[key]
    if(r&&q.rule==='00003'&&a.rank===r.changed){
      if(change!==r.costDiff||f?.index!==r.firstDecision||a.views.some((e,i)=>e.finish!==r.finishes[i]||e.summary.ticks!==r.views[i].ticks))throw Error('The recorded launch disagrees with this execution.')
      check=' Matched the two native launch records.'
    }
  }else{
    desc='Repeat saving '+num(100*(1-v.ns/u.ns))+'. Both calls ran under rule '+q.rule+'.'
    const pair=data.predictions.predictedNS[key]?.[q.rule]
    if(pair){
      if(pair[0]!==u.ns||pair[1]!==v.ns)throw Error('The recorded calls disagree with this execution.')
      check=' Matched both recorded times.'
    }
  }
  const lines=[['Ticks','ticks'],['Time in ns','ns'],['Issued instructions','issues'],['Reservations','locks'],['Wide copies',v=>(v.slots-v.copies)/3],['Copies with late reads','pastLocal'],['Waiting segments','queued'],['Port wait, summed ticks','portWait'],['Sector misses','miss']]
  const rows=lines.map(([a,k])=>{
    const g=v=>typeof k==='function'?k(v):v[k],l=g(u),r=g(v)
    return '<tr><td>'+a+'</td><td>'+fmt(l)+'</td><td>'+fmt(r)+'</td><td>'+delta(r-l)+'</td></tr>'
  })
  html('result','<div class="scroll"><table><thead><tr><th>Batch '+q.b+' · '+fmt(q.t)+' tokens</th><th>'+(hybrid?'Whole':'First')+'</th><th>'+(hybrid?'Split':'Repeat')+'</th><th>Change</th></tr></thead><tbody>'+rows.join('')+'</tbody></table></div><p>'+desc+'</p>')
  answer=q
  stop('Finished. Total change '+delta(change)+' '+label(Math.abs(change))+'.'+check)
}
function runNow(e){
  e.preventDefault()
  if(worker)return
  const rank=$('task').value==='one'?+$('rank').value:null
  const cmd={b:+$('batch').value,t:+$('live').value,rule:$('memory').value+(rank===null?$('placement').value:'3'),rank}
  $('simStatus').classList.remove('error')
  text('simStatus','Starting CPU worker…')
  html('result','')
  answer=null
  enable(true)
  const names={loading:'Reading the untimed program…',whole:'Running the first cutoff…',split:'Running the adjacent cutoff…',cold:'Simulating the first call…',repeat:'Simulating the repeat call…'}
  try{
    const w=worker=new Worker(new URL('worker.mjs',import.meta.url),{type:'module'})
    w.onmessage=({data:d})=>{
      if(w!==worker)return
      if(d.error)stop(d.error,true)
      else if(d.stage)text('simStatus',names[d.stage])
      else try{completed(d.result)}catch(err){stop(err.message,true)}
    }
    w.onerror=e=>{if(w===worker)stop(e.message||'The worker failed to load.',true)}
    w.postMessage(cmd)
  }catch(err){stop(err.message,true)}
}
async function load(){
  data=check(Object.fromEntries(await Promise.all(Object.entries(files).map(async([k,h])=>{
    const r=await fetch(k+'.json')
    if(!r.ok)throw Error(k+' file unavailable')
    const b=await r.arrayBuffer()
    if(await digest(b)!==h)throw Error(k+' failed its integrity check')
    return [k,JSON.parse(new TextDecoder().decode(b))]
  }))))
  $('sweepRule').innerHTML=$('memory').innerHTML
  $('simulator').onsubmit=runNow
  $('simulator').oninput=fields
  $('reset').onclick=populate
  $('cancel').onclick=()=>stop('Canceled. The CPU worker stopped.')
  $('save').onclick=()=>{
    if(!answer)return
    const u=URL.createObjectURL(new Blob([JSON.stringify(answer,null,2)],{type:'application/json'}))
    const a=document.createElement('a')
    a.href=u;a.download='mla-'+answer.b+'-'+answer.t+'-'+answer.rule+(answer.pair?'-'+answer.pair.rank:'')+'.json'
    a.click();setTimeout(()=>URL.revokeObjectURL(u),800)
  }
  html('legend',Object.values(kind).map(([c,l])=>'<span><i style="background:'+c+'"></i>'+l+'</span>').join(''))
  for(const b of [32,56])$('b'+b).onclick=()=>select(b+'-64')
  for(const k of ranges)$(k).onclick=()=>{viewMode=k;draw()}
  $('chart').onpointermove=e=>{if(e.pointerType==='mouse')point(e)}
  $('chart').onclick=point
  $('tick').oninput=tick
  $('step').oninput=interval
  for(const [k,v] of [['next',1],['prev',-1],['last',15]])$(k).onclick=()=>{$('step').value=+$('step').value+v;interval()}
  $('sweepRule').onchange=$('phase').onchange=renderSweep
  $('which').oninput=inspect
  $('strip').onclick=e=>{
    const r=$('strip').getBoundingClientRect()
    $('which').value=1+Math.floor((e.clientX-r.x)*list.length/r.width)
    inspect()
  }
  $('useShape').onclick=()=>{
    const v=list[+$('which').value-1]
    $('task').value='pair';$('batch').value=v.b;$('live').value=v.q*128
    $('placement').value='4';$('memory').value=$('sweepRule').value
    fields()
    $('run').scrollIntoView()
    $('start').focus({preventScroll:true})
  }
  $('allowed').oninput=bound
  for(const [k,v] of [['three',300],['five',500],['tightest',668]])$(k).onclick=()=>{$('allowed').value=v;bound()}
  minimum=floors(data.cuts)
  select(example);renderSweep();table();bound()
  text('status','Checked trace files · 2.032 GHz model clock · vLLM CUTLASS MLA · No fitted timings')
  section()
  addEventListener('scroll',section,{passive:true})
  addEventListener('pagehide',()=>{if(worker)stop('Canceled.')})
}
load().catch(e=>{
  $('start').disabled=true
  $('status').classList.add('error')
  text('status','Could not load the checked data. '+e.message)
})
