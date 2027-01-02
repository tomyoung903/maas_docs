import {labels,desc,colors,bound,gap,threshold,required,us,fmt,micro,inspect,findEnd,bins,ticksFor} from './schedule.mjs'
const el=id=>document.getElementById(id),say=(id,v)=>el(id).textContent=v,put=(id,v)=>el(id).innerHTML=v
const val=id=>Number(el(id).value)
const rules=Array.from(document.querySelectorAll('[data-rule]'))
const clamp=(n,min,max)=>Math.min(max,Math.max(min,n))
const color=n=>colors[n-165]
const rect=(x,w,fill)=>`<rect x="${x}" y="0" width="${w}" height="1" fill="${fill}"/>`
const ncard=(a,b,c,kind='')=>`<div><span>${a}</span><b class="${kind}">${b}</b><small>${c}</small></div>`
let all,hist,endings,names,policy=2
const read=async file=>{
 const res=await fetch(new URL(file+'.json',import.meta.url))
 if(!res.ok)throw Error('Unavailable '+file)
 return res.json()
}
const pct=x=>x.toFixed(3)+'%'
function graph(){
 if(!all)return
 const v=all[policy],selected=val('sm'),last=findEnd(v),chart=el('plot')
 const w=Math.max(180,chart.clientWidth),L=52,R=w-20
 const X=i=>L+i*(R-L)/147,Y=t=>201-(t-51100)*174/900
 const marks=[51200,51400,51600,51800,52000].map(t=>`<line x1="${L}" x2="${R}" y1="${Y(t)}" y2="${Y(t)}" stroke="#263448"/><text text-anchor="end" x="${L-7}" y="${Y(t)+4}">${fmt(t)}</text>`).join('')
 const tags=(w<460?[0,49,98,147]:[0,24,49,74,99,123,147]).map(i=>`<text x="${X(i)}" y="224" text-anchor="middle">${i}</text>`).join('')
 const dots=v.cores.map(c=>`<circle cx="${X(c.sm)}" cy="${Y(c.end)}" r="${w<510?2.05:3.1}" fill="${color(c.blocks)}"><title>SM ${c.sm}, ${c.blocks} blocks, ${fmt(c.end)} ticks</title></circle>`).join('')
 const halo=(s,r,c)=>`<circle cx="${X(s)}" cy="${Y(v.cores[s].end)}" r="${r}" fill="none" stroke="${c}" stroke-width="1.7"/>`
 const mid=Y(51527)
 chart.innerHTML=`<svg role="img" aria-label="${labels[policy]}. SM ${last.sm} finishes last at ${fmt(last.end)} ticks. SM indices run from 0 through 147." viewBox="0 0 ${w} 240">
 ${marks}${tags}<line x1="${L}" x2="${R}" y1="${mid}" y2="${mid}" stroke="#b2a1ff" stroke-dasharray="5 5"/>
 <line x1="${X(selected)}" x2="${X(selected)}" y1="20" y2="208" stroke="#54779c"/>
 ${dots}${halo(last.sm,8,'#ffcd73')}${halo(selected,5.6,'#fff')}
 </svg>`
 say('smid',selected)
 const c=v.cores[selected],delta=v.ticks-c.end
 put('smrow',`<b>SM ${selected}</b> ran ${c.blocks} blocks and finished at tick <b>${fmt(c.end)}</b>. ${delta?'It finished '+fmt(delta)+' ticks before the grid.':'It set the grid completion time.'} Peak outstanding reads were ${c.reads}. The four final stores started at ticks ${c.stores.map(fmt).join(', ')}.`)
}
function segments(flags,ink){
 let s='',n=0
 for(let k=0;k<640;){
  if(!flags[k]){k++;continue}
  let j=k+1
  while(j<640&&flags[j])j++
  s+=rect(k,j-k,ink);n+=j-k;k=j
 }
 return [s,n]
}
function tails(){
 const t=endings[policy]
 say('endpoint',labels[policy]+' · SM '+t.critical)
 let html=''
 for(let i=0;i<5;i++){
  const [tiles,count]=segments(ticksFor(i===4?t.lanes.flat():t.lanes[i],i===4?5:0,t.end),i===4?'#f2b966':'#49d2b8')
  const name=i===4?'LSU':'H'+i
  html+=`<span>${name}</span><div class="runbar"><svg viewBox="0 0 640 1" preserveAspectRatio="none" role="img" aria-label="${name} reserved for ${count} of the last 640 ticks.">${tiles}</svg><i class="pointer"></i></div><div class="count">${count} t</div>`
 }
 html+=`<div class="axis"><span>${fmt(t.end-640)}</span><span>${fmt(t.end-320)}</span><span>${fmt(t.end)}</span></div>`
 put('lanes',html)
 for(const b of el('lanes').querySelectorAll('.runbar'))b.onclick=ev=>{
  const q=b.getBoundingClientRect()
  el('tick').value=clamp(Math.floor((ev.clientX-q.left)*640/q.width),0,639)
  probe()
 }
 probe()
}
function probe(){
 const s=endings[policy],pos=val('tick'),t=s.end-640+pos
 say('tickno',fmt(t))
 for(const e of el('lanes').querySelectorAll('.pointer'))e.style.left=(pos+.5)/6.4+'%'
 let text=`<b>Tick ${fmt(t)} · ${s.end-t} before completion</b>`
 for(const [i,r] of inspect(s,t).entries()){
  const issue=r.issue?`${names[r.issue[3]]} · PC ${r.issue[3]} · block ${fmt(r.issue[4])}`:'No new issue'
  const holds=r.holds.map(([a,d,u,pc,b])=>`<span class="${u===5?'store':'busy'}">${u===5?'Store':'H'} · block ${fmt(b)} until ${fmt(a+d)}</span>`)
  text+=`<div><b>P${i}</b><span class="${r.issue?'':'quiet'}">${issue}</span><span>${holds.join('<br>')||'<span class="quiet">No H or LSU use by this partition</span>'}</span></div>`
 }
 put('what',text)
}
function theorem(){
 const r=val('delay'),cap=el('credits').checked,min=bound(r,cap)
 const t=all[policy].ticks,one=threshold(t,cap)
 say('delayN',fmt(r)+' ticks')
 put('proof',`The bound is <b>${fmt(min)} ticks</b>. ${labels[policy]} finishes ${fmt(t-min)} ticks above it, or <b>${pct(gap(t,min))}</b>. With ${cap?'the 50-read limit':'only the residency limit'}, a read floor of at least <b>${fmt(one)} ticks</b> makes this upper bound on the gap strictly less than 1%.`)
}
function timing(){
 const f=val('freq'),k=required(f,hist[0]),v=all[policy].ticks
 say('mhz',fmt(f)+' MHz')
 const row=(s,x,kind)=>`<div class="barrow ${kind}"><div><span class="barlabel">${s}</span><b>${micro(x)}</b></div><div class="meter"><div style="width:${100*x/31}%"></div></div></div>`
 put('times',all.map((a,i)=>row(labels[i],us(a.ticks,f),i===policy?'active':'')).join('')+row('Fastest B300 call',hist[0]/1000,'measured'))
 put('extra',`<b>${labels[policy]}</b> finishes ${micro(hist[0]/1000-us(v,f))} earlier than the fastest observation. Even with 32 ns of tolerance, the model needs at least <b>${fmt(k-v)} extra ticks</b> to reach ${fmt(k)} ticks.`)
}
function select(n){
 policy=n
 for(const b of rules)b.setAttribute('aria-pressed',String(Number(b.dataset.rule)===n))
 const v=all[n],last=findEnd(v),diff=all[0].ticks-v.ticks
 say('policy',desc[n])
 put('stats',ncard('Finish',fmt(v.ticks),'ticks','teal')+ncard('Saved',fmt(diff),'vs. first')+ncard('Last SM',last.sm,last.blocks+' blocks'))
 put('legend',bins(v).map((count,j)=>count?`<span><i style="background:${color(165+j)}"></i>${count} SM${count===1?'':'s'} × ${165+j} blocks</span>`:'').join('')+'<span><i style="background:#b2a1ff"></i>51,527 grid bound</span>')
 put('table',all.map((c,i)=>{
  const a=c.cores.map(o=>o.blocks)
  return `<tr class="${i===n?'picked':''}"><th scope="row">${labels[i]}</th><td>${Math.min(...a)}–${Math.max(...a)}</td><td>${findEnd(c).sm}</td><td>${fmt(c.ticks)}</td><td>${fmt(all[0].ticks-c.ticks)}</td><td>${pct(gap(c.ticks,51527))}</td></tr>`
 }).join(''))
 el('sm').value=last.sm;el('tick').value=636
 graph();tails();theorem();timing()
}
async function init(){
 const [a,b,c,d,e]=await Promise.all(['audit0','audit1','audit2','tails','hardware'].map(read))
 all=[a,b,c];endings=d.schedules;names=d.names;hist=e.trials.map(x=>x[1]).sort((a,b)=>a-b)
 for(const b of rules)b.onclick=()=>select(Number(b.dataset.rule))
 el('sm').oninput=graph
 el('latest').onclick=()=>{el('sm').value=findEnd(all[policy]).sm;graph()}
 el('plot').onclick=e=>{
   const pos=el('plot').getBoundingClientRect()
   el('sm').value=clamp(Math.round((e.clientX-pos.left-52)*147/(pos.width-72)),0,147)
   graph()
 }
 el('tick').oninput=probe
 el('store').onclick=()=>{el('tick').value=636;probe()}
 el('delay').oninput=theorem;el('credits').onchange=theorem
 el('standard').onclick=()=>{el('delay').value=994;el('credits').checked=true;theorem()}
 el('freq').oninput=timing
 el('slow').onclick=()=>{el('freq').value=1800;timing()}
 el('base').onclick=()=>{el('freq').value=2032;timing()}
 select(policy)
 new ResizeObserver(graph).observe(el('plot'))
}
init().catch(e=>{say('policy','Trace loading failed. Reload the page or use the download.');console.error(e)})
