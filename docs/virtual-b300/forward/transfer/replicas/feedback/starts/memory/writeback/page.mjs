import {group,rules,ops,project,interval,compatible,robust,pressure,totals,reading,lineNs,next,check,fixed as f}from'./pressure.mjs'
const el=id=>document.getElementById(id),get=id=>Number(el(id).value)
const say=(id,s)=>el(id).textContent=s,put=(id,s)=>el(id).innerHTML=s
const opt=(v,t)=>`<option value="${v}">${t}</option>`
const card=(key,v,sub,main=false)=>`<div${main?' class="primaryresult"':''}>${key}<b>${v}</b>${sub}</div>`
const num=n=>f(n,0)
const cols=items=>items.map(v=>`<td>${v}</td>`).join('')
const line=(x,y,u,v,c='#2a394c',width=1)=>`<line x1="${x}" y1="${y}" x2="${u}" y2="${v}" stroke="${c}" stroke-width="${width}"/>`
const label=(x,y,s,a='middle',c='#afc3d6')=>`<text x="${x}" y="${y}" text-anchor="${a}" fill="${c}">${s}</text>`
const box=(h,s,alt)=>`<svg viewBox="0 0 850 ${h}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${alt}">${s}</svg>`
const span=(a,b,n=0)=>a===b?f(a,n):f(a,n)+' to '+f(b,n)
const signed=x=>(x>=0?'+':'−')+f(Math.abs(x),Math.abs(x)<1?3:1)
const teal='#51c9bc',amber='#e8b76e',blue='#78aef6'
function gapChart(v,alt){
 const top=Math.max(0,...v),bot=Math.min(0,...v),left=69,w=47.5
 const y=t=>36+164*(top-t)/(top-bot||1)
 let s=label(16,18,'ns','start')
 for(const t of new Set([top,bot,0])){
    const Y=y(t)
    if(t&&Math.abs(Y-y(0))<16)continue
    s+=line(left-5,Y,837,Y,t===0?'#8495ab':'#324154')+label(left-11,Y+4,f(t,0),'end')
 }
 v.forEach((t,i)=>{
   const x=left+(i+0.5)*w,Y=y(t),c=t>0?teal:amber
   s+=`<rect x="${x-15}" y="${Math.min(Y,y(0))}" width="30" height="${Math.max(.8,Math.abs(Y-y(0)))}" fill="${c}" rx="2"><title>Limits ${i} and ${i+1} · ${f(t,4)} ns</title></rect>`
   s+=label(x,238,i+'–'+(i+1),'middle',c)
 })
 const i=v.indexOf(Math.min(...v))
 s+=label(828,18,'Smallest margin · '+i+'–'+(i+1)+' · '+signed(v[i])+' ns','end',v[i]>0?teal:amber)
 return box(254,s,alt)
}
const load=async n=>{const r=await fetch('./'+n+'.json');check(r.ok,n);return r.json()}
try{
const [data,rank,raw,o]=await Promise.all(['contiguous','rank','pre-detail','overlap'].map(load))
check(data.plans.length===9&&rank.length===8&&ops.every((k,i)=>k===o.keys[i]),'input panel')
put('cost',data.plans.map(({w,q},i)=>opt(i,[span(w/2048,w/2048,i<=1?2:0),span(q/2048,q/2048,i<=1?2:0)].join(' + ')+' MiB'+(i===0?' · lower bound':i===1?' · minimum':''))).join(''))
put('rule',rules.map((v,i)=>opt(i,i+' · '+v)).join(''))
put('position',next.slice(0,12).map(i=>opt(i,i+1)).join(''))
el('rule').value=4
let sample=true
function update(test=sample){
  sample=test
  const d=get('cost'),m=get('sample'),e=get('error'),b=get('band'),c=get('target')
  const row=data.plans[d],p=project(data,d,m),s=robust(p,e,b)
  say('ns',e+' ns');say('range',b+'%');say('chosen',c)
  put('totals',card('Separated neighbors',s.n+' / 16','Using the outer ranges',true)+card('Traffic in the prepared run',f((row.w+row.q)/2048,2)+' MiB','Excludes the clean reference')+card('Smallest margin',signed(s.room)+' ns',s.room>0?'All ranges disjoint':'Inspect possible overlaps'))
  put('gaps',gapChart(s.sep,'Separation after error and rate loss between each pair of adjacent limits'))
  const k=s.sep.indexOf(s.room)
  put('decision',`Limits <b>${k} and ${k+1}</b> have the smallest margin. ${s.room>0?'Every limit has its own range.':'Some ranges overlap. A reading can still rule out other limits.'} At the nominal rate the smallest traffic gap is <b>${num(p.gap)} lines</b>. It can tolerate error strictly below <b>${f(Math.floor(p.gap*lineNs*250)/1000,3)} ns</b> per reading.`)
  if(test){
    const x=p.choices[0][c]*lineNs
    el('observation').value=e?x.toFixed(3):String(x)
  }
  const y=el('observation').valueAsNumber
  const a=Number.isFinite(y)?compatible(p,y,e,b):[]
  put('answer',next.map(i=>`<b class="${a.includes(i)?'yes':''}" aria-label="Limit ${i} ${a.includes(i)?'compatible':'excluded'}">${i}</b>`).join(''))
  say('interpret',(!Number.isFinite(y)?'Enter a finite time difference.':(test?'Example at the nominal rate using mapping '+'ABCD'[m===4?0:m]+'. ':'')+(a.length?'Compatible limits for '+f(y,3)+' ns are '+a.join(', ')+'.':'No limit fits this difference. Check the assumptions and measurement.')))
  put('candidates',next.map(i=>{
    const x=p.low[i],z=p.high[i],r=interval(x,z,e,b)
    return `<tr class="${a.includes(i)?'picked':''}"><th>${i}</th>${cols([span(x,z),span(x*lineNs,z*lineNs,2),span(r[0],r[1],2)])}</tr>`
  }).join(''))
}
function preset(i,b=0){
 el('cost').value=i;el('band').value=b;el('error').value=32;el('sample').value=4;el('target').value=8;update(true)
}
for(const id of ['cost','sample','error','band'])el(id).oninput=()=>update()
el('target').oninput=el('reset').onclick=()=>update(true)
el('observation').oninput=()=>update(false)
el('padded').onclick=()=>preset(5);el('minimum').onclick=()=>preset(1);el('slower').onclick=()=>preset(5,10)
preset(5)
function mixed(){
 const k=get('depth'),v=pressure(rank,k)
 const a=v.slice(1).map((z,i)=>(z[0]-v[i][1])*lineNs-128)
 const g=a.map((d,i)=>d>0?i+'–'+(i+1):null).filter(Boolean)
 say('howmany',k)
 put('depthtext',`<b>${g.length} of 16 adjacent boundaries</b> have disjoint outer ranges at depth ${k}. Limits 0 and 1 have a minimum gap of ${num(v[1][0])} lines. ${a[0]>0?'This clears the threshold of 7,673.':'That is too small for a guarantee.'} This calculation uses ±32 ns at the nominal rate.`)
 put('depthplot',gapChart(a,'Mixed preparation, signed separation after error at the selected depth'))
}
for(const [id,k]of [['before',11],['enough',12],['flush',16]])el(id).onclick=()=>{el('depth').value=k;mixed()}
el('depth').oninput=mixed;mixed()
const descriptions=[
 'Send every store directly to memory and wait for its transfer.',
 'Send the same traffic while allowing L2 to acknowledge the store.',
 'Keep new stores in a clean cache until an eviction sends them to memory.',
 'Begin with every line dirty. This is an extreme case for comparison.',
 'Use the simulated preparation. Its read-only passes leave no dirty lines, giving the same result as a clean start.',
 'Begin like policy 4. Before a store, clean the oldest dirty line in that set if eight are already dirty.',
 'Use the prepared cache. Enqueue a demand read before its own dirty victims.',
 'Wait until every dirty victim triggered by this instruction reaches memory.'
]
function series(a,b,i){
 const both=[...a,...b],hi=Math.ceil(Math.max(...both)*10)/10,lo=Math.floor(Math.min(...both)*10)/10
 const x=k=>78+67*k,y=t=>31+185*(hi-t)/(hi-lo||1)
 let p=label(18,20,'µs','start')+`<rect x="${x(i)-23}" y="23" width="46" height="205" class="chosen" rx="4"/>`
 for(let j=0;j<=4;j++){
   const v=lo+(hi-lo)*j/4
   p+=line(47,y(v),837,y(v))+label(43,y(v)+4,f(v,2),'end')
 }
 a.forEach((v,k)=>{p+=label(x(k),248,k+1,'middle',i===k?'#fff':'#b9c5d7')})
 for(const [z,c]of [[b,blue],[a,teal]]){
   p+=`<polyline points="${z.map((v,k)=>x(k)+','+y(v)).join(' ')}" fill="none" stroke="${c}" stroke-width="2.25"/>`
   z.forEach((v,k)=>{p+=`<circle cx="${x(k)}" cy="${y(v)}" fill="${c}" r="${i===k?5:3.3}"><title>Launch ${k+1} · ${f(v,5)} µs</title></circle>`})
 }
 return box(265,p,'Time of 12 consecutive launches in microseconds')
}
function kernels(){
 const k=get('trial'),r=get('rule'),i=get('position'),d=raw[ops[k]],rows=d.map(totals)
 const times=rows.map(z=>z.ticks.map(t=>reading(t)/1000)),t=times[r][i]
 const lines=next.slice(0,7).map(n=>d[r].reduce((s,a)=>s+a.ledger[i][n],0)/4)
 const [dirty,stores,ev,early,merged,remain,sent]=lines
 const mb=v=>f(v/8192,3)+' MiB'
 const qty=v=>f(v,Number.isInteger(v)?0:2)
 say('explain',descriptions[r])
 put('measures',card('Launch '+(i+1),f(t,4)+' µs',signed(1000*(t-times[0][i]))+' ns vs policy 0',true)+card('Writes sent',mb(sent),qty(sent)+' lines')+card('Still dirty',mb(remain),qty(remain)+' lines at exit'))
 put('curves',series(times[r],times[0],i))
 put('ledger',`<b>Balance at launch ${i+1}</b><br>${qty(dirty)} initially dirty + ${qty(stores)} stores = ${qty(sent)} sent + ${qty(merged)} overwritten + ${qty(remain)} still dirty.<br>${r<2?'Every store sends four lines immediately.':qty(ev)+' lines were evicted dirty and '+qty(early)+' were cleaned early.'} Counts average four mappings.`)
 put('timetable',`<table><thead><tr><th>Policy</th><th>Launch ${i+1} (µs)</th><th>Writes sent</th><th>Still dirty</th><th>2 − 3 (ns)</th></tr></thead><tbody>${rules.map((s,j)=>`<tr class="${j===r?'picked':''}"><td>${j} · ${s}</td>${cols([f(times[j][i],4),mb(rows[j].transfer[i]),mb(rows[j].resident[i]),signed((times[j][1]-times[j][2])*1000)])}</tr>`).join('')}</tbody></table>`)
}
for(const id of ['trial','rule','position'])el(id).oninput=kernels
kernels()
put('families',group.map((z,i)=>{
 const a=z.map(j=>reading(o.sums[j][12])/1000)
 return `<tr><th>${z.join(', ')}</th><td>${f(reading(o.shared[i].width),2)} ns</td><td>${span(Math.min(...a),Math.max(...a),3)} µs</td></tr>`
}).join(''))
document.body.dataset.loaded='yes'
}catch(e){
  say('decision','Could not load the simulation records. Reload the page or use the offline package below.')
  throw e
}
