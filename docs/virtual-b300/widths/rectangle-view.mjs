import {validate,method,times,bound} from './rectangle-engine.mjs'
const $=id=>document.getElementById('rc-'+id)
const fmt=n=>n.toLocaleString('en-US')
const us=x=>(x/1000).toFixed(3)
const pc=x=>x.toFixed(2)+'%'
const txt=(id,s)=>{$(id).textContent=s}
const label=r=>'K '+fmt(r.k)+' · N '+fmt(r.n)
const color={first:'#56cece',repeat:'#68aaff',pred0:'#f2b859',pred1:'#cba4ff'}
const line=(u,v,a,b,c,w=1)=>'<line x1="'+u+'" y1="'+v+'" x2="'+a+'" y2="'+b+'" stroke="'+c+'" stroke-width="'+w+'"/>'
const word=(x,y,t,align='middle')=>'<text x="'+x+'" y="'+y+'" text-anchor="'+align+'">'+t+'</text>'
async function show(){
 const req=await fetch(new URL('rectangle-results.json',import.meta.url))
 if(!req.ok)throw Error('HTTP '+req.status)
 const d=await req.json(),s=d.shapes,stats=validate(d)
 for(const id of ['board','device']){
   for(const board of Object.keys(stats))$(id).add(new Option('Board '+board,board))
   $(id).parentElement.hidden=Object.keys(stats).length===1
 }
 const active=()=>stats[$('board').value],data=()=>d.boards[$('board').value]
 for(const [k,v]of Object.entries(method))$('method').add(new Option(v,k))
 $('method').value='panel'
 const varying=()=>$('axis').value,other=()=>varying()==='n'?'k':'n'
 let index=107,ids=[]
 function options(){
   const k=other()
   const choices=[...new Set(s.map(r=>r[k]))].sort((a,b)=>a-b)
   $('fixed').replaceChildren(...choices.map(n=>new Option(k.toUpperCase()+' = '+fmt(n),n)))
   $('fixed').value=s[index][k]
   list()
 }
 function list(){
   const by=other(),a=varying(),fixed=+$('fixed').value
   ids=s.map((r,i)=>i).filter(i=>s[i][by]===fixed).sort((i,j)=>s[i][a]-s[j][a])
   if(!ids.includes(index))index=ids.find(i=>s[i][a]===s[index][a])??ids[0]
   $('slot').replaceChildren(...ids.map(i=>new Option(a.toUpperCase()+' = '+fmt(s[i][a])+(s[i].seen?' · control':''),i)))
   $('slot').value=index
   chart()
 }
 function chart(){
   const kind=$('method').value,arm=+$('pass').value,q=active().readings[arm]
   const a=varying(),target=s[index],yi=q[index],pre=times(target,kind)
   const num=s.map(r=>r[a]),domain=ids.map(i=>num[i])
   const low=domain[0],high=domain.at(-1),W=860,H=298,L=53,R=819,U=26,D=250
   const x=i=>L+(num[i]-low)/(high-low)*(R-L)
   let top=0
   for(const i of ids)top=Math.max(top,...times(s[i],kind),...(q[i]||[]).flat())
   top=Math.ceil((top+900)/5000)*5000
   const y=n=>D-(n/top)*(D-U)
   const axisText=a==='n'?'Output width N':'Reduction depth K'
   let b=word(L-9,13,'µs','end')+word((L+R)/2,H-3,axisText)
   for(let n=0;n<=top;n+=5000)b+=word(L-9,y(n)+4,n/1000,'end')+line(L,y(n),R,y(n),'#303943')
   const step=Math.max(1,Math.ceil((ids.length-1)/8))
   for(const [t,i] of ids.entries()){
      if(t%step===0||t===ids.length-1)b+=word(x(i),D+20,fmt(num[i]))
   }
   b+='<rect x="'+(x(index)-6)+'" y="'+U+'" width="12" height="'+(D-U)+'" fill="#ffffff12"/>'
   b+=line(x(index),U,x(index),D,'#b0bed4',1)
   function trace(keys,get,c,pred){
     let p=''
     for(const i of keys){
       const n=get(i)
       if(n==null){p+=' ';continue}
       p+=(!p||p.endsWith(' ')?'M':'L')+x(i).toFixed(2)+' '+y(n).toFixed(2)
     }
     if(p.trim())b+='<path d="'+p+'" fill="none" stroke="'+c+'" stroke-width="2" '+(pred?'stroke-dasharray="6 4"':'')+'/>'
     for(const i of keys){
       const n=get(i)
       if(n==null)continue
       const selected=index===i
       b+='<circle cx="'+x(i)+'" cy="'+y(n)+'" r="'+(selected?5:pred?2:2.8)+'" fill="'+c+'"'+(selected?' stroke="#f5f9ff" stroke-width="1.3"':'')+'/>'
     }
   }
   for(const [j,c]of [[0,color.first],[1,color.repeat]]){
     for(const i of ids)if(q[i])b+=line(x(i),y(q[i][j][0]),x(i),y(q[i][j][2]),c+'91',2)
     trace(ids,i=>q[i]?.[j][1],c,false)
   }
   const both=ids.some(i=>{const [a,b]=times(s[i],kind);return a!==b})
   trace(ids,i=>times(s[i],kind)[0],color.pred0,true)
   if(both)trace(ids,i=>times(s[i],kind)[1],color.pred1,true)
   txt('pred0',both?'Model · first':'Model · both')
   $('pred1').hidden=!both
   for(const [j,i]of ids.entries()){
     const left=j?(x(ids[j-1])+x(i))/2:L-6
     const right=j<ids.length-1?(x(i)+x(ids[j+1]))/2:R+6
     b+='<rect data-point="'+i+'" x="'+left+'" y="'+U+'" width="'+(right-left)+'" height="'+(D-U)+'" fill="transparent"><title>'+label(s[i])+(q[i]?' · '+q[i].map(z=>us(z[1])).join(' / ')+' µs':' · no run')+'</title></rect>'
   }
   $('plot').innerHTML='<svg viewBox="0 0 '+W+' '+H+'" role="img" aria-label="'+axisText+' against first and repeat duration in microseconds, '+method[kind]+' model">'+b+'</svg>'
   $('plot').querySelectorAll('[data-point]').forEach(p=>p.onclick=()=>{index=+p.dataset.point;$('slot').value=index;chart()})
   txt('name',label(target)+' · '+target.copies+' blocks · '+(target.seen?'control':'new shape'))
   $('readout').innerHTML=yi?['First call','Repeat'].map((v,t)=>{
      const [lo,m,hi]=yi[t],err=100*(pre[t]/m-1)
      return '<tr><th scope="row">'+v+'</th><td>'+us(m)+'</td><td>'+us(lo)+' – '+us(hi)+'</td><td>'+us(pre[t])+'</td><td class="'+(Math.abs(err)<=10?'green':'orange')+'">'+(err>0?'+':'')+pc(err)+'</td><td>'+fmt(target.flops)+'</td></tr>'
   }).join(''):'<tr><td colspan="6">Launch unavailable</td></tr>'
   txt('condition',ids.filter(i=>q[i]).length+' measured shapes · '+(both?'Two predictions for each shape.':'One prediction for both calls.')+' Line segments connect measured shapes only.')
   $('data').innerHTML=yi?data().y[arm][index].map((v,i)=>'<p><b>'+(i?'Repeat':'First call')+'</b> &nbsp; '+v.join(' · ')+'</p>').join(''):'No record.'
 }
 function summary(){
   $('methods').innerHTML=Object.entries(active().scores).map(([k,v])=>'<tr><th scope="row">'+method[k]+'</th><td>'+(k==='panel'?'Primary':k==='trace'?'Separate test':'Diagnostic')+'</td><td>'+pc(v.mape)+'</td><td>'+v.within+'</td><td>'+v.early+'</td><td>'+v.late+'</td></tr>').join('')
   txt('caption',active().fresh.length+' new shapes · '+4*active().fresh.length+' medians · '+fmt(data().verified)+' output values checked across the full experiment')
   const rows=[]
   for(const arm of [0,1])for(const a of ['k','n']){
      const v=data().paired[arm].byaxis[a].directions
      rows.push('<tr><th scope="row">'+a.toUpperCase()+' · '+(arm?'repeat':'first')+'</th><td>'+v.all+'</td><td>'+v.up+'</td><td>'+v.down+'</td><td>'+v.disjointUp+'</td><td>'+v.traceBoth+'</td><td>'+v.panelBoth+'</td></tr>')
   }
   $('directions').innerHTML=rows.join('')
 }
 function proof(){
   const shot=+$('arm').value,choice=$('comparison').value,filter=$('criterion').value
   const pair=choice==='equal'?[107,2]:[106,2]
   const val=bound(s,active(),...pair,shot)
   if(!val){txt('formula','');txt('floor','This pair is unavailable.');$('witness').replaceChildren();return}
   const {a,b,e}=val[filter]
   const [i,j]=pair,keys=[s[i],s[j]]
   const x=keys.map(v=>v.bytes.reduce((p,c)=>p+c))
   const row=(name,m,n)=>'<tr><th scope="row">'+name+'</th><td>'+m+'</td><td>'+n+'</td></tr>'
   $('witness').innerHTML=[
     row('K × N',...keys.map(q=>fmt(q.k)+' × '+fmt(q.n))),
     row('Blocks',...keys.map(q=>q.copies)),
     row('FLOPs',...keys.map(q=>fmt(q.flops))),
     row('Modeled bytes · all requests',...x.map(fmt)),
     row('Modeled warp instructions · all requests',...keys.map(q=>fmt(q.grants[2]))),
     row('On-chip model · one block',...keys.map(q=>us(q.clock[0])+' µs')),
     row('Board '+$('board').value+' · conservative pair','<b class="orange">'+us(a)+' µs</b>','<b class="teal">'+us(b)+' µs</b>')
   ].join('')
   txt('floor',e>0?'Error floor on one shape ≈ '+pc(100*e):'No positive error bound from this pair')
   txt('formula',e>0?'('+fmt(a)+' − '+fmt(b)+') / ('+fmt(a)+' + '+fmt(b)+') = '+pc(100*e):'The chosen observations do not establish a reversal.')
 }
 $('axis').onchange=options
 $('fixed').onchange=list
 $('slot').onchange=()=>{index=+$('slot').value;chart()}
 for(const k of ['method','pass'])$(k).onchange=chart
 for(const k of ['comparison','arm','criterion'])$(k).onchange=proof
 $('board').onchange=$('device').onchange=ev=>{$('board').value=$('device').value=ev.target.value;summary();chart();proof()}
 summary();proof();options()
 $('loaded').hidden=false
 txt('status','Checked the scores and summary counts for 645 predictions, 1,290 block replays and both passes on '+(stats.B?'two boards.':'board A.'))
 // The anchor can precede completion of the record fetch on a direct visit.
 if(['#total-work','#tiles','#replay'].includes(location.hash)){
   const target=document.getElementById(location.hash.slice(1))
   requestAnimationFrame(()=>{if(location.hash==='#'+target.id)target.scrollIntoView({block:'start'})})
 }
}
show().catch(e=>txt('status','The browser check stopped. '+e.message+'. Use the offline replay below.'))
