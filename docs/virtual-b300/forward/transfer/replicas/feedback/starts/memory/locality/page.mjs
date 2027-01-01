import {D,H,marks,goal,observed,presets,passed,rows,tight,speed,simulate,witness} from './supply.mjs'
const el=id=>document.getElementById(id),val=id=>el(id).value
const say=(id,s)=>el(id).textContent=s,put=(id,s)=>el(id).innerHTML=s
const fmt=x=>x.toLocaleString('en-US'),fx=(x,n=4)=>x.toFixed(n),sum=a=>a.reduce((t,v)=>t+v,0)
const opt=(a,i)=>`<option value="${i}">${a}</option>`
const card=(name,result,caption,lead=false)=>`<div${lead?' class="primaryresult"':''}>${name}<b>${result}</b>${caption}</div>`
const list=a=>a.join(''),rng=n=>Array.from({length:n},(_,i)=>i)
const color={warm:'#fac173',teal:'#64d7c9',blue:'#70b2fc',white:'#d5e5f7',purple:'#c5a2ff',grid:'#293443'}
const label=z=>z===null?'HBM':'b = '+z
const fraction=({p,q})=>fmt(q)+' / '+fmt(p)
const sign=x=>x===0?'0':x<0?'−'+fmt(-x):'+'+fmt(x)
const ok=y=>y?'<span class="yes">Pass</span>':'<span class="no">Fail</span>'
const levels=[['1–994','k / 994'],['995–6,964','(k + 1) / 995'],['6,965–7,296','(k + 15) / 997'],['7,297–7,337','(k + 59) / 1,003'],['7,338 and up','14,985 / 2,032']]
const box=(w,h,name,s)=>`<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${name}" xmlns="http://www.w3.org/2000/svg">${s}</svg>`
const rect=(x,y,w,h,c,r=4)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}"/>`
const line=(x,y,r,t,c=color.grid,size=1,dash='')=>`<line x1="${x}" x2="${r}" y1="${y}" y2="${t}" stroke="${c}" stroke-width="${size}" stroke-dasharray="${dash}"/>`
const dot=(x,y,r,c)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`
const txt=(x,y,v,anchor='start',c='')=>`<text x="${x}" y="${y}" text-anchor="${anchor}" style="fill:${c||'#aab8ca'}">${v}</text>`
let k=7331,by=1,active=1,sample=[],replay
function compute(){
  const best=tight(k),cap=speed(best),peak=speed(goal),ratio=cap/peak
  const uniform=k%148===0
  const full=passed(k,goal),low=passed(k,observed).every(Boolean)
  put('limits',card('Total capacity',fmt(k)+' slots',uniform?fmt(k/148)+' per SM':`${k%148} SMs have one extra`)+
    card('Maximum rate',fx(cap,5)+' TB/s',fx(100*ratio,4)+'% of nominal',true)+
    card('Tightest limit',label(best.z),fraction(best)+' packets per tick'))
  const stripe=(label,v,c)=>`<div class="rate"><span>${label}</span><div><b style="width:${100*v/peak}%;background:${c}"></b></div><output>${fx(v,5)} TB/s</output></div>`
  put('bars',stripe('This model',cap,color.teal)+stripe('Published stream',speed(observed),color.blue)+stripe('Nominal link',peak,'#8798ae'))
  put('rateText',`<b>${full.every(Boolean)?'A calendar exists for the full rate.':fmt(7338-k)+' more total slot'+(k===7337?' is':'s are')+' needed for the full rate.'}</b> ${!uniform?'':(k<7338?'Equal allocation needs '+(50-k/148)+' more per SM. ':'')} The 6.9751 TB/s comparison ${low?'fits within this capacity.':'also exceeds the maximum rate.'}`)
  put('checks',list(rows(k).map((r,i)=>`<tr class="${r.z===best.z?'picked':''}"><th>${label(r.z)}</th><td>${fraction(r)}</td><td>${fx(speed(r),7)}</td><td>${ok(full[i])}</td></tr>`)))
  put('bands',list(levels.map(([range,eq],i)=>`<tr class="${marks[i]===best.z?'picked':''}"><th>${range}</th><td>${label(marks[i])}</td><td>${eq}</td><td><button data-k="${presets[i][0]}">${fmt(presets[i][0])} slots</button></td></tr>`)))
}
function setSlots(want,unit=by){
  by=unit
  k=by*Math.max(1,Math.min(14800/by,Math.round(want/by)))
  el('allocation').value=by
  say('slotUnit',by===1?'Total slots':'Slots per SM')
  for(const id of ['dial','slots']){el(id).max=14800/by;el(id).value=k/by}
  document.querySelectorAll('.presets button').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.k===k))
  compute()
  run(true)
}
document.addEventListener('click',e=>{
  const b=e.target.closest('button[data-k]')
  if(b)setSlots(+b.dataset.k,b.dataset.k%148?1:148)
})
el('allocation').onchange=()=>setSlots(k,+val('allocation'))
el('slots').onchange=()=>setSlots(val('slots')?by*Number(val('slots')):k)
el('dial').oninput=()=>setSlots(by*Number(val('dial')))
function run(reset){
  const offered=val('wheel')==='peak'?goal:tight(k)
  sample=[]
  replay=simulate(k,offered,D,x=>sample.push(x))
  const {late,first,traffic}=replay
  el('jump').disabled=first===null
  say('tally',`Offering ${fx(speed(offered),5)} TB/s with ${fmt(k)} total slots. In the first ${fmt(D)} packets, ${fmt(late)} miss a reuse deadline and ${fmt(traffic)} violate the four-tick issue spacing.`)
  move(reset?first??0:active)
}
function move(pos){
  active=Math.max(0,Math.min(D-1,Math.round(pos)))
  el('focus').value=active
  el('next').disabled=active===D-1;el('previous').disabled=active===0
  const first=Math.min(D-15,Math.max(0,active-7))
  const slice=sample.slice(first,first+15),target=sample[active]
  const slack=target.slack
  let s=txt(20,25,'Packet number')+txt(780,25,'Reusable slots in green  ·  conflicts in orange','end')
  s+=list(slice.map(({i,slack},j)=>{
    const x=48+50*j,shade=slack<0?color.warm:color.teal
    return (active===i?rect(x-24,37,48,108,'#21334b',7):'')+
          txt(x,58,i,'middle',i===active?'white':'')+
          rect(x-19,72,38,29,slack<0?'#563b22':'#153936')+
          txt(x,91,slack<0?'×':'✓','middle',shade)+
          txt(x,129,sign(slack),'middle',shade)
  }))
  s+=txt(20,169,'Slack in whole ticks = next grant for this slot − first tick with data ready')
  put('stair',box(800,184,'Slot availability for fifteen consecutive packets with slack in ticks',s))
  const {i,start,end,next,grant,id,sm}=target
  put('stepText',`<b>Packet ${fmt(i)} on SM ${sm}.</b> Grant at tick ${fmt(grant)}. Service starts at ${fx(start/D,6)}. Rounding up and adding 994 gives tick <b>${fmt(end)}</b>. Slot ${fmt(id)} is due at tick <b>${fmt(next)}</b>. <span class="${slack<0?'no':'yes'}">${slack<0?fmt(-slack)+' tick'+(slack===-1?'':'s')+' late.':slack===0?'Just in time.':fmt(slack)+' tick'+(slack===1?'':'s')+' to spare.'}</span>`)
  put('ledger',list(slice.map(x=>`<tr class="${x.i===i?'picked':''}"><th>${x.i}</th><td>${x.sm}</td><td>${x.id}</td><td>${fmt(x.grant)}</td><td>${fx(x.start/D,6)}</td><td>${fmt(x.end)}</td><td>${fmt(x.next)}</td><td class="${x.slack<0?'no':'yes'}">${sign(x.slack)}</td></tr>`)))
}
el('wheel').onchange=()=>run(true)
el('jump').onclick=()=>move(replay.first??0)
el('previous').onclick=()=>move(active-1)
el('next').onclick=()=>move(active+1)
el('focus').onchange=()=>move(+val('focus'))
function makePair(old){
  let a=+val('firstBad'),b=+val('secondBad')
  if(a===b){
    if(old===0)el('secondBad').value=b=(a+1)%5
    else el('firstBad').value=a=(b+1)%5
  }
  const items=[witness(a,a),witness(a,b),witness(b,b)]
  const header=['First point','Midpoint','Second point']
  let s=txt(20,26,'Slots and packets per million ticks')
  for(let c=0;c<3;c++){
    const x=271+197*c,u=items[c],yes=c===1,shade=yes?color.teal:color.warm
    s+=rect(x-92,40,184,82,yes?'#123331':'#362e24',7)+
        txt(x,61,header[c],'middle',shade)+
        txt(x,85,fmt(u.k)+' slots','middle',color.white)+
        txt(x,106,fmt(u.q)+' packets','middle',color.white)
    for(const [j,hit]of u.hits.entries()){
      const y=149+j*32
      if(c===0)s+=txt(22,y,label(marks[j]))
      s+=rect(x-92,y-18,184,26,hit?'#192631':'#553b23',5)+txt(x,y,hit?'✓':'Fails','middle',hit?'#9ab8c6':color.warm)
    }
  }
  put('triangle',box(780,300,'An impossible point at each end and a feasible midpoint',s))
  const mid=items[1]
  put('midpoint',`<p><b>${fmt(mid.k)} slots can sustain ${fmt(mid.q)} packets per million ticks.</b> The exact maximum is ${fraction(mid.limit)} packets per tick. The two endpoints fail different tests. A single linear test rejecting both would also reject this feasible midpoint.</p><p class="muted">${[a,b].includes(3)?'One endpoint needs unequal capacity across SMs.':'All three capacities divide evenly among the 148 SMs.'}</p>`)
}
for(const id of ['firstBad','secondBad']){
  put(id,list(marks.map((z,i)=>opt(label(z)+'  ·  '+fmt(presets[i][0])+' slots',i))))
  el(id).onchange=()=>makePair(id==='firstBad'?0:1)
}
el('firstBad').value=3;el('secondBad').value=4
makePair(0);setSlots(k)
const rules=['0 · Previous LRU','1 · Permit local copy hits','2 · Add source delays','3 · Allow 50 reads per SM','4 · Add queue waiting (principal)','5 · Faster remote L2','6 · Interleaved delays','7 · Extra remote transfer']
const notes=[
  'Always visit the home. A read can wait for its queue service or the previous 294 / 434 tick floor, whichever is later. Each SM has 21 slots.',
  'Compared with 0, a hit on a local copy finishes without touching the remote home.',
  'Compared with 1, use the slowest of the four sources in the delay table. Keep 21 slots per SM.',
  'Compared with 2, raise the limit from 21 to 50 slots per SM. Keep the same service rates.',
  'Compared with 3, add queue waiting time to the source delay. This is the principal prediction.',
  'Compared with 4, a remote L2 hit without a local copy costs 283 ticks instead of 670.',
  'Compared with 4, use 279 ticks for all L2 hits and 948 ticks for all HBM reads.',
  'Compared with 4, charge one more L2 service for each 128-byte part that crosses dies.'
]
const parts=['Local L2','Local HBM','Local copy','Remote L2','Remote HBM']
const shades=[color.teal,color.blue,'#b2ce6f',color.purple,color.warm]
const indices=rng(12)
put('rule',list(rules.map(opt)))
put('launch',list(indices.map(i=>opt(i+1,i))))
el('rule').value=4;el('launch').value=1
function draw(pre,detail){
  const program=val('kernel'),rule=+val('rule'),j=+val('launch')
  const series=pre.sum4[program].map(a=>a.map(t=>t/8128))
  const base=series[0],main=series[rule],runs=detail[program][rule]
  const exact=runs.map(x=>x.ticks[j]/2032)
  const peaks=runs.map(x=>x.peak[j])
  const corrected=100*(main[j]-base[j])/base[j]
  put('times',card('Launch '+(j+1),fx(main[j])+' µs','Mean of four seeds',true)+card('Change from rule 0',(corrected>0?'+':'')+fx(corrected,2)+'%',fx(base[j])+' µs under rule 0')+card('Busiest SM',Math.max(...peaks)+' reads','Maximum outstanding'))
  const hi=Math.ceil(Math.max(...main,...base)*1.04),lo=Math.max(0,Math.floor(Math.min(...main,...base))-.2)
  const x=i=>62+i*63,y=t=>50+183*(hi-t)/(hi-lo)
  let s=dot(62,20,5,color.teal)+txt(76,25,'Rule '+rule+' · µs', 'start',color.teal)
  if(rule)s+=dot(202,20,5,'#889dbb')+txt(216,25,'Rule 0 · µs')
  s+=txt(766,25,'Select a launch to inspect its read sources','end')
  s+=rect(x(j)-18,39,36,208,'#1e2b3c')
  for(const i of rng(5)){
    const v=lo+i*(hi-lo)/4
    s+=line(51,y(v),771,y(v))+txt(42,y(v)+4,fx(v,1),'end')
  }
  for(const i of indices)s+=txt(x(i),266,i+1,'middle',i===j?color.teal:'')
  function path(data,c,w){
    return list(indices.slice(1).map(i=>line(x(i-1),y(data[i-1]),x(i),y(data[i]),c,w)))+
      list(indices.map(i=>dot(x(i),y(data[i]),i===j?6:3.7,c)))
  }
  if(rule)s+=path(base,'#889dbb',1.7)
  s+=path(main,color.teal,2.5)
  put('traces',box(806,282,'Predicted runtime over twelve consecutive launches',s))
  el('traces').querySelector('svg').onclick=e=>{
    const b=e.currentTarget.getBoundingClientRect(),t=(e.clientX-b.left)*806/b.width
    el('launch').value=Math.max(0,Math.min(11,Math.round((t-62)/63)));draw(pre,detail)
  }
  const raw=parts.map((_,i)=>sum(runs.map(r=>r.paths[j][i])))
  const pct=raw.map(n=>100*n/sum(raw))
  put('parts',`<h3>Where launch ${j+1} gets its data</h3>
    <div class="share">${list(pct.map((v,i)=>`<i style="width:${v}%;background:${shades[i]}"></i>`))}</div>
    <div class="key">${list(parts.map((p,i)=>`<span><i style="background:${shades[i]}"></i>${p} <b>${fx(pct[i],2)}%</b></span>`))}</div>
    <p>Share of reads by 128-byte part across the four seeds. Launch ${j+1} takes ${fx(Math.min(...exact))} to ${fx(Math.max(...exact))} µs across seeds.</p>`)
  say('ruleText',notes[rule])
  put('forecasts',`<thead><tr><th>Rule / Launch</th>${list(indices.map(i=>`<th>${i+1}</th>`))}</tr></thead><tbody>${list(series.map((a,r)=>`<tr class="${r===rule?'picked':''}"><th>${r}</th>${list(a.map((v,i)=>`<td class="${i===j?'selected':''}">${fx(v)}</td>`))}</tr>`))}</tbody>`)
}
async function load(){
  const get=async(path,digest)=>{
    const r=await fetch(path)
    if(!r.ok)throw Error('Record unavailable. Check your connection.')
    const body=await r.arrayBuffer()
    if(globalThis.crypto?.subtle){
      const h=await crypto.subtle.digest('SHA-256',body)
      if(Array.from(new Uint8Array(h),b=>b.toString(16).padStart(2,'0')).join('')!==digest)throw Error('Hash check failed. Reload this page.')
    }
    return JSON.parse(new TextDecoder().decode(body))
  }
  const [pre,detail]=await Promise.all([get('pre.json','ad916e729af85b8a78fa5bda6b24e550a2df2b8979f6d44148d0a859e238d893'),get('pre-detail.json','637975baee8c2866ccff833d05fe93b3bb23a98b97c549d8844cbc1cd27a0c3f')])
  for(const [a,book]of Object.entries(pre.sum4)){
    if(book.length!==8)throw Error('Incomplete forecast.')
    book.forEach((r,i)=>{
      for(const j of indices)if(sum(detail[a][i].map(s=>s.ticks[j]))!==r[j])throw Error('Record mismatch.')
    })
  }
  const update=()=>draw(pre,detail)
  for(const id of ['kernel','rule','launch'])el(id).onchange=update
  update()
  say('status','All 192 means agree with the 768 recorded launches. We are waiting for hardware measurements.')
}
load().catch(e=>say('status',e.message))
