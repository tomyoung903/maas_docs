import {audit,slotsFromHex,hexFromSlots,scan,details} from './tails.mjs'
import {expand,wheels} from './limits.mjs'
import {hashes} from './hashes.mjs'

const $=id=>document.getElementById(id)
const fmt=n=>n.toLocaleString('en-US')
const card=(label,n,cls,desc)=>'<div><span>'+label+'</span><b class="'+cls+'">'+n+'</b><small>'+desc+'</small></div>'
const show=(id,s)=>$(id).textContent=s
const add=slot=>slot.filter(s=>s===22).length
const check=(ok,reason)=>{if(!ok)throw Error(reason)}
const param=new URL(location.href).searchParams
const note=e=>{show('status','Could not verify the experiment. '+e.message);$('status').className='warning'}
async function read(k){
  const r=await fetch(k+'.json')
  check(r.ok,'Unable to load '+k)
  const bytes=await r.arrayBuffer()
  const hash=await crypto.subtle.digest('SHA-256',bytes)
  const digest=Array.from(new Uint8Array(hash),a=>a.toString(16).padStart(2,'0')).join('')
  check(hashes[k]===digest,'Check failed for '+k)
  return [k,JSON.parse(new TextDecoder().decode(bytes))]
}
const data=Object.fromEntries(await Promise.all(Object.keys(hashes).map(read)).catch(e=>{note(e);throw e}))
let models,slot,witness,runner,focusRow
let commonTicks
const selected=id=>models[+$(id).value]
const plan=name=>{
  const v=/^(first|last|even)(\d+)$/.exec(name)
  return v?wheels(+v[2],v[1]):expand(data.robust.find(x=>x.quota===(name==='joint93'?93:null)).solution)
}
function draw(){
  if(!focusRow)return
  const {rows,t,time,second}=focusRow
  const width=Math.max(294,$('chart').clientWidth),l=45,r=width-14
  const a=t-36,b=t+36,min=Math.min(...rows.slice(a,b+1).map(z=>z[2])),step=Math.max(1,Math.ceil((time-min)/4))
  const x=s=>l+(s-a)*(r-l)/(b-a)
  const y=z=>31+(time-z)*36/step
  const lines=['<svg xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Finish required by the 73 store checks centered on tick '+t+'" viewBox="0 0 '+width+' 212">']
  const label=(px,py,v,anchor='middle',color='var(--muted)')=>lines.push('<text fill="'+color+'" x="'+px+'" text-anchor="'+anchor+'" y="'+py+'">'+v+'</text>')
  for(let k=0;k<=4;k++){
    const z=time-k*step
    lines.push('<path d="M '+l+' '+y(z)+' H '+r+'" stroke="var(--line)"/>')
    label(l-7,y(z)+4,fmt(z),'end')
  }
  const pts=rows.slice(a,b+1).map(([s,,z])=>x(s)+','+y(z)).join(' ')
  lines.push('<polyline points="'+pts+'" fill="none" stroke="var(--teal)" stroke-width="1.8"/>',
    '<path d="M '+l+' '+y(second)+' H '+r+'" stroke="var(--muted)" stroke-dasharray="3 3"/>',
    '<path d="M '+x(t)+' 28 V 178" stroke="var(--orange)" stroke-dasharray="3 4"/>',
    '<circle cx="'+x(t)+'" cy="31" r="4.8" fill="var(--orange)" stroke="var(--bg)"/>')
  label(x(t),17,'Tick '+fmt(t)+' requires '+fmt(time),'middle','var(--orange)')
  for(let i=a;i<=b;i+=width<460?18:9)label(x(i),196,fmt(i),i===a?'start':i===b?'end':'middle',i===t?'var(--orange)':'var(--muted)')
  lines.push('</svg>')
  $('chart').innerHTML=lines.join('')
}
function pick(t){
  const model=selected('scenario')
  const [tick,u,mask]=model.cert.support.find(x=>x[0]===t)
  $('tick').value=tick
  for(const el of $('bands').querySelectorAll('button'))el.setAttribute('aria-pressed',String(+el.dataset.t===t))
  witness=slotsFromHex(mask)
  const a=scan(model,witness,true),b=scan(model,witness)
  const rows=details(model,witness)
  const reduced=Math.max(...commonTicks.map(i=>rows[i][2]))
  check(a.time===u&&u===reduced&&u===b.time&&a.count===1&&t===a.tick&&a.second<u,'Invalid witness')
  $('proofResult').innerHTML=card('All 3,408 checks',fmt(u)+' ticks','','Exact simulated finish')+
    card('Common 118',fmt(reduced)+' ticks','teal','Same finish')+
    card('All except '+fmt(t),fmt(a.second)+' ticks','orange','3,407 checks remain')
  show('rowReason','At tick '+fmt(t)+', '+fmt(a.n)+' stores have yet to issue. Their service requires a finish at tick '+fmt(u)+'. The other 3,407 checks would all accept a deadline of '+fmt(u-1)+'. The dashed horizontal line shows their largest requirement.')
  show('witnessBits',witness.map(s=>s===22?'1':'0').join(''))
  show('witnessDesc','SM 0 at the left. A one gives 22 slots. This example enlarges '+add(witness)+' SMs. Hex mask '+mask+'.')
  focusRow={rows,t,time:u,second:a.second}
  draw()
}
function scenario(target){
  const {cert}=selected('scenario')
  const ticks=new Set(cert.support.map(x=>x[0]))
  $('tick').replaceChildren(...Array.from(ticks,t=>new Option(fmt(t),t)))
  $('bands').replaceChildren()
  for(const [lo,hi]of [[2947,2977],[2978,3008],[3009,3039],[3160,3184]]){
    const line=document.createElement('div')
    line.className='strip'
    const caption=document.createElement('span')
    caption.textContent=fmt(lo)+'–'+fmt(hi)
    line.append(caption)
    for(let i=lo;i<=hi;i++){
      const el=document.createElement('button')
      el.type='button';el.dataset.t=i;el.disabled=!ticks.has(i)
      el.title=el.disabled?'Tick '+fmt(i)+' is redundant in this scenario':'Remove tick '+fmt(i)
      el.setAttribute('aria-label',el.title)
      el.onclick=()=>pick(i)
      line.append(el)
    }
    $('bands').append(line)
  }
  pick(ticks.has(target)?target:cert.support[0][0])
}
function stop(s=''){
  if(runner)runner.terminate()
  runner=null
  $('cancel').disabled=true;$('simulate').disabled=false
  show('replay',s)
}
function route(){
  const {d}=selected('play')
  $('route').disabled=d===294
  if(d===294)$('route').value='l2'
  stop(d===294?'At 294 ticks every read must use L2 alone.':'At 434 ticks both routes are permitted. Try either to compare the clocks.')
}
function run(){
  const m=selected('play'),miss=$('route').value==='hbm'
  stop('Running the full instruction schedule and both queues…')
  const worker=new Worker(new URL('./worker.mjs',import.meta.url),{type:'module'})
  runner=worker
  $('cancel').disabled=false;$('simulate').disabled=true
  worker.onmessage=({data:x})=>{
    if(runner!==worker)return
    if(x.error)return stop(x.error)
    const a=scan(m,slot,true)
    if(x.time!==a.time||x.count!==a.n||x.anchor!==a.tick||x.warp!==m.n*4*151||x.memory!==m.n*8)return stop('The full replay disagrees. Recheck the inputs.')
    stop('The full replay agrees at '+fmt(x.time)+' ticks after '+fmt(x.warp)+' warp instructions and '+fmt(x.memory)+' memory requests. The largest unrounded bound is at tick '+fmt(x.anchor)+' with '+fmt(x.count)+' stores remaining.')
  }
  worker.onerror=()=>{if(runner===worker)stop('The worker could not start. See the offline replay instructions below.')}
  worker.postMessage({tiles:m.n,delay:m.d,path:data.cosh,slot,miss})
}

const endpoint=(m,q)=>data.extremes.find(x=>x.n===m.n&&x.d===m.d&&x.q===q)
const range=x=>fmt(x.min)+'–'+fmt(x.max)
function update(next){
  const mask=hexFromSlots(next)
  slot=next
  $('mask').value=mask
  route()
  show('copied','');show('where','SM 0 through 147')
  for(const b of document.querySelectorAll('[data-plan]'))b.setAttribute('aria-pressed',String(hexFromSlots(plan(b.dataset.plan))===mask))
  const count=add(slot),positions=3108+count,cost=16*positions
  for(const [i,b]of Array.from($('rack').children).entries()){
    b.setAttribute('aria-pressed',String(slot[i]===22))
    b.title='SM '+i+' · '+slot[i]+' slots · first warp at '+(i>>2)
    b.setAttribute('aria-label',b.title)
  }
  const rows=models.map(m=>{
    const full=scan(m,slot,true),fast=scan(m,slot),base=endpoint(m,null),quota=endpoint(m,93)
    const {time,tick,n}=full
    check(time===fast.time&&time>=base.min&&time<=base.max,'Disagreement in placement test')
    const loss=time-base.min
    const relative=count===93?time-quota.min:null
    return {time,loss,relative,html:'<tr><td>'+fmt(m.n)+'</td><td>'+m.d+'</td><td class="teal"><b>'+fmt(time)+'</b></td><td>'+range(base)+'</td><td>'+range(quota)+'</td><td>+'+loss+'</td><td>'+fmt(tick)+'</td><td>'+fmt(n)+'</td></tr>'}
  })
  const regret=Math.max(...rows.map(r=>r.loss))
  $('results').innerHTML='<div class="scroll"><table><thead><tr><th>Blocks</th><th>Delay</th><th>Finish</th><th>All placements</th><th>Exactly 93</th><th>Loss</th><th>Peak tick</th><th>Stores left</th></tr></thead><tbody>'+rows.map(r=>r.html).join('')+'</tbody></table></div><p class="muted">Times are model ticks. Peak tick identifies the largest requirement before rounding.</p>'
  $('totals').innerHTML=card('SMs with 22 slots',count+' of 148','','Total of '+fmt(positions)+' read slots')+
    card('32-byte sectors',fmt(cost),cost<=51356?'teal':'orange',cost<=51356?fmt(51356-cost)+' below the budget':fmt(cost-51356)+' over the budget')+
    card('Worst loss',regret+' ticks',regret<=4?'teal':'orange','Across all four schedules')
  const caught=rows.every(r=>r.relative===0)
  const worst=rows.every((r,i)=>r.time===endpoint(models[i],93).max)
  const gap=Math.min(rows[0].time-rows[1].time,rows[2].time-rows[3].time)
  show('message',(count>=93?'The independent stream can sustain peak service. ':'The independent stream needs '+(93-count)+' more read slot'+(count===92?'':'s')+' for peak service. ')+
    (caught?'This placement is best on all four schedules with 93 extra slots. ':count===93&&worst?'This placement is worst on all four schedules with 93 extra slots. ':'')+
    'On these two grids, the longer delay saves at least '+gap+' ticks with this placement.')
}
function mount(){
  const {all}=audit(data.cosh,data.tails)
  models=all.slice().sort((a,b)=>a.n-b.n||a.d-b.d)
  commonTicks=[...new Set(models.flatMap(x=>x.cert.support.map(([t])=>t)))]
  check(commonTicks.length===118&&models.reduce((x,y)=>x+y.cert.support.length,0)===297,'Expected 118 checks')
  for(const z of data.checked){
    const model=models.find(m=>m.n===z.n&&m.d===z.d)
    const p=/^(fast|slow)(93|Free)$/.exec(z.label)
    const s=p?expand(endpoint(model,p[2]==='93'?93:null)[p[1]]):plan(z.label)
    const a=scan(model,s,true)
    check(a.time===z.ticks&&a.worst===z.traffic&&scan(model,s).time===a.time&&add(s)===z.count,'Reference mismatch at '+z.label)
  }
  for(const [i,m]of models.entries()){
    const label=fmt(m.n)+' blocks · '+m.d+' ticks'
    $('scenario').add(new Option(label+' · '+m.cert.support.length+' checks',i))
    $('play').add(new Option(label,i))
  }
  $('scenario').value='1'
  $('play').value='1'
  $('scenario').onchange=()=>scenario(+$('tick').value)
  $('tick').onchange=()=>pick(+$('tick').value)
  for(const [id,d]of [['prev',-1],['next',1]])$(id).onclick=()=>{
    const e=$('tick')
    e.selectedIndex=(e.selectedIndex+d+e.length)%e.length
    e.onchange()
  }
  for(let i=0;i<148;i++){
    const b=document.createElement('button')
    b.type='button'
    b.onmouseenter=b.onfocus=()=>show('where',b.title)
    b.onclick=()=>{
      const a=slot.slice();a[i]=43-a[i]
      update(a);show('where',b.title)
    }
    b.onkeydown=e=>{
      const delta={ArrowLeft:-4,ArrowRight:4,ArrowUp:-1,ArrowDown:1}[e.key]
      if(delta&&i+delta>=0&&i+delta<148){e.preventDefault();$('rack').children[i+delta].focus()}
    }
    $('rack').append(b)
  }
  $('use').onclick=()=>{$('play').value=$('scenario').value;update(witness);location.hash='run'}
  $('play').onchange=route
  $('route').onchange=route
  $('simulate').onclick=run
  $('cancel').onclick=()=>stop('Stopped the full replay.')
  for(const b of document.querySelectorAll('[data-plan]'))b.onclick=()=>{
    update(plan(b.dataset.plan))
    if(!b.closest('#run'))location.hash='run'
  }
  $('import').onclick=()=>{
    const input=$('mask')
    if(!input.reportValidity())return
    update(slotsFromHex(input.value.toLowerCase()))
    show('copied','Placement applied.')
  }
  $('mask').onkeydown=e=>{if(e.key==='Enter')$('import').click()}
  $('copy').onclick=async()=>{
    const url=new URL(location.href)
    url.search='';url.searchParams.set('sm',hexFromSlots(slot));url.hash='run'
    try{await navigator.clipboard.writeText(url.href);show('copied','Copied a link to the displayed placement.')}
    catch{show('copied',url.href)}
  }
  scenario(3160)
  const h=param.get('sm')?.toLowerCase()
  const valid=/^[0-9a-f]{37}$/.test(h)
  update(valid?slotsFromHex(h):plan('joint93'))
  show('status',(h&&!valid?'Invalid URL mask. Showing the 93-slot optimum. ':'')+'Verified all 297 counterexamples, 48 reference schedules and the coverage of all 3,408 checks in each scenario.')
  new ResizeObserver(draw).observe($('chart'))
  const links=[...document.querySelectorAll('.rail a[href^="#"]')]
  const mark=()=>{
    let active=links[0]
    for(const el of links)if($(el.hash.slice(1)).getBoundingClientRect().top<=100)active=el
    if(scrollY+innerHeight>=document.documentElement.scrollHeight-1)active=links.at(-1)
    for(const el of links)if(el===active)el.setAttribute('aria-current','location');else el.removeAttribute('aria-current')
  }
  window.addEventListener('scroll',mark,{passive:true});mark()
}
try{mount()}catch(e){note(e);throw e}
