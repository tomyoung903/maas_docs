import {evidence,prepare,check,analyse,ratio,gt,vectorsSHA,countersSHA,resultSHA} from './logic.mjs';
const $=s=>document.getElementById(s),fmt=n=>n.toLocaleString('en-US'),percent=x=>(100*x).toFixed(3)+'%';
const labels=['Fixed overhead','Read latency','Copy destination','Replica progress','Read window','Two queues'];
const fraction=([a,b])=>a/b;
const tag=a=>'Batch '+a.batch+' · '+fmt(a.length)+' tokens · '+(a.phase?'repeat':'first');
let model,results,panel,current,bestShape,alias;
const int=s=>Number($(s).value);
async function read(file,expected){
 const response=await fetch(file);
 if(!response.ok)throw new Error('Cannot load '+file);
 const bytes=await response.arrayBuffer();
 const h=await crypto.subtle.digest('SHA-256',bytes);
 const digest=Array.from(new Uint8Array(h),n=>n.toString(16).padStart(2,'0')).join('');
 if(digest!==expected)throw new Error('Unexpected data in '+file);
 return JSON.parse(new TextDecoder().decode(bytes));
}
function line(label,v,max,tone,extra){
 let width=(100*v/(max||1)).toFixed(3);
 return '<div class="meter"><span>'+label+'</span><div aria-hidden="true"><i class="'+tone+'" style="width:'+width+'%"></i></div><b>'+fmt(v)+extra+'</b></div>';
}
function field(n){
 const ref=$(n);
 return ref.options[ref.selectedIndex].text;
}
function stamp(r){
 const cards=[...panel.board].map(b=>{
   const v=r.ns[b].slice().sort((x,y)=>x-y);
   return b+' · '+(panel.mode==='range'?fmt(v[0])+'–'+fmt(v[20]):fmt(v[10]))+' ns';
 });
 return cards.join('  /  ');
}
function select(r){
 if(!r)return;
 $('a').value=r.a.id;
 $('b').value=r.b.id;
 drawPair();
}
function drawPair(){
 const r=panel.links[int('a')*180+int('b')];
 const {a,b,k,x,y,gap}=r,bps=int('tol');
 const lim=(10000+bps)*b.hi/((10000-bps)*a.lo);
 const low=y/x,pass=!gt(gap,[bps,10000]);
 $('atime').textContent=stamp(a);$('btime').textContent=stamp(b);
 const values=a.x.map((u,i)=>b.x[i]/u);
 const min=Math.min(low,lim,1);
 const max=Math.max(...values,lim,1);
 const pad=Math.max(0.015,(max-min)*0.1),left=Math.max(0,min-pad),right=max+pad;
 const loc=v=>((v-left)/(right-left)*100).toFixed(4)+'%';
 const fit=pass?'green':'orange';
 const grid=[[0],...panel.cols].map((list,n)=>{
    const groups=new Map();
    for (const i of list) groups.set(loc(values[i]),(groups.get(loc(values[i]))||[]).concat(i));
    const dots=[...groups].map(([pct,ids])=>{
      const size=Math.min(15,5+Math.sqrt(ids.length)*2);
      const txt=ids.map(i=>panel.rules[i]+'  '+values[i].toFixed(5)).join(' · ');
      return '<span class="pin '+(ids.includes(k)?'best':'')+'" title="'+txt+'" style="left:'+pct+';width:'+size+'px;height:'+size+'px"></span>';
    }).join('');
    const val=Math.min(...list.map(i=>values[i]));
    return '<div class="family"><span>'+labels[n]+' <small>('+list.length+')</small></span><div class="track">'+dots+'</div><b class="'+(val===low?'orange':'')+'">'+val.toFixed(4)+'</b></div>';
 }).join('');
 $('plot').innerHTML='<div class="family ruler"><span>Model family</span><div><span>'+left.toFixed(3)+'</span><span>'+((left+right)/2).toFixed(3)+'</span><span>'+right.toFixed(3)+'</span></div><b>Minimum</b></div><div class="bands" style="--target:'+loc(lim)+';--floor:'+loc(low)+'">'+grid+'</div>';
 $('plot').setAttribute('aria-label','Maximum ratio '+lim.toFixed(5)+'. Lowest ratio '+low.toFixed(5)+'. '+(pass?'This direction passes.':'The pair cannot pass.'));
 $('explain').innerHTML='<div class="verdict"><span>Device limit <b class="teal">'+lim.toFixed(4)+'</b></span><span>Model minimum <b class="orange">'+low.toFixed(4)+'</b></span><span>Pair needs <b>'+percent(fraction(gap))+'</b></span></div><p><b class="'+fit+'">'+(pass?'This direction passes.':'No coordinate passes.')+'</b> '+(pass?'A complete test also checks every other ordered pair.':'Even the lowest ratio exceeds the allowed limit.')+'</p><p class="muted">The limit uses '+fmt(a.lo)+' ns for call 1 and '+fmt(b.hi)+' ns for call 2 before adding tolerance. The smallest ratio is '+fmt(y)+' / '+fmt(x)+' from <code>'+model.rules[k]+'</code>.</p>';
 $('allClocks').innerHTML=values.map((v,i)=>[i,v]).sort((u,v)=>u[1]-v[1]).map(([i,v])=>'<tr'+(k===i?' class="focus"':'')+'><td>'+model.rules[i]+'</td><td>'+fmt(a.x[i])+'</td><td>'+fmt(b.x[i])+'</td><td>'+v.toFixed(6)+'</td></tr>').join('');
}
function drawResults(reset=false){
 const bps=int('tol'),s=$('signalChoice').value;
 current=analyse(panel,bps,'all',s);
 const {span,breaks,remaining,count,phases}=current;
 const n=breaks.length,r=remaining.length,tc=(bps/100).toFixed(2)+'%';
 $('tolText').textContent=tc;
 $('context').textContent=field('board')+' · '+field('method')+' · '+tc;
 $('meters').innerHTML=line('Before adding a signal',n,n,'orange','')+line('Conflicts remaining',r,n,'teal','');
 const oneWay=phases['01']===n;
 $('impact').textContent=n?fmt(n)+' of '+fmt(count)+' ordered comparisons fail. '+(oneWay?'All run from a first launch to a repeat. ':fmt(phases['01'])+' run from a first launch to a repeat. ')+(r?'With this choice, '+fmt(r)+' remain unresolved.':'With this choice, every comparison passes.'):'All original comparisons already pass at this tolerance.';
 for(const name of ['viewSpan','strongest'])$(name).disabled=!span;
 const v=span?ratio(...span.need):null;
 $('span').textContent=v?'Necessary spread ≥ '+fraction(v).toFixed(4)+'×  ·  '+fmt(v[0])+' / '+fmt(v[1]):'No further signal is required';
 if(reset)select(current.worst);
 else drawPair();
}
function reload(){
 panel=prepare(model,$('board').value,$('method').value);
 bestShape=analyse(panel,300,'paired').worst;
 alias=analyse(panel,300,'sameKey').worst;
 drawResults(true);
}
function margin(){
 const stats=results.separate.range.floors;
 const pad=Object.keys(stats).sort((a,b)=>+a-+b)[int('pad')];
 $('padValue').textContent=fmt(+pad)+' ns';
 const a=results.results['A-range'].violationsWithNS[pad][3];
 const b=results.results['B-range'].violationsWithNS[pad][3];
 $('matchedBars').innerHTML=line('Card A',a,90,'orange',' / 90')+line('Card B',b,90,'purple',' / 90')+line('Both, scored separately',a+b,180,'blue',' / 180');
 $('robust').textContent='With '+fmt(+pad)+' ns of extra margin at both ends of every range, '+fmt(a+b)+' of 180 matched pairs still rule out 3% error.';
}
function reset(){
 $('board').value='AB';$('method').value='range';$('tol').value=300;
 $('signalChoice').value='miss';$('pad').value=0;reload();margin();
}
async function start(){
 const [v,c,t]=await Promise.all([read('inputs/vectors.json',vectorsSHA),read('inputs/counters.json',countersSHA),read('summary/diagnostic.json',resultSHA)]);
 model=evidence(v,c);results=t;
 let n=0;
 for(const b of ['A','B','AB']) for(const m of ['range','median']){
     n+=check(prepare(model,b,m),results).ordered;
 }
 for(const s of ['a','b']){
   for(const r of model.rows)$(s).add(new Option(tag(r),r.id));
   $(s).onchange=drawPair;
 }
 $('tol').oninput=()=>drawResults();
 $('signalChoice').onchange=()=>drawResults();
 $('three').onclick=()=>{$('tol').value=300;drawResults();};
 $('board').onchange=reload;$('method').onchange=reload;
 $('worst').onclick=()=>select(current.worst);
 $('strongest').onclick=()=>select(current.span?.row);
 $('viewSpan').onclick=()=>{select(current.span?.row);location.hash='pair';$('a').focus({preventScroll:true});};
 $('matched').onclick=()=>select(bestShape);
 $('alias').onclick=()=>select(alias);
 $('reverse').onclick=()=>{const i=int('a');$('a').value=int('b');$('b').value=i;drawPair();};
 $('reset').onclick=reset;
 $('pad').oninput=margin;$('padZero').onclick=()=>{$('pad').value=0;margin();};
 reset();
 const rail=[...document.querySelectorAll('.rail a[href^="#"]')];
 const track=()=>{
   const active=rail.filter(a=>document.querySelector(a.hash).getBoundingClientRect().top<140).pop()||rail[0];
   for(const a of rail)if(a===active)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current');
 };
 window.addEventListener('scroll',track,{passive:true});track();
 $('verification').textContent='Browser verified all six targets and '+fmt(n)+' ordered comparisons.';
 $('status').textContent='';
}
start().catch(e=>{
 $('status').className='warning';$('status').textContent='Could not verify the interactive calculation. '+e.message+'. Use the offline package below.';
});
