import {files,check,verify,test,totals} from './refill.mjs'
const $=id=>document.getElementById(id), fmt=x=>x.toLocaleString('en-US'), decimal=x=>x.toFixed(4)
const num=(id,x)=>{$(id).textContent=fmt(x)}
const esc=s=>String(s).replace(/[&<>]/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[x]))
const keys=['fronts.json','recheck.json','windows.json']
async function load(name){
  const res=await fetch(name,{cache:'no-cache'})
  check(res.ok,name)
  const bytes=await res.arrayBuffer()
  const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),x=>x.toString(16).padStart(2,'0')).join('')
  check(digest===files[name],name+' digest')
  return JSON.parse(new TextDecoder().decode(bytes))
}
const snap=(n,unit)=>Math.ceil(n/unit)*unit
const allowed=(dt,e,f)=>1+Math.floor((dt+2*e)*f/2000)
function graph(z,e,f){
  const el=$('figure'),W=Math.max(260,el.clientWidth),sm=W<475
  const H=sm?248:280,L=sm?39:49,R=12,T=13,B=37
  const w=W-L-R,h=H-T-B
  const xrange=snap(Math.max(z.dt*1.28,z.late.dt+125),500)
  const series=z.curve.filter(a=>a.dt<=xrange)
  const ymax=snap(Math.max(series.at(-1)?.required||0,allowed(xrange,e,f)),500)
  const x=t=>L+w*t/xrange, y=v=>T+h*(1-v/ymax)
  const path=(d,c,style='')=>'<path d="'+d+'" stroke="'+c+'" fill="none" '+style+'/>'
  const dot=(t,v,c)=>'<circle cx="'+x(t)+'" cy="'+y(v)+'" r="4.25" fill="'+c+'" stroke="#161b22" stroke-width="1.5"/>'
  const label=(a,b,text,anchor='middle',color='#9aa6b4')=>'<text x="'+a+'" y="'+b+'" text-anchor="'+anchor+'" fill="'+color+'">'+esc(text)+'</text>'
  const txt='At '+fmt(z.dt)+' ns after the first end marker, at least '+fmt(z.required)+' admissions are needed. The ceiling allows '+fmt(z.limit)+'.'
  let out='<svg width="100%" height="'+H+'" viewBox="0 0 '+W+' '+H+'" role="img" aria-label="'+txt+'">'
  const inc=snap(ymax/5,500)
  for(let k=0;k<=ymax;k+=inc){
    out+=path('M'+L+' '+y(k)+'h'+w,'#30363d')+label(L-7,y(k)+4,fmt(k),'end')
  }
  const nx=sm?4:6,unit=snap(xrange/nx,250)
  for(let k=0;k<=xrange;k+=unit)out+=label(x(k),H-B+18,k===0?'0':fmt(k),k===xrange?'end':'middle')
  let d='M'+L+' '+y(0)
  for(const q of series)d+='H'+x(q.dt)+'V'+y(q.required)
  d+='H'+x(xrange)
  out+=path(d,'#43d3dc','stroke-width="2.45"')
  out+=path('M'+L+' '+y(allowed(0,e,f))+'L'+x(xrange)+' '+y(allowed(xrange,e,f)),'#e4ad46','stroke-width="2" stroke-dasharray="6 4"')
  const at=x(z.dt)
  out+=path('M'+at+' '+T+'V'+(T+h),'#8b949e','stroke-dasharray="3 4"')
  out+=path('M'+at+' '+y(z.required)+'V'+y(z.limit),z.required>z.limit?'#ff8c83':'#88a2bf','stroke-width="3"')
  for(const [v,c]of [[z.required,'#43d3dc'],[z.limit,'#e4ad46']])out+=dot(z.dt,v,c)
  out+='<g id="cursor" opacity="0" pointer-events="none"></g></svg>'
  el.innerHTML=out
  const cursor=$('cursor')
  const tip=$('hint')
  function inspect(t){
    let need=0
    for(const q of series){if(q.dt>t)break;need=q.required}
    const permits=allowed(t,e,f)
    cursor.setAttribute('opacity','1')
    cursor.innerHTML=path('M'+x(t)+' '+T+'V'+(T+h),'#9aa6b4')+dot(t,need,'#43d3dc')+dot(t,permits,'#e4ad46')
    tip.textContent='+'+fmt(t)+' ns · At least '+fmt(need)+' blocks · Ceiling '+fmt(permits)
    el.setAttribute('aria-valuenow',String(t))
    el.setAttribute('aria-valuetext',tip.textContent)
  }
  function reset(){
    cursor.setAttribute('opacity','0');tip.textContent='Selected cutoff +'+fmt(z.dt)+' ns · At least '+fmt(z.required)+' blocks · Ceiling '+fmt(z.limit)
    el.setAttribute('aria-valuenow',z.dt)
    el.setAttribute('aria-valuetext',txt)
  }
  el.setAttribute('aria-valuemax',xrange)
  el.onpointermove=evt=>inspect(Math.round(Math.max(0,Math.min(1,(evt.clientX-el.getBoundingClientRect().left-L)/w))*xrange))
  el.onpointerdown=el.onpointermove;el.onpointerleave=reset
  el.onkeydown=evt=>{
    const sel=+el.getAttribute('aria-valuenow')
    const pos={ArrowLeft:sel-32,ArrowRight:sel+32,ArrowUp:sel+32,ArrowDown:sel-32,Home:0,End:xrange}
    if(evt.key==='Escape')reset()
    else if(Object.hasOwn(pos,evt.key)){evt.preventDefault();inspect(Math.max(0,Math.min(xrange,pos[evt.key])))}
  }
  el.onblur=reset;reset()
}
async function boot(){
  const [doc,book,cert]=await Promise.all(keys.map(load))
  const {byId,checks}=verify(doc,book,cert)
  $('verification').textContent='Verified all three data files, 884 histograms, 28 sensitivity checks and the four Lean result summaries.'
  $('status').textContent=''
  let current,frame
  const clock=$('freq'),noise=$('noise'),board=$('board'),rep=$('trial')
  const names={aA:'Allocation · A',aB:'Allocation · B',cA:'Confirmation · A',cB:'Confirmation · B'}
  for(const el of document.querySelectorAll('[data-live]'))el.disabled=false
  function render(){
    const e=+noise.value,f=+clock.value,k='a'+board.value+rep.value,r=byId.get(k),z=test(r,e,f)
    current={z,e,f}
    $('err').textContent='±'+fmt(e)+' ns';$('mhz').textContent=fmt(f)+' MHz'
    for(const btn of document.querySelectorAll('[data-noise]'))btn.setAttribute('aria-pressed',+btn.dataset.noise===e)
    const miss=z.required-z.limit,fail=miss>0
    $('delta').className=fail?'loss':'blue'
    $('delta').textContent=fail?fmt(miss)+' too few':'No contradiction'
    $('need').textContent=fmt(z.required)
    $('allow').textContent=fmt(z.limit)
    $('bound').textContent=decimal(z.ratio)
    $('calc').innerHTML='By <b>'+fmt(z.tick)+' ns</b>, '+fmt(z.total)+' blocks had recorded a start. At most '+fmt(z.cap)+' could enter before the window opens at '+fmt(r.first-e)+' ns. That leaves <b>'+fmt(z.required)+'</b> admissions in at most <b>'+fmt(z.time)+' ns</b> ('+fmt(z.dt)+' + 2 × '+fmt(e)+').'
    $('calc2').textContent='Allow one immediate admission. The other '+fmt(z.required-1)+' need '+fmt(2*(z.required-1))+' cycles at this rate. The time budget at '+fmt(f)+' MHz is '+(f*z.time/1000).toLocaleString('en-US',{maximumFractionDigits:3})+' cycles.'
    $('verdict').textContent=fail?'The half-block ceiling fails for this launch.':'This cut leaves the rule possible. It cannot establish a matching schedule.'
    $('verdict').className=fail?'loss':'blue'
    $('focus').textContent='Card '+board.value+' · launch '+rep.value
    num('burst',z.burst);num('slots',z.slots);num('clockAt',z.floorMHz)
    $('errorAt').textContent='±'+fmt(z.minimumError)+' ns'
    $('late').textContent=fmt(z.late.tick)+' ns'
    $('certLink').href='Burst'+board.value+rep.value+'.lean'
    $('certLink').textContent='Lean evidence for '+board.value+' · '+rep.value
    const groups=f===2032&&checks.has(e)?checks.get(e):totals(doc.rows,e,f)
    let removed=0
    $('groupRows').innerHTML=Object.entries(names).map(([key,title])=>{
      const x=groups[key];removed+=x.reject.length
      return '<tr><th scope="row">'+title+'</th><td>'+x.n+'</td><td class="'+(x.reject.length?'loss':'')+'">'+x.reject.length+'</td><td>'+decimal(x.best.ratio)+'</td><td>'+x.best.id.slice(2)+'</td></tr>'
    }).join('')
    $('total').textContent=removed+' of 884'
    $('conditions').textContent='±'+fmt(e)+' ns · '+fmt(f)+' MHz'
    $('allCuts').textContent=Object.keys(names).map(key=>names[key]+' — '+(groups[key].reject.map(t=>t.slice(2)).join(', ')||'none')).join('\n')
    graph(z,e,f)
  }
  function update(){cancelAnimationFrame(frame);frame=requestAnimationFrame(render)}
  for(const el of [board,rep,clock,noise])el.addEventListener('input',update)
  $('reset').onclick=()=>{board.value='B';rep.value='296';noise.value=32;clock.value=2032;update()}
  for(const btn of document.querySelectorAll('[data-noise]'))btn.onclick=()=>{noise.value=btn.dataset.noise;update()}
  render()
  if('ResizeObserver'in window){
    let prev=0
    new ResizeObserver(entries=>{
      const next=Math.round(entries[0].contentRect.width)
      if(current&&next!==prev){prev=next;graph(current.z,current.e,current.f)}
    }).observe($('figure'))
  }else window.addEventListener('resize',update)
}
boot().catch(e=>{
  $('status').textContent='Could not verify the data. Reload or use the offline package. '+e.message
  $('status').className='warning'
})
