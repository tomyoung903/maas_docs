import {big,config,number,select,two,quotient} from './bounds.mjs'
const el=id=>document.getElementById(id),say=(id,x)=>el(id).textContent=x,put=(id,x)=>el(id).innerHTML=x
const f=(x,n=0)=>x.toLocaleString('en-US',{minimumFractionDigits:n,maximumFractionDigits:n})
const option=(v,label)=>`<option value="${v}">${label}</option>`
const check=(b,m)=>{if(!b)throw Error(m)}
const card=(k,value,s,style='')=>`<div class="${style}">${k}<b>${value}</b>${s}</div>`
const toUs=(v,precision=3)=>f(v/72000,precision)+' µs'
const percent=(x,total)=>Math.max(0,Math.min(100,x/total*100))
const mark=(w,s,ok=false)=>`<span class="scale"><i class="${ok?'pass':''}" style="width:${w}%"></i>${s===null?'':`<em style="left:${s}%"></em>`}</span>`
const samples={memory:[39887,1854,32],short:[50926,1854,32],edge:[50927,1854,32],five:[51998,1850,32]}
const slots=['gx','sy','tol']
function enter(values,id=null){
 slots.forEach((k,i)=>el(k).value=values[i])
 pair(id)
}
function pair(id=null){
 const invalid=slots.some(k=>!el(k).validity.valid||el(k).value==='')
 if(invalid){
   for(const k of ['barplot','paircards'])put(k,'')
   say('decision','Use whole ticks and a whole number of nanoseconds within the limits shown by the controls.')
   return
 }
 const [x,y,e]=slots.map(k=>Number(el(k).value)),v=two(x,y,e)
 for(const b of document.querySelectorAll('button[data-case]')){
    const [a,c,d]=samples[b.dataset.case]
    b.setAttribute('aria-pressed',String(a===x&&c===y&&d===e))
 }
 for(const b of document.querySelectorAll('button[data-rule]'))b.setAttribute('aria-pressed',String(Number(b.dataset.rule)===id))
 const limits=v.intervals.map(([a,b])=>[Math.max(0,a-72*e),b+72*e])
 const limit=Math.max(72000,Math.ceil(Math.max(...limits.flat(),0)/72000)*72000)
 const overlap=v.ok?`<b class="overlap" style="left:${percent(v.lower,limit)}%;width:${percent(v.upper-v.lower,limit)}%"></b>`:''
 const desc=[]
 const bands=limits.map(([a,b],i)=>{
    const name=i?'SwiGLU · call 3':'GELU · call 1'
    const value=b<a?'No nonnegative delay':`${f(a/72000,4)} – ${toUs(b,4)}`
    desc.push(name+' '+value)
    const band=b<a?'':`<i style="left:${percent(a,limit)}%;width:${percent(b-a,limit)}%;background:var(--${i?'swi':'gelu'})"></i>`
    return `<div class="bandlabel"><b>${name}</b><span>${value}</span></div><div class="railbar">${band}${overlap}</div>`
 }).join('')
 put('barplot',bands+`<div class="axis"><span>0 µs</span><span>Extra delay →</span><span>${toUs(limit,0)}</span></div>`+
   (v.ok?'<small>The pale mark shows the common interval.</small>':''))
 el('barplot').setAttribute('aria-label',desc.join('. '))
 const floor=v.floor>7200?toUs(v.floor):f(v.floor/72,4)+' ns'
 const lower=v.lower/72,upper=v.upper/72
 const text=v.ok?`Both ranges admit an extra delay between ${f(lower,4)} and ${f(upper,4)} ns.`:
  v.right+72*e<0?'One prediction is too late even at the fastest allowed clock. A positive delay only makes it later.':
  `The allowable delays miss each other by ${f(lower-upper,4)} ns.`
 const required=upper<0&&limits[1][1]<0?'No possible value':f(v.minimum)
 put('paircards',card('Shared delay',v.ok?'Possible':'No overlap','At ±'+f(e)+' ns',v.ok?'primaryresult':'fail')+
 card('Best worst miss',floor,'With the chosen tick counts')+
 card('Minimum GELU ticks',required,'With this SwiGLU time'))
 const extra=v.ok?'This only tests the two positions.':(v.minimum>x&&limits[1][1]>=0?` GELU needs at least ${f(v.minimum-x)} more tick${v.minimum-x===1?"":"s"}, with SwiGLU held fixed.`:'')
 say('decision',text+' '+extra.trim())
}
for(const b of document.querySelectorAll('button[data-case]'))b.onclick=()=>enter(samples[b.dataset.case],b.dataset.case==='five'?5:null)
for(const k of slots)el(k).oninput=()=>pair()
pair()
function compare(data){
 const rows=[]
 for(let i=0;i<8;i++){
   const points=data.rows.filter(v=>v.rule===i)
   check(points.length===4&&new Set(points.map(t=>t.seed)).size===4,'Missing seed')
   const x=points[0].gelu.ticks[0],y=points[0].swiglu.ticks[2]
   check(points.every(t=>t.gelu.ticks[0]===x&&t.swiglu.ticks[2]===y),'Seed disagreement')
   const v=two(x,y)
   rows.push({x,y,i,...v})
 }
 check(rows.filter(v=>v.ok).length===1&&rows[5].ok,'Unexpected schedule result')
 el('rulelist').className='rulebars'
 put('rulelist',rows.map(({x,y,i,ok,minimum})=>
   `<button type="button" aria-pressed="false" data-rule="${i}"><span>${i} · ${i>=4?'Both free':'First free'} · ${['A','H','H + A','H + F'][i%4]}<small>SwiGLU ${f(y)} ticks</small></span>
   ${mark(percent(x,55000),percent(minimum,55000),ok)}<strong>${f(x)}<small class="${ok?'mint':'amber'}">${ok?'Fits':f(minimum-x)+' short'}</small></strong></button>`).join(''))
 for(const b of document.querySelectorAll('button[data-rule]'))b.onclick=()=>{
    const v=rows[Number(b.dataset.rule)]
    enter([v.x,v.y,32],v.i)
    el('try').scrollIntoView({block:'start'})
 }
}
const txt={
 direct:['No delay','2,032 MHz'],
 common:['One delay','2,032 MHz'],
 flex:['One delay','1,800–2,400 MHz'],
 input:['Delay per input','2,032 MHz'],
 free:['Delay per input','1,800–2,400 MHz']
}
const notes={
 range:'Each interval spans the shortest to longest observation for a launch position. This score takes the biggest distance outside any interval.',
 center:'Each target is a launch position’s median. This score takes the biggest absolute error across positions.',
 mape:'Each absolute miss is divided by that position’s measured median. The chart averages the resulting percentages, giving every position the same weight.',
 contrast:'For each trial, subtract call 3 from call 2. Compare the median change with the predicted change. This score averages absolute differences. A shared delay cancels out.'
}
const titles={at_add:'ATen add',at_mul:'ATen multiply',at_silu:'ATen SiLU',at_gelu:'ATen GELU',at_tanhgelu:'ATen tanh GELU',fi_swiglu:'FlashInfer SwiGLU',v_combine:'vLLM MoE sum'}
const label=i=>i===0?'Earlier model':`${i<=32?'Replacement':'Origin'} rule ${Math.floor((i-1)%32/4)}, seed ${(i-1)%4}`
const table=(columns,rows)=>`<table><thead><tr>${columns.map(x=>'<th scope="col">'+x+'</th>').join('')}</tr></thead><tbody>${rows.map(r=>'<tr>'+r.map(x=>'<td>'+x+'</td>').join('')+'</tr>').join('')}</tbody></table>`
const fmt=(x,m)=>f(x,3)+(m==='mape'?'%':' ns')
const target=(a,b)=>a===b?f(a,a%1===0?0:2):f(a,2)+' – '+f(b,2)
const desc=([name,clock])=>name+' at '+clock
function panel(input,text){
 const {archive,db}=input
 let p='direct',result
 const g=()=>el('scope').value,m=()=>el('metric').value
 function rows(){
  const family=el('operator').value
  const all=result.rows.map(a=>({
   ...a,name:archive[a.k].name,shape:archive[a.k].rows,
   call:m()==='contrast'?'2 − 3':a.pos+1,
   low:Number(a.lo)/18288,high:Number(a.hi)/18288
  })).filter(v=>family==='all'||v.name===family).sort((a,b)=>b.error-a.error)
  put('positions',table(['Operator','Rows','Call','Recorded','Allowed','Miss'],all.map(v=>[
   titles[v.name],f(v.shape),v.call,target(v.low,v.high),target(v.lower,v.upper),f(v.error,3)
  ])))
  el('save').onclick=()=>{
   const data=['input,operator,rows,position,observed_lo_ns,observed_hi_ns,predicted_lo_ns,predicted_hi_ns,error_ns',
    ...all.map(v=>[v.k,v.name,v.shape,m()==='contrast'?'paired_2_minus_3':v.call,v.low,v.high,v.lower,v.upper,v.error].join(','))]
   const a=document.createElement('a')
   a.href=URL.createObjectURL(new Blob([data.join('\n')+'\n'],{type:'text/csv'}))
   a.download=`b300-${g()}-${m()}-${p}-${el('subset').value}-${family}.csv`
   a.click();setTimeout(()=>URL.revokeObjectURL(a.href),10000)
  }
 }
 function detail(){
   const subset=el('subset').value
   result=select(input,g(),m(),p,subset)
   const r=db.joint[g()][m()][p]
   const n=new Set(result.rows.map(v=>v.k)).size
   let info=`The best possible score is <b>${fmt(result.value,m())}</b> for ${f(n)} inputs under “${desc(txt[p])}”. Both bounds agree. The lower bound uses ${f(result.prices)} of ${f(result.rows.length)} timing constraints.`
   if(r.passed!==undefined&&subset==='all'){
      info+=` Of the ${n} inputs, ${r.passed} can reach ±32 ns when allowed to choose their own blend.`
      if(r.together)info+=` Requiring one blend for those ${r.passed} alone leaves a worst miss of ${fmt(number(r.together),m())}.`
   }
   put('verified',info)
   const fraction=result.num+' / '+result.den
   const span=result.offsets.length===1?f(result.offsets[0],4)+' ns':target(Math.min(...result.offsets),Math.max(...result.offsets))+' ns'
   say('fraction',`Exact value in ${m()==='mape'?'percent':'ns'} is ${fraction}. Added delay is ${span}. ${result.tight} of 65 columns reach the lower bound on the weighted constraints.`)
   put('mixlist',table(['Forecast column','Index','Share'],result.mix.map(({i,v})=>[label(i),i,f(100*quotient(v,result.mass),5)+'%'])))
   const names=Array.from(new Set(result.rows.map(v=>archive[v.k].name))).sort()
   put('operator',option('all','All operators')+names.map(k=>option(k,titles[k])).join(''))
   rows()
 }
 function render(){
  const entries=db.joint[g()][m()]
  if(!(p in entries))p='direct'
  const scores=Object.keys(config).filter(q=>entries[q]).map(q=>({q,v:number(entries[q].all)}))
  const top=Math.max(...scores.map(x=>x.v),1e-12)
  el('floors').className='metricbars'
  put('floors',scores.map(({q,v})=>`<button type="button" data-metric="${q}" aria-pressed="${q===p}"><span>${txt[q][0]}<small>${txt[q][1]}</small></span>${mark(percent(v,top),null,q===p)}<strong>${fmt(v,m())}</strong></button>`).join(''))
  for(const b of el('floors').querySelectorAll('button'))b.onclick=()=>{
    p=b.dataset.metric
    apply()
  }
  say('context',notes[m()]+(m()==='contrast'?'':' Flexible clocks may change independently for every launch position. All delays must be nonnegative.'))
  apply()
 }
 function apply(){
  for(const b of el('floors').querySelectorAll('button')){
    b.setAttribute('aria-pressed',String(b.dataset.metric===p))
    b.querySelector('.scale i').classList.toggle('pass',b.dataset.metric===p)
  }
  const r=db.joint[g()][m()][p]
  put('subset',option('all','Entire group')+(r.together?option('together',`${r.passed} inputs that pass alone`):'')+(r.witness?option('pair',`${r.witness.keys.length} conflicting inputs`):''))
  el('subset').parentElement.hidden=!r.together
  detail()
 }
 el('operator').onchange=rows
 el('subset').onchange=detail
 for(const k of ['scope','metric'])el(k).onchange=render
 el('recheck').onclick=()=>{
  const btn=el('recheck')
  btn.disabled=true
  say('status','Checking the timing data…')
  const w=new Worker(new URL('./proof-worker.mjs',import.meta.url),{type:'module'})
  const done=x=>{say('status',x);w.terminate();btn.disabled=false}
  w.onerror=e=>done('Stopped. '+e.message)
  w.onmessage=e=>{
    const d=e.data
    if(d.message)return done(d.message)
    if(d.done)return done('All 861 results passed. Each lower bound equals its achievable error.')
    say('status',`Checked ${d.checked} of 861 results…`)
  }
  w.postMessage({text,ticks:input.ticks,archive})
 }
 render()
}
async function read(path){
 const res=await fetch(path+'.json');check(res.ok,'Unable to read '+path)
 return res.text()
}
async function main(){
 const [times,columns,text,schedules]=await Promise.all(['earlier','columns','certificates','lane-pair'].map(read))
 const archive=JSON.parse(times),{ticks}=JSON.parse(columns),db=big(text)
 check(Object.keys(archive).length===126&&Object.values(archive).every(v=>v.name in titles),'Invalid measurements')
 compare(JSON.parse(schedules))
 panel({archive,ticks,db},text)
}
main().catch(e=>{say('verified',e.message);say('status',e.message);console.error(e)})
