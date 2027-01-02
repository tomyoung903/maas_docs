import {prepare,closest,windowTest,sources,codes,ops,totals}from './metrics.mjs'
const $=i=>document.getElementById(i)
const integer=n=>n.toLocaleString('en-US')
const us=n=>(n*125/254000).toFixed(4)
const micros=n=>(n/1000).toFixed(3)
const pct=(n,d)=>d?(100*n/d).toFixed(1)+'%':'—'
const yes=(a,m)=>{if(!a)throw Error(m)}
const note=(k,v)=>'<span>'+k+' <b>'+v+'</b></span>'
const signed=n=>n>0?'+'+integer(n):n<0?'−'+integer(-n):'0'
const tone=v=>v>0?'teal':v<0?'orange':'muted'
const mark=n=>'<span class="'+tone(n)+'">'+signed(n)+'</span>'
const cell=(v,cls='')=>'<td class="'+cls+'">'+v+'</td>'
const head=a=>'<thead><tr>'+a.map(s=>'<th scope="col">'+s+'</th>').join('')+'</tr></thead>'
const bar=(v,d)=>'<span class="spark"><i style="width:'+100*v/d+'%"></i></span>'
const name=r=>ops[r.op]+' · '+integer(r.t)+' × '+integer(r.d)
const tag=r=>'#'+r.id+' · '+name(r)
const label=i=>['full cache','below threshold','no reuse'][i%3]
const which=(q)=>q.label+' · '+label(q.i)
const tick=n=>integer(n)+' tick'+(n===1?'':'s')
const links=(r,title)=>'<button data-id="'+r.id+'" class="word">'+title+'</button>'
const route=j=>j?'240 queues':'one queue'
const margins=(r,v)=>r.orders.filter(q=>q[v]>0).length
const cases={all:()=>true,first:r=>r.focus,other:r=>!r.focus,strict:r=>r.strict,shared:r=>r.shared,both:r=>r.both,
 weak:r=>r.weak,loss:r=>!r.safe,rest:r=>r.op!=='at_embedding',miss:r=>r.flags[2],gaps:r=>{
    const q=windowTest(r,2,3);return q.envelope&&!q.pass
 }}
const options=(el,items)=>el.replaceChildren(...items.map(([id,s])=>new Option(s,id)))
const goTo=(id)=>$(id).scrollIntoView({block:'start'})
let rows,byId,current,choice,active,unit='savings',job=null,index
import {digest} from './frames.mjs'
const hashes={'../inputs.json':'89e29bd94cb2d76565949b83d33f7b5ac41932bb512f425c65d63121ad793f7f',
'cross.json':'117da6ca18776327ce8974d78036bea15da2a0c4e1ce5f1c67467bfbbc390270',
'cover.json':'54728715cb2fc0416454aa37846d6da54bf88614da67f84b6361a63e01fbb2d6'}
const json=async path=>{
 const u=await fetch(path);yes(u.ok,path+' · HTTP '+u.status)
 const b=await u.arrayBuffer()
 yes(hashes[path]===await digest(b),'File integrity check failed for '+path)
 return JSON.parse(new TextDecoder().decode(b))
}
function link(){
 const href=new URL(location.href)
 href.search='';href.searchParams.set('case',current.id);href.searchParams.set('order',choice.label);href.hash='#margin'
 $('share').href=href.href
}
function choose(row,key){
 stop(false)
 current=row
 choice=row.orders.find(q=>q.label===key)??row.pick
 $('program').value=row.id
 $('order').value=choice.label
 const n=active.indexOf(row)
 $('prev').disabled=active.length<2
 $('next').disabled=active.length<2
 $('matches').textContent=integer(n+1)+' of '+integer(active.length)+' matching programs'
 $('identity').innerHTML='<div><b>'+tag(row)+'</b><span>'+integer(row.issues)+' grants · '+integer(row.cut)+' tags at the C0 threshold</span></div>'+
    '<div><b class="'+(row.strict?'teal':'muted')+'">'+margins(row,'worst')+' of 12</b><span>Win on four clocks</span></div>'+
    '<div><b>'+margins(row,'same')+' of 12</b><span>Win with variable delays</span></div>'
 link();matrix();runLabel();hardware()
}
function select(id,key){
 let op=$('op').value
 active=rows.filter(r=>cases[$('filter').value](r)&&(op==='all'||op===r.op))
 let msg=''
 if(!active.length){
   $('op').value='all';active=rows.filter(cases[$('filter').value])
   msg=' · No match for that operator. Showing every matching operator.'
 }
 options($('program'),active.map(r=>[r.id,tag(r)]))
 const row=active.find(r=>r.id===+id)??active[0]
 choose(row,key)
 $('matches').textContent+=msg
}
function resetCase(id,key){
 yes(byId.has(+id),'Unknown program')
 $('filter').value='all';$('op').value='all'
 select(id,key)
}
function matrix(){
 const r=current,m=choice,scale=unit==='ns'?us:integer
 const top=head(['Order',...codes,'Same route','Either route'])
 let body='<tbody><tr class="base"><th scope="row">Native '+(unit==='ns'?'(µs)':'(ticks)')+'</th>'+r.native.map(k=>cell(scale(k))).join('')+cell('—')+cell('—')+'</tr>'
 for(const x of r.orders){
   const u=x.i===m.i
   body+='<tr class="'+(u?'selected ':'')+(x.worst>0?'winner':'')+'"><th scope="row"><button data-order="'+x.i+'" aria-pressed="'+u+'" title="'+which(x)+'">'+x.label+'</button></th>'+
     x.fixed.map((d,j)=>cell(unit==='savings'?mark(d):scale(x.v[j]),tone(d))).join('')+
     cell(mark(x.same),'edge')+cell(mark(x.either))+'</tr>'
 }
 $('table').innerHTML=top+body+'</tbody>'
 const [a,b]=r.lower,x=m.v[1],y=m.v[3]
 const text=m.worst>0?'All four clocks save at least '+tick(m.worst)+'.':
      m.worst<0?'The largest loss is '+tick(-m.worst)+' on '+codes[m.fixed.indexOf(m.worst)]+'.':
      m.best>0?'At least one clock improves and the others never lose.':'Every clock ties.'
 const cap=m.i%3===0?1036288:m.i%3===1?r.cut-1:0
 $('explain').innerHTML='<h3>'+m.label+' uses '+integer(cap)+' source tags</h3><p>'+text+' The variable-delay test compares against all four full-capacity orders.</p>'+
   '<div class="arithmetic"><div><strong>Same route</strong><span>One queue &nbsp; '+integer(a)+' − '+integer(x)+' = '+mark(a-x)+'</span><span>240 queues &nbsp; '+integer(b)+' − '+integer(y)+' = '+mark(b-y)+'</span><b>Worst saving &nbsp; '+mark(m.same)+' ticks</b></div>'+
   '<div><strong>Either route</strong><span>Fastest reference &nbsp; '+integer(Math.min(a,b))+'</span><span>Slowest candidate &nbsp; '+integer(Math.max(x,y))+'</span><b>Worst saving &nbsp; '+mark(m.either)+' ticks</b></div></div>'
}
function goal(){
 const i=$('route').value==='C'?0:2,f=+$('fraction').value
 const a=choice.v[i],b=choice.v[i+1]
 $('goal').textContent=f+'% · '+tick(a+Math.round(f*(b-a)/100))
}
function runLabel(){
 $('runLabel').textContent=tag(current)+' / '+choice.label
 $('memory').textContent=integer(current.issues*5)+' grants across five passes.'
 $('status').textContent='Run locally on CPU. Large programs can take minutes and use over 1 GB of memory.'
 $('output').replaceChildren()
 goal()
}
function stop(say=true){
 if(job){job.terminate();job=null}
 $('simulate').disabled=$('construct').disabled=false
 $('stop').disabled=true;$('progress').hidden=true
 if(say)$('status').textContent='Stopped. No further processing is running for this replay.'
}
function finished(models,r,m){
 let s=head(['Clock','Ticks','Time (µs)','Ready hits','Pending hits','Read misses','Writes','Busiest queue¹'])+'<tbody>'
 for(const [j,c] of codes.entries()){
   const a=models[m.label+c]
   yes(a&&a.ticks===m.v[j]&&a.issues===r.issues,'Replay discrepancy '+c)
   s+='<tr><th scope="row">'+c+'</th>'+cell(integer(a.ticks))+cell(us(a.ticks))+[a.ready,a.pending,a.miss,a.writes,a.peak].map(n=>cell(integer(n))).join('')+'</tr>'
 }
 $('output').innerHTML='<div class="scroll"><table aria-label="Recomputed times and queues">'+s+'</tbody></table></div><p class="muted">¹ Total sectors processed on the busiest queue. Source time before the cache reset was '+tick(models[m.label].ticks)+'.</p>'
 return 'All four recomputed clocks match.'
}
function constructed(w,r,m){
 const i=w.route==='C'?0:2,p=w.proof
 yes(w.lo.ticks===m.v[i]&&w.hi.ticks===m.v[i+1]&&p.ticks===w.goal,'Construction discrepancy')
 const rest=r.issues-p.full-(p.partial?1:0)
 $('output').innerHTML='<div class="note"><strong>'+tick(w.goal)+' reached on '+route(i)+'.</strong> The endpoints are '+integer(w.lo.ticks)+' and '+integer(w.hi.ticks)+' ticks. The first '+integer(p.full)+' grants use both upper floors. '+
   (p.partial?'The next grant uses '+Math.min(p.partial,294)+' ticks on hits and '+p.partial+' on misses. ':'')+integer(rest)+' grants use zero floors. Only reads depend on those floors.</div>'
 return 'Verified the target and both endpoints in '+w.count+' passes after recording the order.'
}
async function launch(build){
 stop(false);$('output').replaceChildren()
 const r=current,m=choice,route=build?$('route').value:null,percent=+$('fraction').value
 const started=performance.now()
 $('simulate').disabled=$('construct').disabled=true
 $('stop').disabled=false
 $('progress').hidden=false;$('progress').removeAttribute('value')
 $('status').textContent='Checking the packed input…'
 let w
 try{w=new Worker(new URL('./worker.mjs',import.meta.url),{type:'module'})}
 catch(e){stop(false);$('status').textContent='Browser worker unavailable. Try the offline package. '+e.message;return}
 job=w
 function failure(error){
    if(w!==job)return
    stop(false);$('status').textContent='Replay failed. '+error+' Try the offline package for the same input.'
 }
 w.onerror=e=>failure(e.message||'The worker stopped.')
 w.onmessage=e=>{
   if(job!==w)return
   try{
     const {note:n,models,witness,error}=e.data
     if(error)throw Error(error)
     if(n){
       if(n.phase==='record'){
         $('progress').value=100*n.done/n.total
         $('status').textContent='Recording '+m.label+' · '+integer(n.done)+' of '+integer(n.total)+' grants'
       }else if(n.phase==='model'){
         const j=n.name===m.label?0:codes.indexOf(n.name.slice(-2))+1
         $('progress').value=100*(n.wi+j/5)/n.total
         $('status').textContent=(j?'Replaying '+codes[j-1]:'Recording '+m.label)+' · Wave '+(n.wi+1)+' of '+n.total
       }else{
         $('progress').removeAttribute('value')
         $('status').textContent='Constructing the target · Pass '+n.pass+' reached '+tick(n.ticks)
       }
       return
     }
     const answer=models?finished(models,r,m):constructed(witness,r,m)
     stop(false);$('status').textContent=answer+' Browser runtime '+((performance.now()-started)/1000).toFixed(2)+' s.'
   }catch(e){failure(e.message)}
 }
 try{
   if(!index)index=await json('../inputs.json')
   if(job===w)w.postMessage({frame:index.frames[r.id],cut:r.cut,source:m.label,route,percent})
 }catch(e){failure(e.message)}
}
function change(i){
 if(i===choice.i)return
 stop(false);choice=current.orders[i];$('order').value=choice.label
 link();matrix();runLabel();hardware()
}
function diagram(r,q){
 // Axis bounds include the reference band and every model interval.
 const w=866,h=402,l=82,rt=824,first=49,step=27
 const entireLeft=Math.min(r.min,q.lo),entireRight=Math.max(r.max,q.hi)
 const scale=Math.max(q.hi-q.lo,Math.ceil(q.lo/100),4)
 const near=$('zoom').checked
 const low=near?Math.max(entireLeft,q.lo-scale*2):entireLeft
 const high=near?Math.min(entireRight,q.hi+scale*2):entireRight
 const width=Math.max(1,high-low)
 $('chartnote').textContent=low>entireLeft||high<entireRight?'The view is centered on the accepted timing range. Arrows indicate intervals extending beyond the axis.':'The axis contains all reachable times and the accepted range.'
 const x=n=>l+(rt-l)*(n-low)/width
 const axis=n=>'<text x="'+x(n)+'" y="21" text-anchor="middle">'+integer(n)+'</text>'
 const stroke=(a,b,row,c)=>{
   const under=a<low,over=b>high
   const arrow=(k,d)=>'<path class="'+c+' tip" d="M'+(k-5*d)+' '+(row-2.4)+' L'+k+' '+row+' l'+(-5*d)+' 2.4"/>'
   return (under?arrow(l-5,-1):'')+(over?arrow(rt+5,1):'')+
     (a<=high&&b>=low?'<line x1="'+x(Math.max(low,a))+'" x2="'+x(Math.min(high,b))+'" y1="'+row+'" y2="'+row+'" class="'+c+'"/>':'')
 }
 let s='<svg role="img" aria-label="Reachable model ticks for each of 12 orders and the accepted hardware interval" viewBox="0 0 '+w+' '+h+'">'
 s+='<text x="6" y="21">Ticks</text>'
 for(let t=0;t<=4;t++){
    const p=low+Math.round(width*t/4)
    s+=axis(p)+'<line class="gridline" x1="'+x(p)+'" x2="'+x(p)+'" y1="30" y2="363"/>'
 }
 const left=Math.max(l,x(q.lo)),right=Math.min(rt,x(q.hi))
 if(q.hi>=q.lo)s+='<rect class="hwband" x="'+left+'" y="30" width="'+Math.max(1,right-left)+'" height="332"/>'
 for(const v of r.orders){
   const y=first+v.i*step
   if(v.i===choice.i)s+='<rect class="focusrow" x="0" y="'+(y-13)+'" width="861" height="26" rx="4"/>'
   s+='<text class="'+(v.i===choice.i?'active':'')+'" x="8" y="'+(y+5)+'">'+v.label+'</text>'
   s+=stroke(v.v[0],v.v[1],y-4,'route1')+stroke(v.v[2],v.v[3],y+4,'route2')
   if(q.choices.slice(v.i*2,v.i*2+2).some(a=>a.pass))s+='<text x="843" y="'+(y+5)+'" class="check">✓</text>'
 }
 s+='<text x="8" y="389">Union</text>'
 for(const d of r.segments)s+=stroke(d.lo,d.hi,384,'joined')
 $('graphic').innerHTML=s+'</svg>'
}
function hardware(){
 const mode=+$('reference').value,pc=+$('limit').value,r=current,q=closest(r,mode,pc)
 $('tol').textContent=pc+'%'
 const tests=rows.map(v=>windowTest(v,mode,pc))
 const misses=tests.filter(t=>!t.pass).length,gaps=tests.filter(t=>!t.pass&&t.envelope).length
 $('population').innerHTML=note('Must miss',integer(misses)+' / 1,520')+note('Share',pct(misses,1520))+note('Inside gaps',integer(gaps))+note('Outside full span',integer(misses-gaps))
 $('hwCase').textContent=tag(r)
 diagram(r,q)
 const reach=q.lo<=q.hi?integer(q.lo)+' to '+tick(q.hi):'no integer tick'
 const message=q.pass?'At least one order can reach the accepted interval.':q.envelope?'The target falls between reachable intervals.':'No order can reach the accepted interval.'
 const s=q.best,how=s.error<1e-13?'0%':s.error<0.0001?'under 0.01%':(100*s.error).toFixed(3)+'%'
 $('hwText').innerHTML='<p><strong class="'+(q.pass?'teal':'orange')+'">'+message+'</strong> The B300 median is '+micros(r.y)+' µs over '+r.n+' samples, ranging from '+micros(r.lo)+' to '+micros(r.hi)+' µs. This test accepts '+reach+'.</p>'+
   '<p>The closest achievable time is <strong>'+us(s.z)+' µs</strong> ('+tick(s.z)+') with '+s.order+' and '+route(s.j)+'. Its smallest relative error is '+how+'.</p>'+
   '<p class="muted">A check marks an order that can pass on at least one route. The bottom line combines the exact intervals. Isolated ticks appear as dots. Close intervals can look continuous at this scale.</p>'
 $('intervals').innerHTML=head(['Order','One queue','240 queues','Any match'])+'<tbody>'+r.orders.map((o,i)=>{
   const [a,b]=q.choices.slice(2*i,2*i+2)
   return '<tr><th scope="row">'+o.label+'</th>'+[a,b].map(t=>cell(integer(t.lo)+' – '+integer(t.hi),t.pass?'teal':'')).join('')+cell(a.pass||b.pass?'Yes':'No')+'</tr>'
 }).join('')+'</tbody>'
}
function cohort(){
 const f=$('cohort').value,kind=$('outcome').value
 const chosen=rows.filter(cases[f]??(x=>x.op===f)),u=totals(chosen)
 $('total').innerHTML=note('Programs',integer(u.n))+note('Strict wins',u.strict)+note('Some gain, no losses',u.weak)+note('No losses, including ties',u.safe)+note('Any gain',u.any)
 const format=out=>kind==='summary'?out.map((v,j)=>'<span class="'+['teal','muted','orange'][j]+'">'+integer(v)+'</span>').join(' / '):integer(out[+kind])
 $('results').innerHTML=head(['Order',...codes,'All four'])+'<tbody>'+u.orders.map(a=>'<tr><th scope="row">'+a.label+'</th>'+a.fixed.map(x=>cell(format(x))).join('')+cell(a.strict,'strong')+'</tr>').join('')+'</tbody>'
}
function extra(){
 $('operators').innerHTML=head(['Operator','Programs','Strict wins','Share','Same route','Either','Must miss¹'])+'<tbody>'+
   Object.entries(ops).map(([key,title])=>{
    const group=rows.filter(y=>y.op===key),v=totals(group)
    return '<tr><th scope="row">'+title+'</th>'+cell(v.n)+cell(v.strict)+cell(bar(v.strict,v.n)+' '+pct(v.strict,v.n))+cell(v.shared)+cell(v.both)+cell(group.filter(x=>x.flags[2]).length)+'</tr>'
   }).join('')+'</tbody><tfoot><tr><td colspan="7">¹ At 3% with ±32 ns padding.</td></tr></tfoot>'
 $('robust').innerHTML=rows.filter(r=>r.shared).map(r=>'<tr><th scope="row">'+links(r,tag(r))+'</th>'+cell(r.pick.label)+cell(mark(r.match.same)+' ticks')+cell(r.both?mark(r.switching.either)+' ticks':'No strict win')+'</tr>').join('')
}
async function init(){
 const [data,cover]=await Promise.all([json('cross.json'),json('cover.json')])
 rows=prepare(data,cover)
 byId=new Map(rows.map(r=>[r.id,r]))
 options($('order'),sources.map((x,i)=>[x,x+' · '+label(i)]))
 for(const [key,text]of Object.entries(ops))$('op').add(new Option(text,key))
 $('filter').onchange=$('op').onchange=()=>select(current.id)
 $('prev').onclick=()=>choose(active[(active.indexOf(current)+active.length-1)%active.length])
 $('next').onclick=()=>choose(active[(active.indexOf(current)+1)%active.length])
 $('program').onchange=e=>choose(byId.get(+e.target.value))
 $('order').onchange=e=>change(sources.indexOf(e.target.value))
 document.addEventListener('click',e=>{
   const el=e.target.closest('button')
   if(!el)return
   if(el.dataset.id){
      resetCase(el.dataset.id)
      if(el.closest('#hardware'))goTo('hardware')
      if(el.closest('#method'))goTo('margin')
      if(el.closest('#advanced'))goTo('run')
   }
   if(el.dataset.order!==undefined){
      change(+el.dataset.order)
      $('table').querySelector('[aria-pressed=true]').focus({preventScroll:true})
   }
   if(el.dataset.unit){
      unit=el.dataset.unit
      for(const btn of $('units').children)btn.setAttribute('aria-pressed',btn===el)
      matrix()
   }
 })
 $('simulate').onclick=()=>launch(false)
 $('construct').onclick=()=>launch(true)
 $('stop').onclick=()=>stop()
 $('route').onchange=$('fraction').oninput=()=>{
    if(job){stop(false);runLabel()}
    goal()
 }
 $('zoom').onchange=$('reference').onchange=$('limit').oninput=hardware
 $('reset').onclick=()=>{$('reference').value=2;$('limit').value=3;hardware()}
 $('cohort').onchange=$('outcome').onchange=cohort
 const query=new URLSearchParams(location.search)
 const id=+query.get('case')
 resetCase(byId.has(id)?id:6,query.get('order'))
 cohort();extra()
 const anchors=[...document.querySelectorAll('.rail a[href^="#"]')]
 function section(){
   const active=anchors.filter(a=>$(a.hash.slice(1)).getBoundingClientRect().top<90).at(-1)??anchors[0]
   for(const a of anchors){
     if(a===active)a.setAttribute('aria-current','location')
     else a.removeAttribute('aria-current')
   }
 }
 addEventListener('scroll',section,{passive:true})
 const frag=location.hash.slice(1)
 if(anchors.some(a=>a.hash.slice(1)===frag))goTo(frag)
 section()
}
init().catch(e=>{$('error').textContent='Could not load the comparison. '+e.message;$('error').hidden=false;console.error(e)})
