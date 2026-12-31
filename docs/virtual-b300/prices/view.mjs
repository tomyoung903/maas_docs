import {verify,files,value,group,convex} from './fees.mjs';
const $=s=>document.getElementById(s);
const fmt=(x,d=0)=>x.toLocaleString('en-US',{minimumFractionDigits:d,maximumFractionDigits:d});
const label=r=>fmt(r.batch)+' × '+fmt(r.length),phase=r=>r.phase?'Repeat':'First';
let state,designs,selected;
async function read(file,expected){
 const response=await fetch(file);
 if(!response.ok)throw new Error('Cannot load '+file);
 const bytes=await response.arrayBuffer();
 const h=await crypto.subtle.digest('SHA-256',bytes);
 const digest=Array.from(new Uint8Array(h),n=>n.toString(16).padStart(2,'0')).join('');
 if(digest!==expected)throw new Error('Unexpected data in '+file);
 return JSON.parse(new TextDecoder().decode(bytes));
}

function active(){return state.pages[$('board').value];}
function choice(){return designs[Number($('case').value)];}
function rows(){
 const ids=choice(),panel=active();
 $('rows').innerHTML=ids.map((i,n)=>{
  const a=panel.rows[i];
  const subtitle=label(a)+' · '+phase(a);
  return '<tr id="row'+i+'"><td><label class="tick"><input type="checkbox" checked data-row="'+i+'" aria-label="Include '+subtitle+'">'+(n+1)+' · '+label(a)+'</label></td><td>'+phase(a)+'</td><td>'+fmt(a.lo)+'–'+fmt(a.hi)+'</td><td>'+fmt(a.counts.miss)+'</td><td id="range'+i+'"></td></tr>';
 }).join('');
 selected=new Set(ids);
 for(const el of $('rows').querySelectorAll('input'))el.onchange=()=>{
   const i=Number(el.dataset.row);
   if(el.checked)selected.add(i);else selected.delete(i);
   update();
 };
 for(const el of $('choices').querySelectorAll('button'))el.setAttribute('aria-pressed',String(el.value===$('case').value));
 update();
}
function draw(lo,hi,ok){
 const width=Math.max(6,Math.ceil(1.16*Math.max(lo,hi??0)));
 const p=100*lo/width,q=hi===null?100:100*hi/width;
 const lane=(name,tone,offset,size,price)=>'<div class="laneFee"><span>'+name+'</span><div class="axis"><i class="'+tone+'" style="left:'+offset+'%;width:'+size+'%"></i></div><b class="'+tone+'">'+price+'</b></div>';
 const a=lane('Lower limit','orange',p,100-p,'≥ '+fmt(lo,3)+' ps');
 const b=lane('Upper limit','teal',0,q,hi===null?'Unbounded':'≤ '+fmt(hi,3)+' ps');
 const c=lane(ok?'Intersection':'Gap',ok?'green':'fail',Math.min(p,q),Math.abs(p-q),
   hi===null?'Open':fmt(Math.abs(lo-hi),3)+' ps');
 $('bars').innerHTML=a+b+c+'<div class="laneFee scale"><span></span><div><span>0</span><span>'+fmt(width/2,width%2?1:0)+'</span><span>'+fmt(width)+' ps →</span></div><span></span></div>';
 $('bars').setAttribute('aria-label','Lower limit '+fmt(lo,3)+' ps and '+(hi===null?'no upper limit':'upper limit '+fmt(hi,3)+' ps')+'. '+(ok?'The ranges overlap.':'The ranges are disjoint.'));
}
function update(){
 const panel=active(),pad=Number($('pad').value),ids=choice(),subset=ids.filter(i=>selected.has(i));
 const r=group(panel,subset,pad),lo=value(r.lower),hi=r.upper===null?null:value(r.upper);
 $('padText').textContent=(pad?'±':'')+pad+' ns';
 for(const i of ids){
   const a=panel.rows[i],tr=$('row'+i);
   tr.classList.toggle('off',!selected.has(i));
   const ref=tr.querySelector('input');
   ref.checked=selected.has(i);
   ref.disabled=ref.checked&&selected.size===1;
   $('range'+i).textContent=fmt(0.97*(a.lo-pad),2)+'–'+fmt(1.03*(a.hi+pad),2);
 }
 $('restore').disabled=subset.length===4;
 draw(lo,hi,r.possible);
 const n=subset.length;
 const msg=r.possible?
   (n<4?'A shared rule exists for the remaining '+(n===1?'call.':n+' calls.'):'The extra allowance makes these four compatible.'):
   'The minimum exceeds the maximum. No fixed fee can meet 3% on these calls.';
 $('answer').className=r.possible?'green':'orange';
 $('answer').textContent=msg;
 function explain(w,side,otherwise){
   if(!w)return otherwise;
   const ix=w.map(i=>ids.indexOf(i)+1);
   return (ix.length===1?'Call '+ix[0]+' limits':'Calls '+ix.join(' and ')+' limit')+' the '+side+'.';
 }
 $('witness').textContent=explain(r.w1,'minimum','The fee cannot be negative.')+' '+explain(r.w2,'maximum','These calls have no simulated misses.')+' All intervals use exact fractions. Displayed limits are rounded.';
}
function paths(){
 const panel=state.pages[$('where').value],spec=state.triples.cases[$('which').value],r=convex(panel,spec);
 const [p,q]=spec.weights,rows=spec.id.map(i=>panel.rows[i]),n=1017-spec.bad.length;
 const names=rows.map(r=>label(r)+' '+phase(r).toLowerCase());
 $('pathResult').innerHTML='<p>Use '+(p+q)+' times the duration of <b>'+names[0]+'</b>. For '+fmt(n)+' inputs, this cannot exceed '+p+' times <b>'+names[1]+'</b> plus one <b>'+names[2]+'</b>.</p><div class="eq">'+fmt(r.L)+' ns vs '+fmt(r.H)+' ns before the allowance · requires at least <strong class="'+(r.blocked?'orange':'teal')+'">'+fmt(100*value(r.gap),3)+'%</strong></div><p>'+(r.blocked?'At 3%, no rule preserving that comparison can explain all three.':'This comparison alone cannot rule out 3% on this card. It does not establish a fit.')+'</p>';
 $('exceptLabel').textContent='Inspect '+spec.labels.length+' excluded columns';
 $('except').innerHTML=spec.labels.map(t=>'<code>'+t+'</code>').join(' ');
}
function reset(){
 $('case').value='0';$('pad').value='0';$('board').value='A';rows();
}
async function start(){
 state=verify(await Promise.all(Object.entries(files).map(([path,h])=>read(path,h))));
 const all=state.quartets.examples;
 designs=[state.four.ledger.ids,...all.map(r=>[16,17,r.second+1,r.second])];
 for(const [j,e]of all.entries()){
   const name=label(state.pages.A.rows[e.second]);
   const opt=new Option('4 × 385 with '+name,String(j+1));
   $('case').add(opt);
   const el=document.createElement('button');
   el.type='button';el.textContent=name;el.value=opt.value;
   el.onclick=()=>{$('case').value=opt.value;$('pad').value='0';rows();location.hash='test';$('case').focus({preventScroll:true});};
   $('choices').appendChild(el);
 }
 $('board').onchange=update;
 $('case').onchange=rows;
 $('pad').oninput=update;
 $('pad100').onclick=()=>{$('pad').value='100';update();};
 $('reset').onclick=reset;
 $('restore').onclick=rows;
 $('which').onchange=paths;
 $('where').onchange=paths;
 reset();paths();
 const rails=[...document.querySelectorAll('.rail a[href^="#"]')];
 const track=()=>{
    const active=rails.filter(a=>document.querySelector(a.hash).getBoundingClientRect().top<140).pop()||rails[0];
    for(const a of rails)if(a===active)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current');
 };
 window.addEventListener('scroll',track,{passive:true});track();
 $('verification').textContent='Verified six files, 64,800 ordered pairs and all 391 shared failures in this browser.';
 $('status').textContent='';
}
start().catch(e=>{
 $('status').className='warning';$('status').textContent='The calculation could not be verified. '+e.message+'. Use the offline package below.';
});
