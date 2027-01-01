import {unit,D,inspect,example,closest} from './pressure.mjs'
const el=id=>document.getElementById(id),get=id=>Number(el(id).value)
const say=(id,s)=>el(id).textContent=s,put=(id,s)=>el(id).innerHTML=s
const opt=(v,t)=>`<option value="${v}">${t}</option>`
const card=(key,v,sub,main=false)=>`<div${main?' class="primaryresult"':''}>${key}<b>${v}</b>${sub}</div>`
const f=(v,d=2)=>v.toLocaleString('en-US',{minimumFractionDigits:d,maximumFractionDigits:d})
const A='ABCD'
const read=async p=>{const r=await fetch(p+'.json');if(!r.ok)throw Error(p);return r.json()}
const keys=['u','v','w','z']
const description={
 exception:'One constructed group has a single unusual duration. Try moving that one reading or raising the vote count to 12.',
 snap:'Only the third reading of group 11 has changed. It is 6 ns longer in this separate example.',
 trend:'The primary test uses a different slope in each group. Its planted limit is eight dirty lines.',
 ambiguous:'At ±148 ns, two predictions explain every group in the primary example. Lower the budget to 147 ns.',
 flat:'The two means are equal. Inspect the error actually required to explain a zero effect.',
 custom:'Scoring your current readings. The duration fields use ns.'
}
try{
 const [input,short]=await Promise.all(['contiguous','shortest'].map(read))
 const tests=[...input.plans,short],tables=tests.map(z=>z.lines)
 const title=i=>i===10?'All nine sizes':(i===9?'Compact · ':'')+[tests[i].w,tests[i].q].map(n=>Number((n/2048).toFixed(3))).join(' → ')+(i===5?' · Primary':'')
 put('size',tests.map((_,i)=>opt(i,title(i))).join(''))
 put('turn',Array.from({length:21},(_,i)=>opt(i,i+1)).join(''))
 let rows,mode,index=10,changed=false,design=0
 function controls(){
   el('turn').value=index
   keys.forEach((id,j)=>el(id).value=rows[index][j])
   say('notice','All four fields use ns.')
 }
 function preset(s){
   mode=s;changed=false
   const n=s==='exception'||s==='snap'?0:5
   index=10;el('size').value=n;el('need').value=11;el('err').value=s==='ambiguous'?148:32
   rows=example(s,tables[n])
   say('inputstatus','');el('data').value=''
   controls();score()
 }
 function choose(i){
   index=i;controls();score()
 }
 function score(){
   const n=get('size'),v=get('need'),e=get('err')
   const r=inspect(rows,tables[n],e,1,v),t=e*unit
   const rank=(a,b)=>b.n-a.n||a.minimum-b.minimum||a.c-b.c||a.m-b.m
   const choices=Array.from({length:17},(_,c)=>r.entries.filter(x=>x.c===c).sort(rank)[0])
   const shown=choices.slice().sort(rank).slice(0,2).sort((a,b)=>a.c-b.c)
   const q=rows[index],off=r.escapes.reduce((a,b)=>a+b,0)
   const outcome=r.limits.length===0?'None':r.limits.length<4?r.limits.join(' or '):r.limits.length+' limits'
   say('epsilon',e+' ns')
   say('intro',description[changed?'custom':mode])
   for(const b of document.querySelectorAll('#setups button'))b.setAttribute('aria-pressed',!changed&&b.dataset.mode===mode)
   put('summary',card('Surviving limits',outcome,'At least '+v+' votes',true)+
    card('Outside spacing',off+' / 84','Diagnostic only')+
    card('Group '+(index+1)+' difference',f((q[1]+q[2]-q[0]-q[3])/2,1)+' ns','Inner minus outer'))
   let html='<div class="lattice"><b>Limit</b>'
   for(let i=0;i<21;i++)html+=`<button class="${i===index?'focus ':''}${r.escapes[i]?'edge':''}" data-num="${i}" aria-label="Inspect group ${i+1}" aria-pressed="${i===index}">${i+1}</button>`
   html+='<b>Votes</b>'
   for(const x of shown){
     html+=`<strong>${x.c} · ${A[x.m]}</strong>`
     x.price.forEach((k,i)=>{
       const tip=`Limit ${x.c}, group ${i+1} needs ±${f(k/unit,3)} ns`
       html+=`<button class="${i===index?'focus ':''}${k<=t?'hit':'fail'}" data-num="${i}" aria-label="${tip}" title="${tip}">${k<=t?'✓':'–'}</button>`
     })
     html+=`<strong>${x.n}</strong>`
   }
   const xscroll=el('matrix').scrollLeft
   put('matrix',html+'</div>');el('matrix').scrollLeft=xscroll
   const passed=shown.filter(x=>x.price[index]<=t).map(x=>x.c+' · '+A[x.m])
   const msg=passed.length?'supports '+passed.join(' and '):'fits neither displayed prediction'
   const result=r.limits.length===0?'All limits fail the current vote threshold.':r.limits.length===1?
    'Only limit '+r.limits[0]+' passes this order.':'Multiple limits fit. This order cannot identify a unique limit.'
   say('verdict',`Group ${index+1} ${msg}. ${result}`)
   const display=(s,xs)=>put(s,`<table><thead><tr><th>Limit</th><th>Mapping</th><th>Dirty lines displaced</th><th>Predicted extra</th><th>Group ${index+1} needs</th><th>Vote ${v} needs</th><th>Votes</th></tr></thead><tbody>`+
    xs.map(x=>`<tr class="${x.n>=v?'picked':''}"><th>${x.c}</th><td>${A[x.m]}</td><td>${f(x.lines,0)}</td><td>${f(50*x.lines/D)} ns</td><td>±${f(x.price[index]/unit,3)} ns</td><td>±${f(x.minimum/unit,3)} ns</td><td>${x.n} / 21</td></tr>`).join('')+'</tbody></table>')
   display('detail',shown)
   display('full',choices)
 }
 el('matrix').onclick=e=>{
   const b=e.target.closest('button[data-num]');if(!b)return
   const i=Number(b.dataset.num),keyboard=e.detail===0
   choose(i)
   if(keyboard)el('matrix').querySelector('button[data-num="'+i+'"]').focus({preventScroll:true})
 }
 el('turn').onchange=()=>choose(get('turn'))
 el('restore').onclick=()=>preset(mode)
 for(const b of document.querySelectorAll('#setups button'))b.onclick=()=>preset(b.dataset.mode)
 el('mislead').onclick=()=>preset('flat')
 el('err').oninput=score
 el('need').onchange=score
 el('size').onchange=()=>{changed=true;score()}
 for(const id of keys)el(id).oninput=()=>{
   const q=keys.map(get)
   if(q.some(x=>!Number.isInteger(x)||x<1||x>100000000)){
     say('notice','Last valid row shown. Enter whole ns from 1 to 100,000,000.');return
   }
   changed=true;rows[index]=q;say('notice','Row updated.');score()
 }
 el('copy').onclick=()=>{el('data').value=rows.map(q=>q.join(' ')).join('\n');say('inputstatus','Rows copied to the box.')}
 el('paste').onclick=()=>{
   const text=el('data').value.trim().split(/\r?\n/).map(s=>s.trim().split(/[,\s]+/))
   if(text.length!==21||text.some(r=>r.length!==4||r.some(s=>!/^\d+$/.test(s)||+s<1||+s>100000000))){
    say('inputstatus','Enter 21 rows of four positive integers up to 100,000,000.');return
   }
   changed=true;rows=text.map(r=>r.map(Number));controls();score();say('inputstatus','Scored 21 groups.')
 }
 preset('exception')

 const grids={raw:[0,0],whole:[1,0],exact:[32,0],near:[32,1],two:[32,2]}
 const cache={}
 function compare(){
   const k=el('grid').value,e=get('margin')
   say('mtext',e+' ns')
   const ids=[0,1,2,3,4,5,6,7,8,10,9]
   const data=cache[k]??=ids.map(i=>closest(i===10?tables.slice(0,9):[tables[i]],...grids[k]))
   const buttons=ids.map((i,j)=>{
     const x=data[j].cost/unit
     return `<button type="button" aria-pressed="${i===design}" data-test="${i}"><span>${title(i)}</span><span class="track"><i class="${x>e?'hit':'risk'}" style="width:${100*x/280}%"></i><em style="left:${100*e/280}%"></em></span><b>${f(x,3)} ns</b></button>`
   })
   put('designs',buttons.join(''))
   const {cost,pair:[x,y,i,j]}=data[ids.indexOf(design)],speed=cost/unit
   const claim=e*unit<cost?'At most one limit can pass.':'Some observations admit both.'
   say('boundary',`${title(design)} · The first ambiguity occurs at ±${f(speed,6)} ns for limit ${x} under mapping ${A[i]} and limit ${y} under mapping ${A[j]}. At ±${e} ns, ${claim[0].toLowerCase()+claim.slice(1)}`)
 }
 el('grid').onchange=compare
 el('margin').oninput=compare
 el('designs').onclick=e=>{
   const b=e.target.closest('button[data-test]');if(!b)return
   design=Number(b.dataset.test);compare()
   if(e.detail===0)el('designs').querySelector('button[data-test="'+design+'"]').focus({preventScroll:true})
 }
 compare()
 document.body.dataset.loaded='yes'
}catch(err){
  say('verdict','The tables could not be loaded. Reload this page or use the offline package.')
  throw err
}
