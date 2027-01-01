import {verify,certify,atlas,rules} from './verify.mjs'
import {hashes} from './hashes.mjs'
const $=id=>document.getElementById(id)
const ok=(x,msg='verification failed')=>{if(!x)throw Error(msg)}
const fmt=new Intl.NumberFormat('en-US'),num=n=>fmt.format(n)
const us=n=>(n/1000).toFixed(3)
const pct=(x,d=2)=>x.toFixed(d)+'%'
const diff=(v,d=2)=>(v>0?'+':'')+pct(v,d)
const sign=n=>(n>0?'+':'')+num(n)
const min=xs=>Math.min(...xs),max=xs=>Math.max(...xs)
const operator=r=>r.label.slice(0,r.label.lastIndexOf('-'))
const gridnames=r=>r.label.slice(1+r.label.lastIndexOf('-')).replace('x',' × ')
const ref=r=>r.panel+'/'+r.label
const cases=new Map()
const card=(a,b,c,color='')=>'<div><span>'+a+'</span><b class="'+color+'">'+b+'</b><small>'+c+'</small></div>'
const all=(d,h,rows,cl='')=>{
  $(d).innerHTML='<div class="scroll"><table><thead><tr>'+h.map(s=>'<th scope="col">'+s+'</th>').join('')+
    '</tr></thead><tbody>'+rows.map((row,i)=>'<tr class="'+(cl?cl(i):'')+'">'+row.map(t=>'<td>'+t+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>'
}
const option=(e,data,current)=>{
  $(e).replaceChildren(...data.map(([k,label])=>new Option(label,k,false,String(k)===String(current))))
}
const jump=(r,str=r.label)=>'<button type="button" data-ref="'+ref(r)+'">'+str+'</button>'
const ruleNames={legacy:'legacy · baseline D',rate:'rate',wait:'wait',pipe:'pipe · proposed',own:'own',merge:'merge',slowpack:'slowpack',scalarpack:'scalarpack'}
const names=['','FFMA','BF16 pack','FP16 pack','EX2','Reciprocal','Reciprocal √']
const colors=['teal','orange','purple']
let dataset,current,active=null,worker=null,target
const load=async k=>{
  const r=await fetch(k+'.json')
  ok(r.ok,k+' unavailable')
  const b=await r.arrayBuffer()
  const hex=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),v=>v.toString(16).padStart(2,'0')).join('')
  ok(hex===hashes[k],k+' differs from its digest')
  return JSON.parse(new TextDecoder().decode(b))
}
function problem(e){
  $('status').textContent='The evidence check stopped. '+e.message
  $('status').className='warning'
  $('start').disabled=true
}
function stats(){
  const board=$('board').value,group=$('group').value
  const panel=dataset.score[board][group]
  const rows=rules.map(a=>{
    const u=panel.rules[a],r=dataset.times['prior/'+u.worst]
    return [ruleNames[a],pct(u.mape,3),pct(u.bias,3),pct(u.equalPathMape,3),
      num(u.within3.count),num(u.within10.count),u.wins+' / '+u.ties+' / '+u.losses,
      jump(r,operator(r)+' · '+num(r.tiles))+' · '+pct(u.maximum)]
  })
  all('scores',['Rule','MAPE','Bias','Path mean','≤ 3%','≤ 10%','Better / tied / worse','Worst case · blocks'],rows,i=>rules[i]==='pipe'?'focus':'')
  $('scoreNote').textContent='Board '+board+' · '+panel.valid+' of '+panel.planned+' cases · '+panel.missing+' missing · '+panel.rules.pipe.paths+' paths. Counts compare each rule with legacy.'
}
function cancel(){
  if(worker)worker.terminate()
  worker=null
  $('stop').disabled=true
  $('start').disabled=!$('grid').checkValidity()
}
function show(r,t=r.tiles){
  cancel()
  current=r
  const next=cases.get(r.panel),symbol=operator(r)
  $('panel').value=r.panel
  option('symbol',Array.from(next.keys(),k=>[k,k]),symbol)
  const selected=next.get(symbol)
  const custom=!selected.some(x=>x.tiles===t)
  option('shape',[...selected.map(x=>[x.tiles,num(x.tiles)+' blocks'+(x.panel==='prior'?' · '+gridnames(x):'')]),['custom','Custom grid']],custom?'custom':t)
  $('grid').value=t
  draw()
}
function draw(){
  cancel()
  const n=$('grid').valueAsNumber
  const valid=$('grid').checkValidity()
  const entries=cases.get(current.panel).get(operator(current))
  active=entries.find(r=>r.tiles===n)||null
  $('shape').value=active?String(n):'custom'
  $('live').replaceChildren();$('timings').replaceChildren()
  if(!valid){
    $('call').textContent='Enter a whole number of blocks from 1 to 32,768.'
    $('summary').replaceChildren()
    $('describe').textContent=''
    sizes(entries)
    return
  }
  const arm=$('arm').value,q=dataset.programs[current.path]
  const measured=active&&current.panel==='prior'
  const brief=active?us(active.ns[arm])+' µs':'Run to calculate'
  const f=active?Object.values(active.ns):[]
  const s=active?us(min(f))+'–'+us(max(f))+' µs across rules':'Custom grid'
  let result=card(arm+' · simulation',brief,s,'teal')
  if(measured){
    const record=dataset.obstruction.rows.find(r=>r.name===active.label)
    for(const [i,b]of ['A','B'].entries()){
      const [l,m,h]=record[b]
      result+=card('Board '+b+' median',us(m)+' µs',us(l)+'–'+us(h)+' µs · 21 runs',colors[i+1])
    }
    $('timings').innerHTML=chartOf(active,record,arm)
  }else{
    result+=card('Projected path',num(q.path.length)+' steps',q.arity+' input'+(q.arity>1?'s':'')+' · one output')
    result+=card('Device time',active?'Pending':'Unmeasured',active?'Held-out case':'Outside the registered grids','orange')
    if(active)$('timings').innerHTML=chartOf(active,null,arm)
  }
  $('summary').innerHTML=result
  const bytes=n*2048*(1+q.arity)
  $('describe').textContent=num(n)+' blocks · '+num(n*1024)+' elements · '+num(4*n*q.path.length)+' warp issues · '+q.cap+' resident blocks per SM at most · '+
   (bytes/1048576).toFixed(3)+' MiB total · '+(bytes<=132644864?'all reads hit L2':'all reads miss L2')+' under the assumed repetition rule.'
  $('call').textContent=active?'The values above were computed in advance. Simulate to check the time and both event signatures locally.':'This custom grid has no stored result. Simulate it locally.'
  $('start').disabled=false
  sizes(entries)
}
function chartOf(r,obs,arm){
  const keys=obs?[...rules,'A','B']:rules
  const axis=max([...Object.values(r.ns),...(obs?[obs.A[2],obs.B[2]]:[])])
  let html='<div class="bars" aria-label="Durations in microseconds">'
  for(const k of keys){
    const sim=rules.includes(k)
    const t=sim?r.ns[k]:obs[k][1]
    const color=sim?(k===arm?'teal':'blue'):(k==='A'?'orange':'purple')
    const name=sim?k:'Board '+k
    const value=sim?(obs?diff(100*(t/obs.A[1]-1),1):sign(t-r.ns.legacy)+' ns'):'median'
    html+='<div class="timing '+color+'">'+(sim?'<button class="word" type="button" data-arm="'+k+'" aria-pressed="'+(k===arm)+'">'+name+'</button>':'<b>'+name+'</b>')+
      '<div class="lane"><i style="width:'+100*t/axis+'%"></i></div><span>'+us(t)+' µs</span><small>'+value+'</small></div>'
  }
  html+='</div><p class="muted">'+(obs?'Last column shows signed error against board A.':'Last column shows the change from legacy.')+' Select a rule name to replay it.</p>'
  if(obs){
    html+='<details><summary>All 42 retained times in ns</summary>'
    for(const b of ['A','B'])html+='<p>Board '+b+'</p><div class="trials">'+dataset.samples[b][r.label].join(' · ')+'</div>'
    html+='</details>'
  }
  return html
}
function sizes(rows){
  const arm=$('arm').value
  $('selected').textContent=arm
  $('sizeTitle').textContent=operator(current)+' · '+rows.length+' registered grids'
  $('sizeNote').textContent=current.panel==='prior'?'Times are in µs. A larger gap means a larger relative miss. Each row starts at zero and ends at its longest time.':'Times are in µs. The scale for each row ends at the slowest prediction. No device observations are available for these grids.'
  const header=['Blocks','Range and selected time',arm,'A','B']
  const data=rows.map(r=>{
    const ns=Object.values(r.ns),obs=dataset.obstruction.rows.find(o=>r.label===o.name)
    const points=[[min(ns),r.ns[arm],max(ns)]]
    if(obs)points.push(obs.A,obs.B)
    const lim=max(points.map(x=>x[2]))
    const track=points.map(([l,m,h],i)=>'<span class="'+colors[i]+'" style="left:'+100*l/lim+'%;width:'+100*(h-l)/lim+'%;top:'+(5+i*6)+'px"></span><i class="'+colors[i]+'" style="left:'+100*m/lim+'%;top:'+(2+i*6)+'px"></i>').join('')
    return [jump(r,num(r.tiles)),'<div class="line" aria-hidden="true">'+track+'</div>',us(r.ns[arm]),obs?us(obs.A[1]):'—',obs?us(obs.B[1]):'—']
  })
  all('sizeRows',header,data,i=>rows[i]===active?'focus':'')
}
function simulate(){
  if(!$('grid').reportValidity())return
  cancel()
  const tiles=$('grid').valueAsNumber,arm=$('arm').value,ordered=$('order').value==='ordered'
  const program={...dataset.programs[current.path],tiles}
  const expected=active?dataset.signatures[active.program][arm]:null
  const fail=msg=>{
    cancel();$('call').textContent='Simulation stopped. '+msg
    $('live').replaceChildren()
  }
  const w=worker=new Worker(new URL('./worker.mjs',import.meta.url),{type:'module'})
  $('stop').disabled=false;$('start').disabled=true
  $('live').replaceChildren()
  $('call').textContent='Scheduling '+num(tiles*4*program.path.length)+' warp issues locally. Large grids may take a while.'
  w.onerror=e=>{if(worker===w)fail(e.message||'Worker unavailable.')}
  w.onmessage=({data:r})=>{
    if(worker!==w)return
    cancel()
    try{
      if(r.error)throw Error(r.error)
      const {clock:c,front:f,trace}=r
      ok(c.issues===tiles*4*program.path.length&&c.exits===tiles&&trace.length===program.path.length,'Inconsistent event count.')
      if(expected){
        ok(c.ns===active.ns[arm]&&JSON.stringify([c.ticks,c.signature,f.launchSig])===JSON.stringify(expected),'The replay differs from its recorded signatures.')
      }
      $('call').textContent=arm+' · '+us(c.ns)+' µs · '+num(c.ticks)+' ticks. '+(expected?'Time and both signatures matched.':'Custom run complete. No stored reference.')
      const info=card('First block retired',num(c.first)+' ticks',num(c.exits)+' blocks retired')+
        card('Replacement blocks',num(c.refills),num(f.deferred)+' delays across all admissions')+
        card('Peak live reads per SM',num(c.peak)+' sectors',num(c.reads)+' loads · '+num(c.stores)+' stores')
      $('live').innerHTML='<div class="compare">'+info+'</div><details><summary>First warp of block zero · every instruction</summary><p>All times are in ticks. The service end frees the local unit. A load may still be waiting for memory. An arithmetic result can become ready before or after its service ends.</p><div id="trace"></div></details>'
      const data=trace.map(([j,t,done,end])=>{
        const [u,k,d,a,kind]=program.path[j]
        const label=names[kind]||(['Local','Load','Store','Exit'][k])
        return [j,label,num(t),num(end),num(done),program.parents[j].join(', ')||'—']
      })
      all('trace',['Index','Class','Issue','Service end','Result ready','Source indices'],data)
    }catch(e){fail(e.message)}
  }
  w.postMessage({program,arm,ordered})
}
function prove(){
  const key=['device','bounds','scope','scale'].map(id=>$(id).value).join('-')
  const {rows,by}=dataset.obstruction,w=by[key]
  const {board,free,data}=atlas(rows,key)
  certify(rows,key,w)
  target=w.error
  const [a,b,c]=w.cut
  const pairs=w.edges.map(([k,weight])=>{
    const {row:r,l,h}=data[k>>1]
    return [jump(dataset.times['prior/'+r.name],r.op+' · '+num(r.tiles)),k%2?'Upper':'Lower',num(k%2?h:l),num(k%2?r.fast:r.slow),num(weight)]
  })
  const [p,q]=w.error
  $('bound').innerHTML=card('Smallest worst error',pct(100*p/q,4),num(p)+' / '+num(q),'orange')+
    card('Constraints that force it',pairs.length+' sides',w.decomposition.length===1?'1 closed comparison':w.decomposition.length+' closed comparisons')+
    card('Feasible at this limit',num(data.length)+' cases','Board '+board+' · all inequalities checked','teal')
  const sum=sign(a)+' + '+num(b)+' × e'+(free?'':(c<0?' − ':' + ')+num(Math.abs(c)))+' ≥ 0'
  $('sum').textContent='The positive weights cancel every operator and shape offset'+(free?' and the common multiplier. ':'. The multiplier equals one. ')+'Adding the constraints gives '+sum+'.'
  all('edges',['Case · blocks','Side','Observed (ns)','Simulated (ns)','Weight'],pairs)
  decide()
}
function decide(){
  const [p,q]=target,v=Number($('goal').value)
  const pass=BigInt(v)*BigInt(q)>=10000n*BigInt(p)
  $('percent').textContent=pct(v/100)
  $('verdict').innerHTML=pass?'<b class="teal">Feasible in this relaxation.</b> A mathematical assignment can meet the selected tolerance. There is no guarantee a shared physical rule can produce those choices.':'<b class="orange">Impossible for this family.</b> One or more cases must miss by at least '+num(p)+' / '+num(q)+' (about '+pct(100*p/q,4)+'), even with these freedoms.'
}
function link(){
  const u=new URL(location.href)
  u.search=''
  for(const [name,v]of Object.entries({ref:ref(current),blocks:$('grid').value,rule:$('arm').value,engine:$('order').value}))u.searchParams.set(name,v)
  u.hash='#run'
  navigator.clipboard.writeText(u.href).then(()=>{$('share').textContent='Copied';setTimeout(()=>{$('share').textContent='Copy link'},1500)}).catch(()=>{
    $('call').replaceChildren(Object.assign(document.createElement('a'),{href:u.href,textContent:u.href}))
  })
}
function bind(){
  const first=(panel,key)=>cases.get(panel).get(key||cases.get(panel).keys().next().value)[0]
  $('panel').onchange=()=>show(first($('panel').value))
  $('symbol').onchange=()=>show(first($('panel').value,$('symbol').value))
  $('shape').onchange=()=>{
    if($('shape').value==='custom'){$('grid').select();return}
    const t=Number($('shape').value)
    show(cases.get(current.panel).get(operator(current)).find(x=>x.tiles===t))
  }
  $('grid').oninput=draw;$('arm').onchange=draw;$('order').onchange=draw
  $('start').onclick=simulate;$('share').onclick=link
  $('stop').onclick=()=>{cancel();$('call').textContent='Simulation stopped.'}
  for(const e of ['board','group'])$(e).onchange=stats
  for(const e of ['scope','scale','bounds','device'])$(e).onchange=prove
  $('goal').oninput=decide
  document.addEventListener('click',e=>{
    const b=e.target.closest('button')
    if(!b)return
    const {ref:key,arm,goal}=b.dataset
    if(key){
      const local=$('examples').contains(b)
      show(dataset.times[key])
      if(!local)$('run').scrollIntoView()
    }else if(arm){
      $('arm').value=arm;draw()
      if(!e.detail)$('timings').querySelector('button[data-arm="'+arm+'"]').focus({preventScroll:true})
    }else if(goal){$('goal').value=goal;decide()}
    else if(b.id==='four'||b.id==='eight'){
      $('device').value='A';$('bounds').value='range';$('scope').value='all';$('scale').value=b.id==='four'?'fixed':'free'
      prove();$('proof').scrollIntoView()
    }
  })
  for(const x of document.querySelectorAll('.rail a[href^="#"]'))x.onclick=()=>{
    document.querySelector('.rail a[aria-current]')?.removeAttribute('aria-current')
    x.setAttribute('aria-current','location')
  }
}
async function init(){
  dataset=Object.fromEntries(await Promise.all(Object.keys(hashes).map(async k=>[k,await load(k)])))
  const check=verify(dataset)
  for(const r of Object.values(dataset.times)){
    const key=operator(r)
    ok(/^[a-z0-9_]+(?:-[a-z0-9_]+)*$/.test(key),'operator label')
    if(!cases.has(r.panel))cases.set(r.panel,new Map())
    const m=cases.get(r.panel)
    if(!m.has(key))m.set(key,[])
    const list=m.get(key)
    if(list.length)ok(list[0].path===r.path,'symbol split across paths')
    list.push(r)
    for(const arm of rules){
      const [ticks,p,q]=dataset.signatures[r.program][arm]
      ok(Math.ceil(125*ticks/254)===r.ns[arm]&&typeof p==='string'&&typeof q==='string','clock reference')
    }
  }
  for(const [p,d]of cases)for(const group of d.values()){
    group.sort((a,b)=>a.tiles-b.tiles)
    ok(group.length===(p==='forward'?14:16))
  }
  const q=new URL(location.href).searchParams
  const row=Object.hasOwn(dataset.times,q.get('ref'))?dataset.times[q.get('ref')]:dataset.times['prior/mse-37x1024']
  const n=Number(q.get('blocks'))
  const arm=rules.includes(q.get('rule'))?q.get('rule'):'pipe'
  option('arm',rules.map(k=>[k,ruleNames[k]]),arm)
  if(q.get('engine')==='ordered')$('order').value='ordered'
  all('laws',['Rule',...names.slice(1)],rules.map(k=>[k,...dataset.constants[k].map(([name,t,z])=>name+' '+t+' / '+z)]))
  show(row,Number.isInteger(n)&&n>=1&&n<=32768?n:row.tiles)
  stats();prove();bind()
  $('status').textContent='Verified '+num(check.samples)+' samples, '+num(check.inequalities)+' inequalities and '+check.certificates+' exact bounds in this browser.'
  if(location.hash&&['#run','#proof','#sizes','#results','#verify','#example','#next'].includes(location.hash))$(location.hash.slice(1)).scrollIntoView()
}
init().catch(problem)
