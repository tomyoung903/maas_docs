import {sample,solve,band,number,divide,rat,cmp}from './clocks.mjs'
const el=id=>document.getElementById(id),val=id=>el(id).value
const say=(id,s)=>el(id).textContent=s,put=(id,s)=>el(id).innerHTML=s
const fmt=(v,d=0)=>v.toLocaleString('en-US',{minimumFractionDigits:d,maximumFractionDigits:d})
const rounded=v=>fmt(v,Number.isInteger(v)?0:1),ratio=v=>fmt(v,4)+'×'
const ns=v=>Math.abs(v)>=1e3?fmt(v/1e3,3)+' µs':fmt(v,2)+' ns'
const title={at_add:'ATen add',at_mul:'ATen multiply',at_silu:'ATen SiLU',at_gelu:'ATen GELU',
  at_tanhgelu:'ATen tanh GELU', v_combine:'vLLM MoE sum',fi_swiglu:'FlashInfer SwiGLU'}
const name=x=>`${title[x.name]} · ${fmt(x.rows)} rows · call ${x.call}`
const card=(label,result,short,lead=false)=>`<div${lead?' class="primaryresult"':''}>${label}<b>${result}</b>${short}</div>`
const svg=(height,caption,s)=>`<svg viewBox="0 0 840 ${height}" role="img" aria-label="${caption}" xmlns="http://www.w3.org/2000/svg">${s}</svg>`
const line=(x,y,X,Y,c,w=1,dash='')=>`<line x1="${x}" y1="${y}" x2="${X}" y2="${Y}" stroke="${c}" stroke-width="${w}" stroke-dasharray="${dash}"/>`
const dot=(x,y,r,c)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" stroke="#10161e" stroke-width="2"/>`
const label=(x,y,str,c='#b6c5d7',anchor='start',size=13)=>`<text x="${x}" y="${y}" font-size="${size}" fill="${c}" text-anchor="${anchor}">${str}</text>`
const blue='#78baff',mint='#75dfc5',gold='#efbb77',grid='#283543'
const key=v=>v.box.join('/'),ms=v=>number(v)*1000
let data,all=[],rows=[],best,drop=[],curve
function envelope(f){
  let t=Infinity,r=1
  for(const q of curve.items)t=Math.min(t,q.u-q.c/f)
  for(const q of curve.items)r=Math.max(r,f*(q.l-t)/q.c)
  return {f,t:Math.max(0,t),r}
}
function draw(f){
  const {f0,f1,speed}=curve
  const x=z=>68+(z-f0)*742/(f1-f0)
  const points=Array.from({length:171},(_,j)=>f0+(f1-f0)*j/170)
  points.push(speed,f);points.sort((a,b)=>a-b)
  const path=points.map(envelope),cap=Math.max(4/3,...path.map(p=>p.r))
  const step=Math.ceil((cap-1)*1.05*10/4)/10
  const y=r=>238-(r-1)*179/(step*4)
  let a=label(20,28,'Fastest / slowest clock')+label(813,286,'Upper clock (MHz)',undefined,'end')
  for(let i=0;i<=4;i++){
    let n=1+i*step,Y=y(n)
    a+=line(68,Y,810,Y,grid)+label(54,Y+4,fmt(n,1)+'×',undefined,'end')
  }
  for(let i=0;i<=4;i++){
    let v=f0+(f1-f0)*i/4,X=x(v)
    a+=line(X,56,X,238,grid)+label(X,260,fmt(v*1000),undefined,i===4?'end':i===0?'start':'middle')
  }
  a+=line(68,y(4/3),810,y(4/3),gold,1.4,'6 5')
  a+=`<polyline stroke="${blue}" stroke-width="3" fill="none" points="${path.map(p=>x(p.f)+','+y(p.r)).join(' ')}"/>`
  const v=envelope(f),u=number(best.r),right=x(speed)>575
  a+=line(x(speed),55,x(speed),238,mint,1.4,'3 5')
  if(Math.abs(x(speed)-x(f))>4)a+=line(x(f),55,x(f),238,'#c2d1e8',1.2,'4 3')+dot(x(f),y(v.r),5,'#e6edff')
  a+=dot(x(speed),y(u),6.6,mint)+label(x(speed)+(right?-11:11),y(u)-12,'Minimum '+ratio(u),mint,right?'end':'start',14)
  put('graph',svg(300,'Minimum ratio versus the fastest permitted speed',a))
  el('rate').value=String(Math.round(2000*(f-f0)/(f1-f0)))
  say('mhz',fmt(f*1000,2)+' MHz')
  say('inspect',`At this upper clock, the slowest speed must be at most ${fmt(f*1000/v.r,2)} MHz. The ratio is ${ratio(v.r)}, with a shared delay of ${ns(v.t)}.`)
}
function startGraph(){
  const items=rows.map(v=>({l:Number(v.box[1])/2,u:Number(v.box[2])/2,c:v.tick}))
  const f0=Math.max(...items.map(x=>x.c/x.u)),speed=number(best.f)
  curve={items,f0,f1:Math.max(2.4,1.4*speed,1.65*f0),speed}
  draw(speed)
}
function fixed(){
  const cap=band(rows.map(v=>v.box),1800,2400)
  const l=number(cap.lo),h=number(cap.hi),gap=number(cap.gap),t=number(cap.t)
  const lo=Math.min(0,l,h),hi=Math.max(l,h,t,1)
  const x=u=>32+775*(u-lo)/(hi-lo)
  let chart=''
  for(const [v,i,side,color,yy]of [[l,cap.i,1,blue,67],[h,cap.j,-1,gold,148]]){
    const txt=(side>0?'Requires at least ':'Allows at most ')+ns(v)
    chart+=label(25,yy-26,name(rows[i]),'#e1eaf7','start',14)
    chart+=label(813,yy-26,txt,color,'end',14)
    chart+=line(32,yy,807,yy,grid,7)+line(x(v),yy,x(side>0?hi:lo),yy,color,7)+dot(x(v),yy,6,color)
  }
  chart+=line(x(0),49,x(0),167,'#65748a',1.2,'3 4')
  chart+=line(x(t),56,x(t),163,mint,1.7,'4 3')
  chart+=label(x(t),189,'Best shared delay '+ns(t),mint,x(t)<195?'start':x(t)>640?'end':'middle')
  put('intervals',svg(209,'Tightest lower and upper limits on the extra delay',chart))
  const more=gap?`<b class="no">At least ${ns(gap)} more per position.</b> Even with a delay of ${ns(t)}, one launch still misses the selected window by that much.`:`<b class="yes">The band works.</b> A shared delay of ${ns(t)} puts every launch inside its window.`
  put('bandResult',more+' The selected allowance is already included.')
}
function showCore(){
  const source=best.support
  let text='',measure='',duplicates=0
  for(const j of source){
    const x=rows[j],remaining=rows.filter(v=>key(v)!==key(x)),n=rows.length-remaining.length
    const l=Number(x.box[1])/2,u=Number(x.box[2])/2
    const result=remaining.length?ratio(number(solve(remaining.map(v=>v.box)).r)):''
    text+=`<tr><th>${title[x.name]}</th><td>${fmt(x.rows)}</td><td>${x.call}${n>1?'*':''}</td><td>${fmt(x.tick)}</td><td>${rounded(l)}–${rounded(u)}</td><td><button data-cut="${j}" aria-label="Remove ${name(x)} and equivalent readings">→ ${result}</button></td></tr>`
    for(const a of rows.filter(v=>key(v)===key(x)))measure+=`<p><b>${name(a)}</b> · ${a.size} MiB preparation<br><span>${a.obs.map(v=>fmt(v)).join(' · ')} ns</span></p>`
    duplicates+=n-1
  }
  const fact=source.length?`<b>${source.length} distinct readings suffice.</b> The minimum for these rows is ${ratio(number(best.r))}, identical to the result for all ${fmt(rows.length)} selected positions.`:`<b>One clock speed can fit.</b> The smallest possible ratio is one. No reading forces it higher.`
  put('core',text||'<tr><td colspan="6">No conflicting readings at this allowance.</td></tr>')
  put('measure',measure||'<p>No readings are needed to raise the bound.</p>')
  put('keyFact',fact+(duplicates?' * The same box occurs more than once. All matching copies are removed together.':''))
  say('removed',drop.length?fmt(all.length-rows.length)+' positions removed':'')
  el('undo').disabled=el('reset').disabled=!drop.length
}
function report(){
  rows=all.filter(v=>!drop.includes(key(v)))
  best=solve(rows.map(v=>v.box))
  put('stats',card('Smallest ratio',ratio(number(best.r)),fmt(rows.length)+' launch positions',true)+
    card('One feasible band',fmt(ms(divide(best.f,best.r)))+'–'+fmt(ms(best.f))+' MHz','Rounded to the nearest MHz')+
    card('Shared delay',ns(number(best.t)),'One value across these inputs'))
  const comparison=cmp(best.r,rat(4,3))>0
  put('relation',`<span class="${comparison?'no':'yes'}">${comparison?'A ratio of 4/3 falls short.':'A ratio of 4/3 is sufficient.'}</span> Exact minimum &nbsp;<b>${fmt(best.r.n)} / ${fmt(best.r.d)}</b>. The band can move. <a href="#delay">Check fixed endpoints ↓</a>`)
  startGraph();showCore();fixed()
}
function choose(panel,spread,error){
  if(!data)return
  el('panel').value=panel;el('spread').value=spread;el('error').value=String(error)
  if(!el('form').reportValidity())return
  say('problem','')
  for(const b of el('examples').querySelectorAll('button'))b.setAttribute('aria-pressed',String(b.dataset.s===[panel,spread,error].join(',')))
  all=sample(data,panel,spread,error)
  drop=[];report()
}
function presets(){
  const list=Object.keys(title).map(k=>[k,number(solve(sample(data,k,'range',32).map(x=>x.box)).r)]).sort((a,b)=>b[1]-a[1])
  put('bars',list.map(([k,v])=>`<button data-op="${k}"><span>${title[k]}</span><span class="track"><span style="width:${v/2.5*100}%"></span></span><b>${ratio(v)}</b></button>`).join(''))
}
function init(){
  el('form').onsubmit=e=>{e.preventDefault();choose(val('panel'),val('spread'),val('error'))}
  for(const field of ['panel','spread'])el(field).onchange=()=>choose(val('panel'),val('spread'),val('error'))
  el('error').onchange=()=>choose(val('panel'),val('spread'),val('error'))
  el('examples').onclick=e=>{const b=e.target.closest('button[data-s]');if(b)choose(...b.dataset.s.split(','))}
  el('core').onclick=e=>{const b=e.target.closest('button[data-cut]');if(b){drop.push(key(rows[+b.dataset.cut]));report()}}
  el('bars').onclick=e=>{const b=e.target.closest('button[data-op]');if(b){choose(b.dataset.op,'range',32);el('test').scrollIntoView()}}
  el('undo').onclick=()=>{drop.pop();report()}
  el('reset').onclick=()=>{drop=[];report()}
  el('both').onclick=()=>choose('all','range',32)
  el('gelu').onclick=()=>choose('pair','range',0)
  el('rate').oninput=()=>draw(curve.f0+(curve.f1-curve.f0)*Number(val('rate'))/2000)
  el('restore').onclick=()=>draw(curve.speed)
  el('graph').onclick=e=>{
    const box=el('graph').querySelector('svg').getBoundingClientRect(),p=Math.max(0,Math.min(1,((e.clientX-box.left)*840/box.width-68)/742))
    draw(curve.f0+(curve.f1-curve.f0)*p)
  }
  presets();choose('all','range',32)
}
try{
  const res=await fetch(new URL('./earlier.json',import.meta.url))
  if(!res.ok)throw Error('input')
  data=Object.values(await res.json())
  if(data.length!==126||data.some(q=>!Object.hasOwn(title,q.name)||typeof q.size!=='number'))throw Error('archive')
  init()
}catch(err){
  say('problem','Could not open the timing records. Reload the page or run the downloaded checks offline.')
  console.error(err)
}
