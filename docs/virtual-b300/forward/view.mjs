import {frozen,browse,checkResult} from './forecast.mjs'
import {config,check} from './build/step.mjs'
const $=id=>document.getElementById(id)
const put=(id,str)=>$(id).textContent=str
const show=(id,html)=>$(id).innerHTML=html
const num=n=>n.toLocaleString('en-US')
const kind=v=>v.kind==='bf16'?'BF16':'FP16'
const labels={D:'D · Two distributors',W:'W · Immediate starts',DS:'DS · One HBM queue',S:'S · One queue, immediate',DC:'DC · All reads miss',DF:'DF · All reads hit'}
const units=['FP','Integer','Uniform','Conversion','Special function','Exchange','Control','Unused','Memory']
const resource=([u,k])=>k===0?units[u]:['','Load','Store','Exit'][k]
const ids={"descriptors":"89178c076533c0d80131623a90a1a58139ce70cb71559a039c57753f9456ade4","variants":"895ce62903ac7102c58960016e6566df79453325a4272f31b90e2da786485ec9","cases":"ca6edf7205a7c3a746c616a1edab2cc07684676fdfccd1b054b079176e7ad714"}
const sizes={one:'One block',small:'73 blocks',underSM:'Two below 148 SMs',overSM:'Two above 148 SMs',
  underTwo:'One below twice the SM count',overTwo:'One above twice the SM count',half:'Half the resident grid plus one',
  pre:'One below a resident grid',at:'One resident grid',post:'One above a resident grid',wide:'Two resident grids plus one',
  multi:'8,191 blocks',lastHit:'Last fitting footprint',firstMiss:'One above the last fit'}
async function input(n){
  const r=await fetch('inputs/'+n+'.json')
  check(r.ok,'Cannot load '+n)
  const b=await r.arrayBuffer()
  const hash=new Uint8Array(await crypto.subtle.digest('SHA-256',b))
  check([...hash].map(x=>x.toString(16).padStart(2,'0')).join('')===ids[n],'Data digest mismatch. Refresh the page.')
  return JSON.parse(new TextDecoder().decode(b))
}
function failure(e){$('fault').hidden=false;put('fault',e.message||String(e))}
const fit=a=>Math.floor(132644864/((1+a)*2048))
function edge(){
  const a=+$('arity').value,n=fit(a),unit=1048576
  const high=2048*(a+1)*(n+1),low=2048*n,extra=high-low
  const band=(b,w,r)=>`<div class="band"><span>${num(b)} blocks</span><div class="track"><i style="width:${100*w/high}%"></i><i style="width:${100*r/high}%"></i></div><span>${((w+r)/unit).toFixed(3)} MiB</span></div>`
  show('edgechart',band(n,low,0)+band(n+1,2048*(n+1),2048*a*(n+1)))
  show('impact',`The model adds <b class="purple">${num(extra)} HBM bytes</b> at ${num(n+1)} blocks. That equals ${(extra/7672320).toFixed(3)} µs of peak HBM service. The simulation above also accounts for overlap and queueing.`)
  ;[...$('edges').children].forEach((tr,i)=>tr.classList.toggle('focus',a===i+1))
}
let V,P,C,choices,worker,active,book,syncBrowser
function choose(){
  const op=$('op').value,rule=$('rule').value,t=$('size').valueAsNumber
  const v=V[op],p=P[v.sig]
  if(!Number.isInteger(t)||t<1||t>32768)return null
  const key=op+'-'+t,item=C[key]
  const [links,hits,latency,window,dispatch]=config(t,v.arity)[rule]
  return {op,rule,t,key,v,p,item,links,hits,latency,window,dispatch}
}
function quick(j){
  const {op,t,v,p,item,links,hits,rule}=j
  const group=item?'Registered · '+sizes[item.size]:'Exploratory size'
  const note=links===1?'one HBM queue':hits?'reads hit':'reads miss'
  put('geometry',`${group} · ${num(1024*t)} values · ${v.arity} input${v.arity===1?'':'s'} · ${v.cap} blocks/SM · ${p.length} instructions/warp · ${note}`)
  show('quick',choices[op].map(r=>`<button type="button" data-size="${r.tiles}" aria-pressed="${t===r.tiles}" title="${sizes[r.size]}">${num(r.tiles)}</button>`).join(''))
  $('arity').value=v.arity
  edge()
  table()
}
function traceTable(){
  if(!active)return
  const {j,result:{trace}}=active
  show('events',trace.map(([i,start,end,local])=>{
    const r=j.p.path[i]
    const wait='0x'+(r[3]>>11).toString(16).padStart(2,'0')
    return `<tr><th><button data-index="${i}">${i}</button></th><td>${resource(r)}</td><td>${num(start)}</td><td>${num(local)}</td><td>${num(end)}</td><td>${wait}</td></tr>`
  }).join(''))
}
function timeline(){
  if(!active)return
  const {j,result:{trace}}=active
  const w=Math.max(235,Math.round($('timeline').clientWidth)),h=126
  const last=Math.max(...trace.map(x=>x[2])),dx=(w-24)/last
  const x=t=>12+dx*t,shown=+$('seek').value
  const [ix,start,end]=trace[shown]
  const path=j.p.path
  const f=resource(path[ix])
  let content=''
  const n=w<420?3:5
  const line=(a,b,c,d,stroke,width=1)=>`<line x1="${a}" y1="${b}" x2="${c}" y2="${d}" stroke="${stroke}" stroke-width="${width}"/>`
  for(let i=0;i<=n;i++){
    const t=Math.round(i*last/n),left=x(t)
    content+=line(left,9,left,98,'#303a46')
    content+=`<text class="axis" x="${left}" y="116" text-anchor="${i===0?'start':i===n?'end':'middle'}">${num(t)}${i===n?' ticks':''}</text>`
  }
  for(const [i,a,b,c]of trace){
    const k=path[i][1],left=x(a)
    content+=line(left,16,left,40,'#68aefb',1.5)
    if(k===1||k===2){
      const y=k===1?56+(i%3)*9:88
      const col=k===1?'#bc8cff':'#39c5cf'
      content+=line(left,y,Math.max(left+2,x(b)),y,col,4)
      content+=line(left,40,left,y,col)
    }
  }
  content+=line(x(start),7,x(start),96,'#f1f5fb',1.7)
  content+=`<circle cx="${x(start)}" cy="16" r="3.7" fill="#f1f5fb"/>`
  show('timeline',`<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="Warp zero instruction issues and outstanding transfers through tick ${last}">${content}</svg>`)
  const caption=`Warp 0 · ${f} ${ix+1}/${trace.length} · issued at ${num(start)} · completes at ${num(end)} ticks`
  put('cursor',caption)
  $('seek').setAttribute('aria-valuetext',caption)
  for(const [i,tr]of [...$('events').children].entries())tr.classList.toggle('focus',shown===i)
  active.last=last
}
function render(j,result){
  const {clock:z,front:g,trace}=result
  const verdict=checkResult(book,j,z)
  check(trace.length===j.p.length&&z.exits===j.t,'incomplete simulation')
  active={j,result}
  put('tag',j.rule+' · predicted kernel time')
  put('duration',num(z.ns)+' ns')
  const data=[['Total cycles',num(z.ticks)],['Warp issues',num(z.issues)],['First block retires',num(z.first)],['Last warp staged',num(g.staged)],['Replacement blocks',num(z.refills)]]
  show('receipt','<dl>'+data.map(([k,v])=>`<dt>${k}</dt><dd>${v}</dd>`).join('')+'</dl><p>'+verdict+'</p>')
  put('counts',JSON.stringify({clock:z,admission:g,workload:j.item?.program||'custom',tracePath:j.v.fingerprint},null,2))
  $('seek').disabled=false
  $('seek').max=trace.length-1
  $('seek').value=j.p.mem[0]
  traceTable();timeline()
}
function halt(){
  if(worker)worker.terminate()
  worker=null;$('go').disabled=false;$('cancel').hidden=true
  $('controls').setAttribute('aria-busy','false')
}
function empty(msg){
  active=null;put('timeline','');put('cursor',msg);put('duration','—');put('tag','Simulation');put('receipt','')
  $('seek').disabled=true;put('events','');put('counts','')
}
function run(){
  halt()
  const j=choose()
  if(!j){empty('Enter a whole number between 1 and 32,768.');return}
  syncBrowser(j.op);quick(j);empty('Simulating '+num(j.p.length*4*j.t)+' warp issues locally…')
  $('go').disabled=true;$('cancel').hidden=false;$('controls').setAttribute('aria-busy','true')
  const task=new Worker(new URL('worker.mjs',import.meta.url),{type:'module'})
  worker=task
  function fail(e){
    if(task!==worker)return
    halt();empty('Simulation stopped. '+(e.message||'Check module support.'))
  }
  task.onerror=fail
  task.onmessage=e=>{
    if(task!==worker)return
    if(e.data.message){fail(e.data);return}
    halt()
    try{render(j,e.data)}catch(err){empty(err.message);failure(err);throw err}
  }
  task.postMessage({input:{path:j.p.path,cap:j.v.cap,tiles:j.t,arity:j.v.arity},mode:j.rule})
}
function table(){
  const text=$('query').value.trim().toLowerCase()
  const filter=(k,value)=>!$(k).value||$(k).value===String(value)
  const rows=Object.entries(V).filter(([k,v])=>{
    return (k+' '+kind(v)+' '+v.fingerprint).toLowerCase().includes(text)&&filter('inputs',v.arity)&&filter('dtype',v.kind)&&filter('group',v.group)
  })
  rows.sort(([,a],[,b])=>a.name.localeCompare(b.name)||a.kind.localeCompare(b.kind))
  const count=new Set(rows.map(([,z])=>z.fingerprint)).size
  show('total',`<span><b>${rows.length}</b> of 81 variants</span><span><b>${count}</b> distinct paths</span><span><b>${num(rows.length*14)}</b> registered cases</span>`)
  show('catalog',rows.map(([k,v])=>`<tr class="${k===$('op').value?'focus':''}"><th><button data-key="${k}" aria-label="Run ${kind(v)} ${v.name}">${v.name}</button></th><td>${kind(v)}</td><td>${v.group==='dtype'?'New dtype':'Paired'}</td><td>${v.arity}</td><td>${v.regs}</td><td>${v.cap}</td><td>${P[v.sig].length}</td><td title="${v.fingerprint}">${v.fingerprint.slice(0,9)}</td></tr>`).join('')||'<tr><td colspan="8">No matching program. Try a shorter name or reset the filters.</td></tr>')
}
async function setup(){
  edge()
  const forecasts=frozen()
  ;[V,P,C]=await Promise.all(['variants','descriptors','cases'].map(input))
  const names=Object.keys(V)
  check(names.length===81&&Object.keys(C).length===1134,'panel size')
  choices=Object.fromEntries(names.map(k=>[k,[]]))
  for(const c of Object.values(C))choices[c.op].push(c)
  for(const list of Object.values(choices)){check(list.length===14,'size count');list.sort((a,b)=>a.tiles-b.tiles)}
  for(const k of names)$('op').add(new Option(kind(V[k])+' · '+V[k].name,k))
  for(const [k,v]of Object.entries(labels))$('rule').add(new Option(v,k))
  book=await forecasts
  check(Object.values(C).every(c=>book.get(c.op+'-'+c.tiles)?.program===c.program),'Workload mismatch.')
  const url=new URLSearchParams(location.search)
  const chosen=book.get(url.get('case'))
  $('op').value=chosen?.op||'bf16-gelu_tanh_backward'
  if(chosen)$('size').value=chosen.tiles
  if(Object.hasOwn(labels,url.get('rule')))$('rule').value=url.get('rule')
  syncBrowser=browse(book,$('op').value,(x,k)=>{
    $('op').value=x.op;$('size').value=x.tiles;$('rule').value=k
    $('run').scrollIntoView();run()
  })
  for(const k of ['op','rule','go'])$(k).disabled=false
  $('controls').onsubmit=e=>{e.preventDefault();run()}
  $('op').onchange=$('rule').onchange=run
  $('size').oninput=()=>{
    halt()
    const j=choose();if(j)quick(j)
    else{put('geometry','');put('quick','')}
    empty(j?'Select Run simulation or press Enter.':'Enter a whole number between 1 and 32,768.')
  }
  $('cancel').onclick=()=>{halt();empty('Stopped. Select Run simulation to restart.')}
  $('quick').onclick=e=>{if(e.target.dataset.size){$('size').value=e.target.dataset.size;run()}}
  $('seek').oninput=timeline
  $('events').onclick=e=>{if(e.target.dataset.index){$('seek').value=e.target.dataset.index;timeline()}}
  $('timeline').onclick=e=>{
    if(!active)return
    const box=$('timeline').getBoundingClientRect()
    const t=(e.clientX-box.left-12)/(box.width-24)*active.last
    const ds=active.result.trace.map(x=>Math.abs(x[1]-t))
    $('seek').value=ds.indexOf(Math.min(...ds))
    timeline()
  }
  $('arity').onchange=edge
  function boundary(miss){
    const a=+$('arity').value
    if(V[$('op').value].arity!==a)$('op').value=['','f16-gelu','bf16-gelu_tanh_backward','bf16-addcmul'][a]
    $('rule').value='D';$('size').value=fit(a)+miss
    $('run').scrollIntoView();run()
  }
  $('fit').onclick=()=>boundary(0)
  $('spill').onclick=()=>boundary(1)
  for(const field of ['group','inputs','dtype','query'])$(field).oninput=table
  $('reset').onclick=()=>{for(const k of ['group','inputs','dtype','query'])$(k).value='';table()}
  $('catalog').onclick=e=>{
    const k=e.target.dataset.key
    if(!k)return
    const curr=choose()?.item?.size||'overTwo'
    $('op').value=k
    $('size').value=choices[k].find(x=>x.size===curr).tiles
    $('run').scrollIntoView();run()
  }
  run()
  let width
  new ResizeObserver(([box])=>{
    const w=Math.round(box.contentRect.width)
    if(w!==width){width=w;timeline()}
  }).observe($('timeline'))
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
setup().catch(e=>{failure(e);throw e})
