import {minimal} from './solve.mjs'
const el=id=>document.getElementById(id)
const put=(id,str)=>{el(id).innerHTML=str}
const say=(id,str)=>{el(id).textContent=str}
const value=id=>el(id).value
const change=(id,fn,event='change')=>el(id).addEventListener(event,fn)
const formats={}
function fmt(n,max=3,min=0){
 const k=max*10+min
 return (formats[k]??=new Intl.NumberFormat('en-US',{maximumFractionDigits:max,minimumFractionDigits:min})).format(n)
}
const us=x=>fmt(x/1000,3,3)
const names={v_combine:'vLLM MoE sum',fi_swiglu:'FlashInfer SwiGLU',at_add:'ATen add',at_mul:'ATen multiply',at_gelu:'ATen GELU',at_tanhgelu:'ATen GELU (tanh)',at_silu:'ATen SiLU',at_sdpa:'ATen scaled dot-product attention',at_layernorm:'ATen layer normalization'}
function label(key){
 return names[key]||key.replace(/^v_/,'vLLM ').replace(/^at_/,'ATen ').replace(/^fi_/,'FlashInfer ').replaceAll('_',' ')
}
const titles=['First','Second','Third'],palette=['#76b8ff','#c4a8f8','#57d6bb']
function table(head,rows){
 return '<table><thead><tr>'+head.map(q=>'<th scope="col">'+q+'</th>').join('')+'</tr></thead><tbody>'+rows.map(row=>'<tr>'+row.map((q,i)=>!i?'<th scope="row">'+q+'</th>':'<td>'+q+'</td>').join('')+'</tr>').join('')+'</tbody></table>'
}
const wrap=t=>'<div class="scroll">'+t+'</div>'
function summary(id,pieces){
 put(id,pieces.map(([headline,sub],i)=>'<div'+(!i?' class="primaryresult"':'')+'><b>'+headline+'</b>'+sub+'</div>').join(''))
}

let data,ratio,pred,subset
const policy=['LRU','Tree pseudo-LRU','Static RRIP','Pseudo-random']
const ink=['#79bdff','#ffb469','#73deba','#cdacf8']
const ids=Array.from({length:23},(_,i)=>i)
const load=n=>fetch('./'+n+'.json').then(r=>{if(!r.ok)throw Error(n);return r.json()})
function prep(id){
 const [x,y]=data.moe.ops[id]
 if(!y)return 'No sweep'
 if(y>=1001)return 'Delay '+(y-1000)
 if(!x)return y+' MiB'
 return (x===y?'Repeat ':x<0?'Adjacent ':'Overlap ')+y+' MiB'
}
const tag=i=>'<span class="ix">'+i+'</span>'+prep(i)
function svg(h,text,body){
 return '<div class="plot"><svg role="img" aria-label="'+text+'" viewBox="0 0 800 '+h+'" xmlns="http://www.w3.org/2000/svg">'+body+'</svg></div>'
}
function caption(x,y,text,anchor='start',name=''){
 return '<text class="'+name+'" x="'+x+'" y="'+y+'" text-anchor="'+anchor+'">'+text+'</text>'
}
function line(x,y,a,b,stroke,width=1){
 return '<line x1="'+x+'" y1="'+y+'" x2="'+a+'" y2="'+b+'" stroke="'+stroke+'" stroke-linecap="round" stroke-width="'+width+'"/>'
}
function compare(){
 const m=+value('allowance')
 say('readMargin','±'+m+' ns')
 const x=n=>150+620*(n-14000)/30000
 let s='',ans=[]
 for(let k=15000;k<=44000;k+=5000){
  s+=line(x(k),27,x(k),248,'#303846')+caption(x(k),18,fmt(k),'middle')
 }
 s+=caption(6,18,'Cycles')
 for(let j=0;j<3;j++){
  const y=56+77*j
  s+=caption(5,y+12,'Call '+(j+1),'start','v')
  const ranges=[14,11].map((id,i)=>{
   const [a,mid,b]=data.moe.times[id][j]
   const l=(a-m)*1800/1000,h=(b+m)*2400/1000,py=y+i*22
   s+=caption(133,py+4,i?'320':'32 × 2','end')+
      line(x(l),py,x(h),py,i?ink[1]:ink[0],10)
   return [l,h]
  })
  const gap=Math.max(...ranges.map(q=>q[0]))-Math.min(...ranges.map(q=>q[1]))
  const amount=gap===0?'Touching':fmt(Math.abs(gap),1)+' cycles'
  ans.push([amount,'Call '+(j+1)+(gap>0?' · gap':gap<0?' · overlap':' · one shared endpoint')])
 }
 put('pairPlot','<div class="legend"><span class="col">32 MiB twice</span><span class="gold">320 MiB once</span><span>Permitted cycle counts</span></div>'+svg(260,'Allowed cycle ranges after the two preparations for three launches',s))
 summary('gaps',ans)
}
function groups(){
 put('groups','<div class="caption">One choice per group is highlighted. IDs match the proof source.</div><div class="groupChips">'+data.design.groups.map(g=>'<div>'+g.map(i=>'<span class="'+(data.design.chosen.includes(i)?'taken':'idle')+'">'+tag(i)+'</span>').join(' or ')+'</div>').join('')+'</div>')
}

function choose(list,clock){
 subset=new Set(list)
 if(clock)el('clock').value=clock
 run()
}
function run(){
 const wide=value('clock')==='wide'
 const selected=ids.filter(i=>subset.has(i))
 for(const b of el('options').children)b.setAttribute('aria-pressed',String(subset.has(+b.dataset.prep)))
 const {k,visits,cost,step,core}=minimal(data.moe,selected,wide)
 summary('minima',[[fmt(k),'Minimum states'],[fmt(core.length),'Pairwise conflicting positions'],[selected.length+' / 23','Preparations included']])
 if(!k){
  say('answer','Choose at least one preparation to constrain the machine.')
  el('solution').hidden=true
  return
 }
 el('solution').hidden=false
 const detail=k===core.length?'The pairwise conflict group reaches the minimum.':
    'A common successor requires '+(k-core.length)+' additional '+(k-core.length===1?'state.':'states.')
 const missing=data.design.groups.filter(g=>g.every(x=>!subset.has(x)))
 const why=wide?'With independent clocks the full set requires three states.':
   k===15?(selected.length===10?'This ten-preparation selection is as small as possible.':'The selection still forces the full fifteen states.'):
   missing.length?'This selection omits '+missing.length+' of the ten required groups.':
   'Every required group is represented, but this selection can still fit fewer than fifteen states.'
 say('answer',detail+' '+why)
 const id=s=>'<b class="col">S'+s+'</b>'
 const stepRows=cost.map((c,i)=>[id(i),fmt(c/1000),id(step[i])])
 const startRows=selected.map((x,i)=>[tag(x),...titles.map((_,j)=>{
    const z=3*i+j
    const r=data.moe.times[x][j]
    return id(visits[z])+(core.includes(z)?' *':'')+'<small>'+us(r[0])+'–'+us(r[2])+'</small>'
 })])
 put('paths','<p class="caption">Each row shows three state IDs and the recorded time ranges in µs before the ±32 ns expansion. An asterisk marks a member of the pairwise conflict group.</p>'+
   wrap(table(['Preparation','Call 1','Call 2','Call 3'],startRows))+
   '<p class="caption">One valid construction. The solver picks a permitted cycle cost, then uses the same transition after every visit. The names are local to this selection. Unobserved successors may point anywhere.</p>'+
   wrap(table(['State','Cost · cycles','Successor'],stepRows)))
}
function survey(){
 const sel=3+Number(value('caseType'))
 const q=value('searchOp').trim().toLowerCase().replaceAll(',','')
 const samples=data.cases.filter(([op,n])=>(op+' '+label(op)+' '+n).toLowerCase().includes(q))
 samples.sort((a,b)=>b[sel][0]-a[sel][0]||a[0].localeCompare(b[0])||a[1]-b[1])
 const counts=new Map()
 let future=0
 for(const x of samples){
  const t=x[sel]
  counts.set(t[0],(counts.get(t[0])||0)+1)
  if(t[2]>t[5])future++
 }
 const bars=[...counts].sort((a,b)=>a[0]-b[0])
 const high=Math.max(1,...counts.values())
 const dense=bars.length>18
 const h=dense?136:106,base=h+14,width=740/bars.length
 let graph=''
 for(const [i,[k,n]]of bars.entries()){
  const height=h*n/high,x=50+width*(i+.5),w=Math.min(75,width*.74)
  graph+='<rect x="'+(x-w/2)+'" y="'+(base-height)+'" width="'+w+'" height="'+height+'" fill="'+(k===1?'#668dad':'#57c3af')+'" rx="2"><title>'+k+' states · '+n+' inputs</title></rect>'
  if(!dense)graph+=caption(x,base-height-4,n,'middle','v')
  if(!dense||i%4===0||i===bars.length-1)graph+=caption(x,base+20,k,'middle')
 }
 if(bars.length)graph+=caption(12,base+40,'Minimum states per input  →')
 put('surveyBars',samples.length?svg(base+45,'Input count by minimum number of states',graph):'')
 say('found',fmt(samples.length)+(samples.length===1?' input':' inputs')+' · '+fmt(future)+(future===1?' needs':' need')+' more initial states when later calls count. All windows include ±32 ns.')
 const rows=samples.map(x=>{
   const t=x[sel]
   const cell=(j)=>t[2+j]===t[5+j]?t[2+j]:'<span>'+t[5+j]+' → </span><b class="pale">'+t[2+j]+'</b>'
   return [label(x[0]),fmt(x[1]),x[2],'<b class="col">'+t[0]+'</b>',...([0,1,2].map(cell))]
 })
 put('alltable',samples.length?table(['Operator','Rows','Preps','Joint','Call 1','Call 2','Call 3'],rows):'<p>Try another operator or row count.</p>')
}

const rule=i=>policy[i>>1]+(i%2?' · partial':' · whole')
function forecast(){
 const kernel=+value('kernel'),u=+value('unit'),t=+value('position')-1
 const r=pred[kernel],rows=policy.map((_,i)=>2*i+u)
 const avg=(k,j)=>r.sum4[k][j]/8128
 const fc=n=>fmt(n,3,3)
 say('readLaunch','Call '+(t+1))
 const x=t=>67+t*63,y=v=>238-39*(v-8)
 let s=''
 for(let i=8;i<=13;i++){
   s+=line(58,y(i),773,y(i),'#303846')+caption(49,y(i)+4,i,'end')
 }
 s+=caption(16,18,'µs')+caption(59,293,'Call number  →')
 for(let i=0;i<12;i++)s+=caption(x(i),262,i+1,'middle',i===t?'v':'')
 s+=line(x(t),29,x(t),238,'#95a4b980',2)
 const legend=policy.map((name,i)=>'<span style="color:'+ink[i]+'">● '+name+'</span>').join('')
 for(const [i,k] of rows.entries()){
  const points=r.sum4[k].map((v,j)=>x(j)+','+y(v/8128)).join(' ')
  s+='<polyline fill="none" stroke="'+ink[i]+'" stroke-width="2.4" points="'+points+'"/>'
  for(let j=0;j<12;j++)s+='<circle cx="'+x(j)+'" cy="'+y(avg(k,j))+'" r="'+(j===t?4:2.2)+'" stroke="'+ink[i]+'" stroke-width="1.5" fill="'+(j===t?'#0d1117':ink[i])+'"><title>'+policy[i]+' · '+(j+1)+' · '+fc(avg(k,j))+' µs</title></circle>'
 }
 put('curve','<div class="legend">'+legend+'</div>'+svg(303,'Mean predicted times in microseconds for twelve launches under four replacement policies',s))
 put('predList',wrap(table(['Policy','Call '+(t+1)+' · µs','Seed range · µs','Change from call 1 · µs'],rows.map((k,i)=>{
  const a=r.seeds[k].map(z=>z[t]/2032),change=avg(k,t)-avg(k,0)
  return ['<span style="color:'+ink[i]+'">'+policy[i]+'</span>',fc(avg(k,t)),fc(Math.min(...a))+'–'+fc(Math.max(...a)),(change>0?'+':'')+fc(change)]
 }))))
 put('predAll',wrap(table(['Rule · µs',...Array.from({length:12},(_,i)=>i+1)],r.sum4.map((z,i)=>[rule(i),...z.map(v=>fc(v/8128))]))))
}
function threshold(){
 const f=+value('freq'),{hi,lo}=ratio.Joint
 const ok=f*lo>=1800*hi
 const point=1800*hi/lo
 say('freqValue',fmt(f)+' MHz')
 const x=a=>37+(a-1800)*1.21
 const g=line(x(1800),34,x(point),34,'#6b85a3',9)+line(x(point),34,x(2400),34,'#4ab8a0',9)+
   line(x(point),15,x(point),56,'#eceff8',1.5)+caption(x(point),12,fmt(point,2)+' MHz','middle','v')+
   '<circle cx="'+x(f)+'" cy="34" r="7.5" stroke="#f3f6f7" stroke-width="2" fill="#16283f"/>'+
   caption(x(1800),62,'1,800','middle')+caption(x(2400),62,'2,400','middle')
 put('intersection','<p><b class="'+(ok?'pale':'gold')+'">'+(ok?'Yes. All eight can agree exactly.':'No. At least two must differ.')+'</b> The selected ratio is '+fmt(f/1800,6,6)+'. The threshold is about '+fmt(point,6)+' MHz when the minimum is 1,800 MHz.</p>'+svg(75,'Selected maximum frequency against the threshold',g))
}
function witness(){
 const {lo,hi,shift,shared}=ratio.Joint
 const scale=hi*4*1800
 for(let r=0;r<8;r++){
   const ticks=pred.flatMap(q=>q.sum4[r])
   if(!ticks.every((v,i)=>v*lo+shift[r]<=shared[i]&&shared[i]<=v*hi+shift[r]))throw Error('inconsistent forecast bounds')
 }
 put('joint','<p class="caption">One synthetic construction at the exact ratio. These times and offsets demonstrate ambiguity. The device has yet to run this test.</p>'+
    wrap(table(['Model','Common offset · µs'],shift.map((v,i)=>[rule(i),fmt(v/scale,5,5)])))+
    wrap(table(['Call','fmax · µs','addcmul · µs'],shared.slice(0,12).map((v,i)=>[i+1,fmt(v/scale,5,5),fmt(shared[12+i]/scale,5,5)]))))
}

async function init(){
 const [panel,clocks,p0,p1]=await Promise.all(['state','ratio','69df9f834739c46b','5c15092cac1861a9'].map(load))
 data=panel;ratio=clocks;pred=[p0,p1]
 if(data.cases.length!==791||data.moe.times.length!==23)throw Error('missing tables')
 for(const p of pred)for(let i=0;i<8;i++)for(let j=0;j<12;j++){
   const check=p.seeds[i].reduce((a,z)=>a+z[j],0)
   if(check!==p.sum4[i][j])throw Error('mean mismatch')
 }
 put('options',ids.map(i=>'<button type="button" data-prep="'+i+'">'+tag(i)+'</button>').join(''))
 for(const b of el('options').children)b.addEventListener('click',()=>{
   const k=+b.dataset.prep
   if(subset.has(k))subset.delete(k)
   else subset.add(k)
   run()
 })
 change('all',()=>choose(ids),'click')
 change('ten',()=>choose(data.design.chosen,'fixed'),'click')
 change('nine',()=>choose(data.design.chosen.slice(0,-1),'fixed'),'click')
 change('three',()=>choose([0,11,14],'wide'),'click')
 change('clock',run)
 change('allowance',compare,'input')
 change('caseType',survey)
 change('searchOp',survey,'input')
 change('kernel',forecast)
 change('unit',forecast)
 change('position',forecast,'input')
 change('freq',threshold,'input')
 for(const b of document.querySelectorAll('[data-ns]'))b.addEventListener('click',()=>{
   el('allowance').value=b.dataset.ns;compare()
 })
 for(const b of document.querySelectorAll('[data-f]'))b.addEventListener('click',()=>{
   el('freq').value=b.dataset.f;threshold()
 })
 compare();choose(ids);groups();survey();forecast();threshold();witness()
 say('status','')
}
init().catch(e=>{
 el('status').classList.add('error')
 say('status','A data file failed to load or verify. Reload the page or use the offline kits below.')
 console.error(e)
})
