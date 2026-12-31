import {settings,maps,discounts,bands} from './study.mjs'
import {objects} from './routed.mjs'
const $=id=>document.getElementById(id)
const all=q=>Array.from(document.querySelectorAll(q))
const digits=new Intl.NumberFormat('en-US')
const fmt=n=>digits.format(n),us=n=>(n/1000).toFixed(3)+' μs'
const perc=x=>x.toFixed(2)+'%',raw=a=>a.traffic.reduce((s,n)=>s+32*n,0)
const bytes=n=>(n/1e6).toFixed(3)+' MB'
const elem=(kind,s,cls)=>{
  const d=document.createElement(kind)
  if(s!==undefined)d.textContent=s
  if(cls)d.className=cls
  return d
}
const btn=(s,f)=>{
  const d=elem('button',s);d.type='button';d.addEventListener('click',f)
  return d
}
const keys=['cold','repeat','control']
const label={cold:'First',repeat:'Repeat',control:'Free service'}
const colors={cold:'blue',repeat:'teal',control:'purple'}
const node=(tag,txt)=>typeof txt==='object'?elem(tag):elem(tag,txt)
function row(parent,vals,head=false){
  const tr=elem('tr')
  for(const [i,v]of vals.entries()){
    const d=node(i===0||head?'th':'td',v)
    if(typeof v==='object')d.append(v)
    if(i===0&&!head)d.scope='row'
    tr.append(d)
  }
  parent.append(tr)
  return tr
}
let data,worker=null,result=null,chosen=5
const little=['blue','purple','teal','green','orange','blue']
const steps={loading:'Checking the untimed program…',cold:'1 / 3 · Starting with an empty cache…',repeat:'2 / 3 · Keeping the cache contents…',control:'3 / 3 · Removing the selected queue charge…'}
function talk(value,busy=false){
  $('message').textContent=value
  $('message').dataset.busy=String(busy)
  $('cancel').hidden=!busy
  $('go').textContent=busy?'Restart':'Run model'
}
function done(){
  if(worker)worker.terminate()
  worker=null
}
function failure(e){
  done()
  $('fault').textContent=e+' Check the inputs and try again, or use the offline kit below.'
  $('fault').hidden=false
  talk('No new prediction.')
}
function settingsFromForm(){
  return settings($('batch').valueAsNumber,$('length').valueAsNumber,$('map').value,$('free').value)
}
function edit({b,t,layout,discount}){
  $('batch').value=b;$('length').value=t;$('map').value=layout;$('free').value=discount
}
function resultURL(p){
  const u=new URL(location.href)
  u.search=new URLSearchParams({batch:p.b,length:p.t,route:p.layout,free:p.discount})
  return u
}
function launch(p){
  done()
  edit(p)
  $('fault').hidden=true
  $('result').hidden=$('chart').hidden=$('traffic').hidden=true
  $('command').replaceChildren()
  $('actual').replaceChildren(elem('p','Waiting for this run to finish.'))
  $('ranking').querySelectorAll('button').forEach(a=>a.setAttribute('aria-pressed','false'))
  result=null
  talk(steps.loading,true)
  const w=worker=new Worker(new URL('worker.mjs',import.meta.url),{type:'module'})
  w.onerror=e=>{if(w===worker)failure(e.message||'The browser could not run the worker.')}
  w.onmessage=({data:x})=>{
    if(w!==worker)return
    if(x.error){failure(x.error);return}
    if(x.stage){talk(steps[x.stage],true);return}
    done()
    try{
      result=x.result
      const u=resultURL(result.cfg)
      history.replaceState(null,'',u.href)
      draw()
      const r=result.cfg
      talk('Finished batch '+r.b+' × '+fmt(r.t)+' tokens · '+fmt(result.cold.issues)+' warp instructions on the first call.')
    }catch(e){failure(e.message)}
  }
  w.postMessage(p)
}
function submit(){
  if(!$('controls').reportValidity())return
  try{launch(settingsFromForm())}catch(e){failure(e.message)}
}
function inspect(k,j){
  const a=result[k],m=a.bands[j],w=m.witness
  chosen=j
  for(const e of all('.band'))e.setAttribute('aria-pressed',String(+e.dataset.id===j))
  $('detail').replaceChildren(elem('strong',bands[j]+' · '+fmt(m.count)+(j===0?' issues':' instructions'),little[j]))
  if(!w){$('detail').append(elem('p','No instructions in this group.'));return}
  const lead=j===0?'Last issue':'Last completion'
  const text=lead+' on warp '+w.w+' at PC '+w.pc+'. Issued at tick '+fmt(w.time)+', completed at '+fmt(w.done)+'.'
  $('detail').append(elem('p',text))
  if(j!==0)$('detail').append(elem('p','This instruction spans '+fmt(w.done-w.time)+(w.done-w.time===1?' tick':' ticks')+' from issue to completion. The next dependency check gives tick '+fmt(w.ready)+'.','muted'))
}
function timeline(k,select=true){
  if(!result)return
  for(const d of all('[data-arm]'))d.setAttribute('aria-pressed',String(d.dataset.arm===k))
  const a=result[k],max=Math.max(...keys.map(x=>result[x].ticks)),pos=t=>(100*t/max)+'%'
  $('endTime').textContent=label[k]+' · '+fmt(a.ticks)+' ticks · '+us(a.ns)
  const axis=elem('div')
  for(const n of [0,0.5,1])axis.append(elem('span',n===1?fmt(max)+' ticks':fmt(Math.floor(n*max))))
  $('ruler').replaceChildren(axis)
  const tracks=$('tracks')
  tracks.replaceChildren()
  let last=0
  for(const [j,slot]of a.bands.entries()){
    if(slot.through===a.ticks)last=j
    const strip=btn(undefined,()=>inspect(k,j))
    strip.className='band';strip.dataset.id=j
    const t=elem('span',undefined,'track')
    if(slot.count){
      const bar=elem('i'),end=elem('em')
      bar.style.left=pos(slot.first);bar.style.width=pos(slot.through-slot.first)
      bar.style.background='var(--'+little[j]+')'
      end.style.left='min(calc(100% - 1px), '+pos(slot.issued)+')'
      t.append(bar,end)
      strip.title='First issue '+fmt(slot.first)+', last issue '+fmt(slot.issued)+', end '+fmt(slot.through)
    }
    strip.append(elem('span',bands[j]),t,elem('span',slot.count?us(Math.ceil(slot.through*1000/2032)):'—'))
    tracks.append(strip)
  }
  inspect(k,select?last:chosen)
  const pcs=[...new Set(a.ends.map(w=>w.pc))],tail=a.ticks-a.bands[0].through
  const msg=tail>0?'The last issue slot closes at tick '+fmt(a.bands[0].through)+'. Outstanding work keeps the launch open for another '+fmt(tail)+(tail===1?' tick.':' ticks.'):'The launch finishes as the last issue slot closes.'
  $('tail').textContent=msg+' Final '+(pcs.length===1?'instruction':'instructions')+' at PC '+pcs.join(', ')+'.'
}
function verdict(k){
  const v=result[k],x=v.compare,diff=v.ticks-result.cold.ticks
  const lead=k==='repeat'?'Repeat':'Free service'
  const msg=diff===0?'finishes at the same tick':('finishes '+fmt(Math.abs(diff))+(Math.abs(diff)===1?' tick ':' ticks ')+(diff<0?'earlier':'later'))
  if(!x.sameOrder){
    const z=x.first
    return lead+' '+msg+'. The issue path changed'+(z?' at grant '+fmt(z.i+1)+' (warp '+z.cold[0]+', PC '+z.cold[1]+', tick '+fmt(z.cold[2])+' → warp '+z.other[0]+', PC '+z.other[1]+', tick '+fmt(z.other[2])+').':'.')
  }
  return lead+' '+msg+'. The issue path is identical. '+fmt(x.earlier)+' earlier completions, '+fmt(x.later)+' later completions and '+fmt(x.readyChanges)+' changes to readiness.'
}
function traffic(){
  $('sectors').replaceChildren()
  for(const k of keys){
    const v=result[k]
    row($('sectors'),[label[k],us(v.ns),...['issues','hit','held','miss','writes','omitted'].map(c=>fmt(v[c])),bytes(raw(v))])
  }
  $('buffers').replaceChildren()
  objects.forEach((name,i)=>row($('buffers'),[name,...keys.map(k=>fmt(result[k].traffic[i]*32)+' B')]))
  const s=result.repeat.compare.largest
  $('example').textContent=s?'Largest advance on repeat · Warp '+s.w+' issued PC '+s.pc+' at tick '+fmt(s.t)+'. Its completion moved from '+fmt(s.cold)+' to '+fmt(s.done)+'. The next dependency check gave tick '+fmt(s.coldReady)+' on the first call and '+fmt(s.ready)+' on repeat.':'Compare the queue traffic above. Per-instruction advances require matching issue paths and an earlier completion.'
}
function draw(){
  const {b,t,q,layout,discount}=result.cfg
  $('selection').textContent='Batch '+b+' × '+fmt(t)+' tokens · '+q+(q===1?' tile':' tiles')+' · '+maps[layout]+' · Free service for '+discounts[discount][1].toLowerCase()
  $('result').hidden=$('chart').hidden=$('traffic').hidden=false
  $('readout').replaceChildren()
  for(const k of keys){
    const r=result[k],a=btn(undefined,()=>{timeline(k);$('time').scrollIntoView()})
    a.dataset.arm=k
    a.append(elem('span',label[k]),elem('b',us(r.ns),colors[k]),elem('small',fmt(r.ticks)+' ticks · '+bytes(raw(r))+' sent'))
    $('readout').append(a)
  }
  const both=verdict('repeat').slice(6)===verdict('control').slice(12)
  if(both&&result.repeat.compare.sameOrder)$('verdict').replaceChildren(elem('p','Repeat and free service both '+verdict('repeat').slice(7).replace(/^finishes /,'finish ')))
  else $('verdict').replaceChildren(elem('p',verdict('repeat')),elem('p',verdict('control')))
  $('command').replaceChildren(elem('span','Current run '),elem('code','node predict.mjs '+b+' '+t+' --layout '+layout+' --control '+discount))
  timeline('cold');traffic();actual();ranking()
}
function actual(){
  const box=$('actual')
  if(!result)return
  if(data===false){box.textContent='The comparison table is unavailable. The simulator above works independently.';return}
  if(!data){box.textContent='Loading the separate observation table…';return}
  const {b,t,q}=result.cfg,key=b+'-'+t
  const d=data.actual[key],pending=data.prospective.includes(key)
  box.replaceChildren(elem('h3','Batch '+b+' × '+fmt(t)+' tokens'))
  if(!d){
    box.append(elem('p','No exact timing for this shape in the two comparison sets.'))
    const near=Object.keys(data.actual).map(s=>s.split('-').map(Number)).filter(x=>x[0]===b&&Math.ceil(x[1]/128)===q)
    if(near.length){
      const pick=near.sort((x,y)=>Math.abs(x[1]-t)-Math.abs(y[1]-t))[0]
      const next=btn('Run '+pick[0]+' × '+pick[1]+' with its own measurements ↑',()=>{
        launch(settings(pick[0],pick[1],result.cfg.layout,result.cfg.discount))
        $('run').scrollIntoView()
      })
      next.className='word'
      box.append(next)
    }else box.append(elem('p','Choose “Free inputs” or “Archive example” above for measured shapes.','muted'))
  }else{
    const archive=!!d.archive
    box.append(elem('p',archive?'Archive protocol · '+d.n+' samples. Shown against the first simulated call.':'Transfer experiment · '+d.n+' samples per device and condition. The first call follows a 256 MiB memory pass.'))
    const panel=elem('div',undefined,'scroll'),table=elem('table'),head=elem('thead'),body=elem('tbody')
    row(head,['Condition','Model','B300 median','Fastest – slowest','Signed error'],true)
    function item(s,ns,[lo,y,hi]){
      const signed=100*(ns-y)/y
      row(body,[s,us(ns),us(y),us(lo)+' – '+us(hi),(signed>0?'+':'')+perc(signed)])
    }
    if(archive)item('Archive',result.cold.ns,d.archive)
    else for(const k of ['A','B']){
      item('B300 '+k+' · first',result.cold.ns,d[k][0])
      item('B300 '+k+' · repeat',result.repeat.ns,d[k][1])
    }
    table.append(head,body);panel.append(table);box.append(panel)
    box.append(elem('p','Negative error means the simulation finished early. Free service has no matching device run.','muted'))
  }
  if(pending)box.append(elem('p','This shape also belongs to the 60-entry plan. Those new trials are separate from these scores.','muted'))
}
function ranking(){
  if(!data)return
  const target=$('ranking')
  target.replaceChildren()
  for(const id of ['stream',...Object.keys(maps)]){
    const r=data.modes[id],primary=id==='240-2-0'
    const first=id==='stream'?'Earlier single link':btn(maps[id],()=>{
      $('map').value=id
      $('run').scrollIntoView()
      submit()
    })
    if(id!=='stream')first.setAttribute('aria-pressed',String(result?.cfg.layout===id))
    const tr=row(target,[first,...['first','repeat','all'].map(k=>perc(r[k].mape)),r.faster,r.same,r.slower,perc(r.archive.mape)])
    if(primary)tr.firstChild.append(elem('span','primary','tag'))
  }
}
async function observe(){
  try{
    const r=await fetch('observations.json')
    if(!r.ok)throw Error('measurements')
    const v=await r.json()
    if(Object.keys(v.actual).length!==292||!Object.keys(maps).every(k=>v.modes[k]?.all?.n===360))throw Error('coverage')
    data=v
  }catch{data=false}
  actual();ranking()
}
function bind(){
  for(const [id,name]of Object.entries(maps))$('map').add(new Option(name,id))
  for(const [id,[,name]]of Object.entries(discounts))$('free').add(new Option(name,id))
  $('controls').addEventListener('submit',e=>{e.preventDefault();submit()})
  $('controls').addEventListener('input',()=>{
    if(worker){done();talk('Settings changed. Press Run model to continue.')}
    else talk('Press Run model to apply the new settings.')
  })
  for(const d of all('.pick [data-arm]'))d.addEventListener('click',()=>timeline(d.dataset.arm))
  for(const d of all('[data-preset]'))d.addEventListener('click',()=>{
    const [b,t,id]=d.dataset.preset.split(',')
    try{launch(settings(+b,+t,'240-2-0',id))}catch(e){failure(e.message)}
    if(!d.closest('form'))$('run').scrollIntoView()
  })
  $('cancel').addEventListener('click',()=>{
    done();talk('Run cancelled. Change the settings or run again.')
    $('actual').textContent='Run a shape for its measurement comparison.'
  })
  $('link').addEventListener('click',async()=>{
    if(!result)return
    const u=resultURL(result.cfg);u.hash='run'
    const text=u.href
    try{await navigator.clipboard.writeText(text);talk('Copied the link for this run.')}
    catch{$('message').textContent=text}
  })
  $('save').addEventListener('click',()=>{
    if(!result)return
    const u=URL.createObjectURL(new Blob([JSON.stringify(result,null,2)+'\n'],{type:'application/json'}))
    const d=elem('a')
    const {b,t,layout,discount}=result.cfg
    d.href=u;d.download='virtual-b300-'+b+'x'+t+'-'+layout+'-'+discount+'.json'
    d.click();setTimeout(()=>URL.revokeObjectURL(u),10000)
  })
  const sections=all('.rail a[href^="#"]')
  function scroll(){
    let item=sections[0]
    for(const k of sections)if($(k.hash.slice(1)).getBoundingClientRect().top<145)item=k
    for(const k of sections)if(k===item)k.setAttribute('aria-current','location');else k.removeAttribute('aria-current')
  }
  window.addEventListener('scroll',scroll,{passive:true});scroll()
  const url=new URL(location.href),p=url.searchParams
  const param=(name,def)=>p.has(name)?p.get(name):def
  try{
    launch(settings(Number(param('batch',74)),Number(param('length',129)),param('route','240-2-0'),param('free','output')))
  }catch(e){failure(e.message)}
  observe()
}
bind()
