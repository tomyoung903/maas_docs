import {ids,ops,rules,inspect,ns,subsets,budgets,pairCost} from './probe.mjs'
const f=(x,n=0)=>x.toLocaleString('en-US',{minimumFractionDigits:n,maximumFractionDigits:n})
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
const flag=b=>b?'<span class="yes">Yes</span>':'<span class="no">No</span>'
const table=(head,rows)=>`<table><thead><tr>${head.map(k=>'<th scope="col">'+k+'</th>').join('')}</tr></thead><tbody>${rows.map(([a,...t])=>'<tr><th scope="row">'+a+'</th>'+cols(t)+'</tr>').join('')}</tbody></table>`
const list=n=>Array.from({length:n},(_,j)=>j+1)
const keys=['Pairwise','WithThree','ReadMax','Combined'],descriptions=['FP16 addcmul · each pair','FP16 addcmul · all eight','BF16 fmax · all eight','Both programs · all eight']
const signals=['Pairs','All eight','BF16 fmax','Both programs']
const mn=n=>Math.min(...n),mx=n=>Math.max(...n),avg=x=>f(ns(x)/1000,4)
const choices=new Set([1,2,12])
let data,pre,noise,F
function clocks(){
 const lo=get('low'),hi=get('high'),e=get('error')
 const invalid=lo>hi||['low','high','error'].some(key=>!el(key).value||!el(key).validity.valid)
 el('limits').hidden=invalid
 el('inequalities').hidden=invalid
 el('cancel').hidden=invalid
 for(const node of el('profiles').querySelectorAll('button'))node.setAttribute('aria-pressed',!invalid&&node.dataset.v===[lo,hi,e].join(','))
 if(invalid)return
 const ans=keys.map(k=>budgets(noise[k],lo,hi,e))
 put('compare',table(['Test','Agreement','Minimum high clock','At integer MHz'],ans.map((b,i)=>[descriptions[i],flag(b.yes),f(b.range,3)+' MHz',f(Math.ceil(b.range))+' MHz'])))
 const ext=Math.max(0.5,mx([...ans.map(a=>a.range),hi])-lo)
 const step=523/(1.05*ext),at=n=>222+step*(n-lo)
 let svg=label(18,22,'High clock · MHz','start')+label(222,22,f(lo))+label(744,22,f(lo+1.05*ext,1))
 ans.forEach((a,j)=>{
   const y=51+j*39,t=at(a.range),c=a.yes?teal:amber
   svg+=label(18,y+4,signals[j],'start')+line(222,y,745,y,'#2c3846',6)+line(t,y,745,y,'#24605f',6)
   svg+=line(t,y-10,t,y+10,teal,2)+`<circle cx="${at(hi)}" cy="${y}" r="5.5" fill="${c}" stroke="#10161e" stroke-width="1.5"/>`+label(828,y+4,a.yes?'Yes':'No','end',c)
 })
 put('edges',box(198,svg,'First admissible high clock for each of the four tests'))
 const sel=[...choices].sort((a,b)=>a-b),v=F.map(row=>sel.map(n=>row[n-1])),z=pairCost(v,lo,hi,e)
 const bad=[]
 for(let i=0;i<8;i++)for(let j=i+1;j<8;j++){
    if(!pairCost([v[i],v[j]],lo,hi,e).common)bad.push([rules[i],rules[j]])
 }
 if(z.pair!==!bad.length||sel.length===12&&(z.pair!==ans[0].yes||z.common!==ans[1].yes))throw Error('Recheck interval arithmetic')
 for(const b of el('calls').querySelectorAll('button')){
    const ok=choices.has(+b.dataset.j)
    b.classList.toggle('selected',ok)
    b.setAttribute('aria-pressed',ok)
    b.disabled=ok&&sel.length===1
 }
 for(const p of el('picks').querySelectorAll('button'))p.setAttribute('aria-pressed',p.dataset.list===(sel.length===12?'all':sel.join(',')))
 put('stats',card('Calls used',sel.length+' / 12','FP16 addcmul')+card('Compatible pairs',(28-bad.length)+' / 28','Each pair independently')+card('One common record',flag(z.common),'Same readings for all eight',true))
 const short=sel.join(', ')
 const message=z.common?'Every machine can produce the same record. Expand the calculation below to see one example.':bad.length?'At least one pair cannot agree. Expand the calculation below to see which models conflict.':'Each pair can agree separately. No common record can accommodate all eight machines.'
 put('result',`<b>${sel.length>1?'Calls':'Call'} ${short}.</b> ${message}`)
 if(z.common){
   const u=lo*hi
   const times=z.t.map(t=>(t/u-e))
   const del=z.shifts.map(x=>x/u)
   const lines=v.map((row,j)=>[rules[j],f(del[j],3),...row.map(n=>f(250*n/hi+del[j]-e,3)+' – '+f(250*n/lo+del[j]+e,3))])
   put('record',`<p>All values in ns. Each interval includes the delay and the allowed error. Every interval in a column contains the time in its first row. Values are rounded for display.</p><div class="scroll">${table(['Machine','Delay',...sel.map(x=>'Call '+x)],[['Shared time','—',...times.map(x=>f(x,3))],...lines])}</div>`)
 }else if(bad.length)put('record',`<p>These pairs have no joint record for your selection.</p><div class="scroll">${table(['First model','Second model'],bad)}</div>`)
 else put('record','<p>Each pair passes, but their choices of delay cannot be combined. The three differences below explain the contradiction for the full program.</p>')
 const mark={6:'A',1:'B',2:'C'},cycle=noise.WithThree.cycles[0]
 const test=cycle.map(([i,j,t])=>[t+1,mark[i]+' → '+mark[j],F[i][t],F[j][t],'d<sub>'+mark[j]+'</sub> − d<sub>'+mark[i]+'</sub>',250*lo*F[i][t]-250*hi*F[j][t]-2*lo*hi*e])
 const excess=test.reduce((s,row)=>s+row[5],0)
 put('inequalities',table(['Call','Compare','First ∑cycles','Second ∑cycles','Difference','Lower bound'],test.map(a=>[...a.slice(0,2),f(a[2]),f(a[3]),a[4],'≥ '+f(a[5]/(lo*hi),3)+' ns'])))
 if((excess<=0)!==ans[1].yes)throw Error('Check the three-term cycle')
 put('cancel',`0 ns ≥ ${f(excess/(lo*hi),3)} ns<br><span>${excess>0?'Impossible. The three inequalities contradict one another.':'Possible. The three inequalities no longer rule out agreement.'}</span>`)
}
function history(){
 const j=get('kernel'),r=get('rule'),s=get('seed'),g=get('graph')-1,t=get('position')-1
 const z=inspect(data,j,r,s),rows=z.graphs,a=rows[g],dif=a.ticks[t]-z.clean[t]
 const ns1=c=>f(c*1e3/2032,2),us=c=>f(c/2032,4)+' µs',sg=c=>(c>0?'+':'')+ns1(c)
 say('gno',f(g+1)+' of 28 · '+(g<7?'warm-up':'scored'))
 put('survive',card('Input lines left',f(a.left[0]),f(a.left[1])+' total home lines')+card('First call hits',f(a.hits),f(a.whole)+' complete read packets')+card('Call '+(t+1),us(a.ticks[t]),sg(dif)+' ns vs fresh',true))
 const x=i=>97+27*i,bins=rows.map(q=>q.left[0]),n=mx([...bins,1]),ys=v=>151-102*v/n
 const calls=rows.map(q=>q.ticks[t]),c0=mn(calls),c1=mx(calls),avg=(c0+c1)/2,delta=Math.max(c1-c0,2)
 const yt=v=>276-(v-avg)*100/delta
 let chart=`<rect x="83" y="29" width="189" height="323" fill="#223048" opacity=".48"/><rect x="${x(g)-12}" y="29" width="24" height="323" fill="#406f95" opacity=".36"/>`
 chart+=label(176,19,'Warm-up')+label(551,19,'Scored graphs')+label(13,40,'Lines','start',blue)+label(13,209,'Time · µs','start',amber)
 for(const q of n===1?[0]:[0,Math.round(n/2),n])chart+=line(83,ys(q),840,ys(q))+label(72,ys(q)+4,f(q),'end')
 if(n===1)chart+=label(463,100,'The sweep removed every old input line.')
 for(const q of [...new Set([c0,c1])])chart+=line(83,yt(q),840,yt(q))+label(72,yt(q)+4,f(q/2032,4),'end')
 rows.forEach((v,i)=>{
  chart+=`<rect x="${x(i)-8}" y="${ys(v.left[0])}" width="8" height="${151-ys(v.left[0])}" fill="#6bafff"/><rect x="${x(i)}" y="${ys(v.hits)}" width="8" height="${151-ys(v.hits)}" fill="#53d9ba"/>`
  if(i)chart+=line(x(i-1),yt(calls[i-1]),x(i),yt(calls[i]),'#f5bc76',1.6)
  chart+=`<circle cx="${x(i)}" cy="${yt(calls[i])}" r="${i===g?5:2.6}" fill="#f5bc76"><title>Graph ${i+1} · ${f(v.hits)} hits · ${us(calls[i])}</title></circle>`
  chart+=label(x(i),349,i+1,'middle',i===g?'#fff':'#9cacca')
 })
 put('lines',box(364,chart,'Input line survival and call '+(t+1)+' time in graphs 1 to 28'))
 const m=z.scored.map(p=>p.ticks[t]),k=a.left[0]-a.hits
 const cycle=z.cycle?` The full relevant cache state repeats every ${z.cycle} graphs after preparation settles.`:''
 const count=a.left[0]?`${f(k)} of the surviving input lines yielded no first-call hit.`:'The sweep left no old input lines.'
 put('path',`<b>Graph ${g+1}.</b> ${count} The first call also hit ${f(a.writes)} output lines. Across the 21 scored graphs, call ${t+1} takes ${span(mn(m),mx(m))} cycles, with a median of ${f(z.center[t])}. The fresh-cache forecast is ${f(z.clean[t])} cycles.${cycle}`)
 put('onetrail',table(['Call','Fresh · cycles','Graph '+(g+1)+' · cycles','Change · ns','Median · cycles','Median · µs'],list(12).map((j,i)=>[j,f(z.clean[i]),f(a.ticks[i]),sg(a.ticks[i]-z.clean[i]),f(z.center[i]),f(z.center[i]/2032,4)])))
}
function forecasts(){
 const mode=el('tablemode').value
 put('forecasts',ids.map((k,j)=>{
  const box=table(['Machine',...list(12)],rules.map((name,r)=>[name,...data.sum4[k][r].map((x,i)=>{
    const y=pre.sum4[k][r][i]
    return mode==='delta'?(x>y?'+':'')+f(ns(x-y),2):avg(mode==='fresh'?y:x)
  })]))
  return `<h3>${ops[j]}</h3><div class="scroll">${box}</div>`
 }).join(''))
}
function bind(){
 put('calls',list(12).map(j=>`<button type="button" data-j="${j}" aria-label="Call ${j}">${j}</button>`).join(''))
 put('rule',rules.map((r,j)=>opt(j,r)).join(''));el('rule').value='7'
 put('position',list(12).map(i=>opt(i,i)).join(''));el('position').value='1'
 for(const node of el('profiles').querySelectorAll('button'))node.onclick=()=>{
   const v=node.dataset.v.split(',')
   ;['low','high','error'].forEach((k,i)=>el(k).value=v[i])
   choices.clear();[1,2,12].forEach(i=>choices.add(i));clocks()
 }
 for(const node of el('calls').querySelectorAll('button'))node.onclick=()=>{
   const j=Number(node.dataset.j)
   if(choices.has(j)){if(choices.size>1)choices.delete(j)}else choices.add(j)
   clocks()
 }
 for(const node of el('picks').querySelectorAll('button'))node.onclick=()=>{
   const v=node.dataset.list==='all'?list(12):node.dataset.list.split(',').map(Number)
   choices.clear();v.forEach(i=>choices.add(i));clocks()
 }
 for(const k of ['low','high','error'])el(k).oninput=clocks
 for(const k of ['kernel','rule','seed','position','graph'])el(k).oninput=history
 el('tablemode').oninput=forecasts
 clocks();history();forecasts()
}
async function load(name){
 const r=await fetch('./'+name+'.json')
 if(!r.ok)throw Error('Cannot load '+name)
 return r.json()
}
try{
 ;[data,pre,noise]=await Promise.all(['repeated','pre','noise'].map(load))
 F=subsets(data)[1]
 bind()
}catch(e){
 say('clockHelp','The simulation files could not be checked. Reload the page or use the CPU package below.')
 el('limits').hidden=true
 console.error(e)
}
