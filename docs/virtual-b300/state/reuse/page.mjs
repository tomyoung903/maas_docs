import {audit,replayRecords} from './audit.mjs'
import {verifyFrontier,inspect,interval,capacity} from './frontier.mjs'
import {agreement} from './agreement.mjs'
import {modes} from './bridge.mjs'
import {ok} from './decode.mjs'
const $=id=>document.getElementById(id)
const value=k=>$(k).value,integer=k=>Number(value(k))
const set=(k,v)=>$(k).textContent=v,html=(k,v)=>$(k).innerHTML=v
const on=(k,type,f)=>$(k).addEventListener(type,f)
const fmt=n=>n.toLocaleString('en-US',{maximumFractionDigits:4})
const us=n=>(n/1000).toFixed(3),mb=n=>(n/1e6).toFixed(3)
const pct=n=>n.toFixed(2)+'%'
const signed=n=>(n<0?'−':n?'+' :'')+us(Math.abs(n))
const options=(k,a)=>html(k,a.map(([v,s])=>'<option value="'+v+'">'+s+'</option>').join(''))
const stat=(k,v)=>'<span>'+k+' <b>'+v+'</b></span>'
const metric=(k,v,detail,cls='')=>'<div><span>'+k+'</span><b class="'+cls+'">'+v+'</b><small>'+detail+'</small></div>'
const table=(head,body)=>'<div class="scroll"><table><thead><tr>'+head.map(x=>'<th>'+x+'</th>').join('')+'</tr></thead><tbody>'+body+'</tbody></table></div>'
const tr=(items,a='')=>'<tr '+a+'>'+items.map(x=>'<td>'+x+'</td>').join('')+'</tr>'
const label=(v,t)=>v+' · '+t
const ticks=Array.from({length:23},(_,i)=>i)
const names=['No sweep',...[16,32,40,48,56,64,72,88,104,144,320].map(i=>i+' MiB'), 'Delay 32k cycles','Delay 100k cycles',
  ...[32,48,64].flatMap(n=>['same','disjoint','half overlap'].map(p=>'2 × '+n+' MiB · '+p))]
const tags=['Ref',16,32,40,48,56,64,72,88,104,144,320,'32k','100k',...[32,48,64].flatMap(n=>['S','D','H'].map(t=>n+t))]
const titles={R1A:'Full · allocate',R1D:'Reduced · allocate',R1N:'Full · bypass',R1M:'Reduced · bypass',
  R0A:'No read floor',C1A:'One queue',C1D:'One queue · reduced',C0A:'One queue · no floor',
  union:'Original · distinct tags',copies:'Original · half replicated',hot:'Always hot',cold:'Always cold',
  local:'Issue only',stream:'Service only',last:'Final sweep only',reads:'Read tags only',volume:'Sum of bytes',
  both:'Add L2 service',defer:'Defer stores'}
const method=k=>modes.includes(k)?label(k,titles[k]):titles[k]
const modeOptions=modes.map(m=>[m,method(m)])
const get=async file=>{const r=await fetch(new URL(file+'.json',import.meta.url));ok(r.ok,file+' HTTP '+r.status);return r.json()}
const line=(x,y,X,Y,c,w=1,attr='')=>'<line x1="'+x+'" y1="'+y+'" x2="'+X+'" y2="'+Y+'" stroke="'+c+'" stroke-width="'+w+'" '+attr+'/>'
const text=(x,y,s,anchor='end',fill='var(--muted)')=>'<text x="'+x+'" y="'+y+'" text-anchor="'+anchor+'" fill="'+fill+'">'+s+'</text>'
const dot=(x,y,r,c)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'" stroke="var(--panel)" stroke-width="1.2"/>'
const path=(pts,c,w=2,extra='')=>'<polyline points="'+pts.map(pt=>pt.join(',')).join(' ')+'" stroke="'+c+'" fill="none" stroke-width="'+w+'" stroke-linejoin="round" '+extra+'/>'
const svg=(w,h,alt,body)=>'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+w+' '+h+'" role="img" aria-label="'+alt+'">'+body+'</svg>'
const colors={old:'var(--orange)',now:'var(--blue)',chip:'var(--teal)',grid:'var(--line)'}
let study,trial,frontier,sim,active=false,proofWidth=0
const current=()=>study.rows.find(x=>x.t===integer('size'))
const H=i=>'H'+String(i).padStart(2,'0')
function graph(){
  const r=current(),j=integer('condition'),mode=value('rule'),change=value('scale')==='change'
  const old=$('old').checked
  const ids=j<12?ticks.slice(0,12):j<14?[0,12,13]:[0,...ticks.slice(14)]
  const transform=(a,i)=>a[i]-(change?a[0]:0)
  const data=ids.map(i=>{
    const [l,m,h]=r.actual[i],base=change?r.actual[0][1]:0
    return {i,l:!i&&change?0:l-base,h:!i&&change?0:h-base,chip:m-base,now:transform(r.ns[mode],i),old:transform(r.ns.union,i)}
  })
  const w=Math.max(324,$('plot').clientWidth),h=w<470?205:246
  const left=50,pad=9,bottom=h-11
  const values=data.flatMap(d=>[d.l,d.h,d.now,...(old?[d.old]:[])])
  const start=Math.min(...values),end=Math.max(...values),span=end-start||250
  const lo=change?Math.min(0,start-span*.1):Math.max(0,start-span*.09),hi=end+span*.1
  const y=v=>bottom-(v-lo)*(bottom-12)/(hi-lo)
  const band=(w-left-pad)/data.length,x=i=>left+(i+.5)*band
  let content=''
  for(let k=0;k<=4;k++){
    const n=lo+(hi-lo)*k/4
    content+=line(left,y(n),w-pad,y(n),colors.grid)+text(left-7,y(n)+4,(n/1000).toFixed((hi-lo)<8000?2:1))
  }
  const focus=x(ids.indexOf(j))
  content+=line(focus,8,focus,bottom,'var(--fg)',1,'opacity=".48" stroke-dasharray="3,4"')
  for(const [i,d]of data.entries()){
    const m=x(i),c=colors.chip
    content+=line(m,y(d.l),m,y(d.h),c,1.5)+line(m-3,y(d.l),m+3,y(d.l),c)+line(m-3,y(d.h),m+3,y(d.h),c)
  }
  for(const key of (old?['old','now','chip']:['now','chip'])){
    const col=colors[key]
    content+=path(data.map((d,i)=>[x(i),y(d[key])]),col,2,key==='old'?'stroke-dasharray="6,4"':'')
    data.forEach((d,i)=>{content+=dot(x(i),y(d[key]),d.i===j?5:3.2,col)})
  }
  for(const [i,d]of data.entries())content+='<rect data-index="'+d.i+'" x="'+(x(i)-band/2)+'" y="0" width="'+band+'" height="'+h+'" fill="transparent" style="cursor:pointer"><title>'+names[d.i]+' · B300 '+us(d.chip)+' µs · '+mode+' '+us(d.now)+' µs</title></rect>'
  html('plot',svg(w,h,'Timing by history, in microseconds. Select a point with the buttons below.',content))
  $('points').style.setProperty('--n',ids.length)
  html('points',ids.map(i=>'<button data-index="'+i+'" aria-label="'+names[i]+'" aria-pressed="'+(j===i)+'">'+tags[i]+'</button>').join(''))
  set('caption',(change?'Change in µs from each no-sweep value. Whiskers hold the reference median fixed. ':'Duration in µs. Whiskers span all retained measurements. ')+(j<12?'Sweep sizes in MiB are equally spaced here for readability.':j<14?'Delay-only controls touch no scratch arrays.':'Two equal sweeps. S means same addresses, D means disjoint, H means half overlap.'))
}
function traffic(r,m,j){
  const t=r.t,z=r.detail[m],v=z.arms[z.route[j]]
  const total=2560*t
  const bar=(label,values)=>{
    const a=values.map(([x,c])=>'<i style="background:var(--'+c+');width:'+100*x/total+'%" title="'+fmt(x)+' sectors"></i>').join('')
    const n=values.reduce((b,x)=>b+x[0],0)
    return '<div class="barrow"><span>'+label+'</span><div class="barbox">'+a+'</div><b>'+mb(32*n)+' MB</b></div>'
  }
  set('trafficHeading',fmt(t)+' rows · '+names[j]+' · '+m)
  html('bytes',bar('All read requests',[[total,'blue']])+bar('Distinct input bytes',[[z.cold.miss,'blue']])+
    bar('Timed read requests',[[v.miss,'blue'],[v.pending,'purple'],[v.ready,'teal']])+bar('Timed HBM reads',[[v.miss,'blue']]))
  html('trafficStats',stat('Misses',fmt(v.miss))+stat('Pending',fmt(v.pending))+stat('Ready',fmt(v.ready))+
       stat('Stores',mb(v.writes*32)+' MB')+stat('HBM total',mb(v.sectors*32)+' MB'))
  set('trafficNote','Each count refers to 32-byte sectors. Requests total '+fmt(total)+' sectors, even when several touch the same bytes. This policy sees '+fmt(v.span)+' distinct target tags and inserts up to '+fmt(z.pressure[j])+' scratch tags in a cache with '+fmt(v.cap)+' slots. '+(v.span+z.pressure[j]<=v.cap?'The combined footprint fits.':'The combined footprint exceeds capacity.')+' MB uses decimal units.')
}
function compare(){
  const r=current(),j=integer('condition'),m=value('rule')
  const p=r.ns[m],a=r.actual,b=r.ns.union
  const dy=a[j][1]-a[0][1],dp=p[j]-p[0],old=b[j]-b[0]
  const detail=(v,d)=>us(v)+' µs at baseline · '+signed(d)+' µs'
  html('summary',metric('B300 median',us(a[j][1])+' µs',detail(a[0][1],dy),'teal')+
    metric(m+' · simulated',us(p[j])+' µs',detail(p[0],dp),'blue')+
    metric('Original · simulated',us(b[j])+' µs',detail(b[0],old),'orange'))
  set('method',m+' · sector replay')
  graph()
  const [lo,mid,hi]=a[j],r0=us(lo)+'–'+us(hi)+' µs'
  const rank=Math.abs(dp-dy),gap=Math.abs(old-dy)
  const note=j===0?'This is the reference for every change at this size.':
    'The sector model missed the change by <b>'+us(rank)+' µs</b>. The original rule missed by <b>'+us(gap)+' µs</b>.'
  html('annotation','<b>'+fmt(r.t)+' rows · '+names[j]+'</b> &nbsp; The measured range was '+r0+'. '+note)
  const keep=replayRecords(r,trial[r.key])
  html('rounds','<p>Selected history · '+names[j]+' · each time in µs</p>'+keep.map((v,i)=>'<span title="Round '+(i+1)+'">'+us(v[j][4])+'</span>').join(''))
  html('samples',a.map(([x,y,z],i)=>tr(['<button data-index="'+i+'">'+H(i)+' · '+names[i]+'</button>',us(y),us(x)+'–'+us(z),signed(y-a[0][1]),signed(r.paired[i][1]),us(p[i]),us(b[i])],j===i?'class="focus"':'')).join(''))
  traffic(r,m,j)
}
function setCase(t,j,m='R1A'){
  $('size').value=t;$('condition').value=j;$('rule').value=m
  compare()
}
function choose(event){
  const b=event.target.closest('[data-index]')
  if(!b)return
  const i=Number(b.dataset.index)
  $('condition').value=i
  compare()
  if(event.detail===0&&event.currentTarget.id==='points')$('points').querySelector('[data-index="'+i+'"]')?.focus({preventScroll:true})
}
async function copy(){
  const u=new URL(location.href)
  u.search=''
  for(const k of ['size','condition','rule','scale'])u.searchParams.set(k,value(k))
  u.searchParams.set('old',$('old').checked?'1':'0')
  u.hash='compare'
  try{await navigator.clipboard.writeText(u.href);set('share','Copied')}
  catch{history.replaceState(null,'',u);set('share','Link in address bar')}
  setTimeout(()=>set('share','Copy link'),2600)
}
function scores(){
  const subset=value('subset'),all=subset==='all'
  const a=all?study.total:study.sizes[subset],z=a.methods
  let list=['R1A','union','hot','cold','copies',...modes.slice(1)]
  if($('extra').checked)list.push('local','stream','last','reads','volume','both','defer')
  const key=value('rank')
  if(key!=='given')list.sort((a,b)=>(z[a][key]-z[b][key])*(key==='within'?-1:1))
  const limit=Math.max(...list.map(k=>z[k].delta))||1
  const p=z.R1A
  html('counts',stat('Durations',p.n)+stat('Changes',p.k)+stat('R1A beat zero',p.better)+stat('Tied',p.k-p.better-p.worse)+stat('Lost',p.worse))
  const bar=(k,v)=>'<div class="amount"><i style="width:'+100*v.delta/limit+'%;background:var(--'+(k==='R1A'?'teal':modes.includes(k)?'blue':'orange')+')"></i><b>'+us(v.delta/v.k)+'</b></div>'
  html('scoresTable',list.map(k=>{
    const v=z[k]
    return tr([method(k),bar(k,v),us(v.paired/v.k),pct(v.mape),signed(v.bias/v.n),v.within+' / '+v.n],k==='R1A'?'data-primary':'')
  }).join(''))
  const shift=(k)=>z[k].delta/p.k
  const describe=(k,name)=>{
    const gain=shift(k)-shift('R1A')
    return gain?' <b>'+us(Math.abs(gain))+' µs '+(gain>0?'lower':'higher')+'</b> than '+name:' equal to '+name
  }
  html('scoreNote','R1A’s change error is'+describe('union','the original distinct-tag rule')+' and'+describe('hot','a prediction of no change')+'. Both constant rules have the same change score.')
  const k=value('baseline'),v=a.vs[k]
  const one=(label,key)=>metric(label,signed(v[key]/p.k)+' µs',key==='gain'?'At recorded medians':'Over observed ranges',v[key]>=0?'teal':'orange')
  html('interval',one('Minimum gain','min')+one('Median-based gain','gain')+one('Maximum gain','max'))
  set('gain','Positive means less error for R1A. Both methods use the same actual times and share one no-sweep baseline across all 22 changes for each size. Each actual time may be any integer nanosecond in its observed range. '+
    (v.min>0?'Every permitted choice favors R1A.':v.max<0?'Every permitted choice favors '+method(k)+'.':v.min===v.max?'Both rules tie throughout.':'The intervals allow a tie or a reversal.'))
}
function capacityPlot(series,c,u){
  const w=Math.max(314,$('frontier').clientWidth),h=203
  const left=45,right=w-28,y0=h-32
  const X=n=>left+(right-left)*n/1036288,Y=p=>y0-(y0-14)*p/.2
  let s=''
  for(const p of [0,3,5,10,15,20]){
    const y=Y(p/100),stroke=p===3?colors.old:colors.grid
    s+=line(left,y,right,y,stroke,1,p===3?'stroke-dasharray="4,3"':'')+text(left-7,y+4,p+'%','end',p===3?colors.old:'var(--muted)')
  }
  for(const k of (w<480?[0,48,96,126.5]:[0,16,32,48,64,80,96,112,126.5])){
    const x=X(k*8192)
    s+=line(x,y0,x,y0+4,colors.grid)+text(x,y0+19,String(k),'middle')
  }
  const pts=[]
  for(const q of series){
    if(q.minTags>1036288)break
    const a=X(q.minTags),b=X(Math.min(1036288,(q.lastTags??Infinity)+1)),y=Y(q.p/q.q)
    pts.push([a,y],[b,y])
    s+='<rect x="'+a+'" y="'+y+'" width="'+(b-a)+'" height="'+(y0-y)+'" fill="var(--teal)" opacity=".09"/>'
  }
  s+=path(pts,colors.chip,2.4)+line(X(c),8,X(c),y0,'var(--fg)',1,'stroke-dasharray="3,4"')+dot(X(c),Y(u.p/u.q),5,'var(--fg)')
  html('frontier',svg(w,h,'Minimum worst error versus the number of MiB of tags in the model',s))
  proofWidth=w
}
function bound(){
  const kind=value('bands'),c=integer('cap')
  $('exact').value=c
  const f=frontier[kind],u=f.find(s=>s.minTags<=c&&(s.lastTags==null||c<=s.lastTags))
  const rows=inspect(study.rows,study.conditions,kind,c)
  const n=rows.filter(a=>a.error>.03).length
  html('gap',metric('Effective capacity',(c/8192).toFixed(4)+' MiB',fmt(c)+' slots of 128 bytes')+
    metric('Best possible worst error',pct(100*u.p/u.q),u.p?fmt(u.p)+' / '+fmt(u.q)+' exactly':'All forced groups can match','teal')+
    metric('Sizes ruled out at 3%',n+' / 12',rows.filter(a=>a.n>0).length+(rows.filter(a=>a.n>0).length===1?' size has a history that fits':' sizes have a history that fits'),n?'orange':'teal'))
  capacityPlot(f,c,u)
  html('capTable',rows.map(x=>tr([fmt(x.t),x.n,x.n?us(x.slow.a)+' µs':'—',x.n?us(x.fast.b)+' µs':'—',pct(100*x.error)],x.t===u.rows?'class="focus"':'')).join(''))
  if(!u.p){
    html('pair','<div class="eq"><b>No conflicting pair at this budget.</b> Histories that exceed capacity can take independent times. The bound says nothing about how well those times can actually be predicted.</div>')
    set('capExplain','At zero capacity there are no forced equalities. A small capacity can relax this test while making a real timing prediction worse.');return
  }
  const r=study.rows.find(a=>a.t===u.rows)
  const [l,h]=[u.fast,u.slow].map(j=>interval(r.actual[j],kind))
  const a=h[0],b=l[1],x=2*a*b/(a+b)
  const pad=(h[1]-l[0])*.11,start=l[0]-pad,end=h[1]+pad
  const pos=n=>100*(n-start)/(end-start)
  const bars=(j,ab,col)=>{
    const [lo,hi]=ab,k=capacity(r,study.conditions[j])
    return '<div class="cases"><span>'+names[j]+'<small>'+fmt(k)+' tags needed</small></span><div class="whisker"><i style="left:'+pos(lo)+'%;width:'+(pos(hi)-pos(lo))+'%;background:var(--'+col+')"></i><u style="left:'+pos(x)+'%"></u></div><b>'+(lo===hi?us(lo):us(lo)+'–'+us(hi))+' µs</b></div>'
  }
  html('pair','<h3>Limiting pair · '+fmt(u.rows)+' rows</h3>'+bars(u.fast,l,'teal')+bars(u.slow,h,'orange')+
    '<div class="eq">One common time must cover <b>'+us(b)+' µs</b> and <b>'+us(a)+' µs</b> even at their closest. The dashed marker is the best compromise, <b>'+us(x)+' µs</b>. Its relative error is <b>'+pct(u.p*100/u.q)+'</b> at both endpoints.</div>')
  const hi=u.lastTags==null?'all larger capacities':fmt(u.lastTags)+' tags'
  set('capExplain','This pair sets the limit from '+fmt(u.minTags)+' through '+hi+'. The simulation does not use this compromise time. The horizontal axis shows capacity in MiB.')
}
function setCap(n){
  if(!Number.isFinite(n))return
  $('cap').value=Math.max(0,Math.min(1036288,Math.round(n)))
  bound()
}
function idle(){
  active=false;$('launch').disabled=false;$('cancel').disabled=true
  for(const k of ['rows','sweep','liveRule','adopt','partial','smallTest'])$(k).disabled=false
  $('progress').hidden=true
}
function stop(message){
  sim?.terminate();sim=undefined;idle();set('runState',message)
}
function display(x){
  const {t,mode,union,tags,cold,again,baseline,current}=x
  const r=study.rows.find(r=>r.t===t)
  const match=agreement(r,mode,x)
  const j=study.conditions.findIndex((s,k)=>k<12&&s.union===union)
  const timing=r&&j!==-1?r.actual[j]:null
  const duration=timing?metric('Recorded B300 median',us(timing[1])+' µs',us(timing[0])+'–'+us(timing[2])+' µs','teal'):
    metric('B300 timing','Unmeasured','No matching single-sweep measurement')
  const data=[['First prime',cold],['Second prime',again],['No sweep',baseline],['Selected call',current]]
  const lines=data.map(([k,v])=>tr([k,us(v.ns),fmt(v.ticks),fmt(v.miss),fmt(v.pending),fmt(v.ready),mb(v.sectors*32)],k==='Selected call'?'class="focus"':'')).join('')
  html('live','<div class="compare">'+metric('Predicted duration',us(current.ns)+' µs',fmt(current.ticks)+' ticks','blue')+duration+
    metric('Predicted change',signed(current.ns-baseline.ns)+' µs',fmt(tags)+' inserted tags')+'</div>'+
    table(['Launch','Time, µs','Ticks','Misses','Pending','Ready','HBM, MB'],lines)+
    '<div class="stats">'+stat('Warp instructions',fmt(current.issues))+stat('Barriers',fmt(current.barriers))+
     stat('Active service queues',fmt(current.used))+stat('Store requests in sectors',fmt(current.writes))+'</div>'+
    '<p class="callcheck">'+match.label+'. '+(x.fresh?'New priming state.':'Reused the second prime.')+' '+x.total+' simulated '+(x.total===1?'call':'calls')+' in '+x.seconds.toFixed(2)+' s on this CPU.</p>'+
    '<details><summary>All counters for the selected call</summary>'+table(['Field','Value'],Object.entries(current).map(([k,v])=>tr([k,fmt(v)])).join(''))+'</details>')
  set('runState',fmt(t)+' rows · '+mode+' · '+fmt(union/4096)+' MiB single sweep')
  idle()
}
function run(event){
  event.preventDefault()
  if(active||!$('form').reportValidity())return
  const t=integer('rows'),union=integer('sweep')*4096,mode=value('liveRule')
  set('live','')
  active=true;$('progress').hidden=false;$('progress').removeAttribute('value')
  for(const k of ['rows','sweep','liveRule','adopt','partial','smallTest','launch'])$(k).disabled=true
  $('cancel').disabled=false;set('runState','Preparing the local timing engine…')
  try{
    if(!sim){
      sim=new Worker(new URL('./worker.mjs',import.meta.url),{type:'module'})
      sim.onerror=()=>stop('The local worker failed to start. Check the connection or use the offline study.')
      sim.onmessage=({data:x})=>{
        if(x.error)return stop(x.error)
        if(x.done){
          try{display(x)}catch(e){stop('Result check failed. '+e.message)}
          return
        }
        $('progress').max=x.total;$('progress').value=x.completed
        set('runState',label((x.completed+1)+' / '+x.total,x.phase)+'…')
      }
    }
    sim.postMessage({t,union,mode})
  }catch(e){stop(e.message)}
}
function changeRun(t,sweep,mode='R1A'){
  $('rows').value=t;$('sweep').value=sweep;$('liveRule').value=mode
  set('live','');set('runState','Ready for a new simulation.')
}
async function start(){
  ;[study,trial,frontier]=await Promise.all(['reuse','trials','capacity'].map(get))
  const checks=audit(study,trial),boundaries=verifyFrontier(study,frontier)
  const sizes=study.rows.map(r=>[r.t,fmt(r.t)])
  options('size',sizes);options('subset',[['all','All 12 sizes'],...sizes])
  options('condition',names.map((n,i)=>[i,label(H(i),n)]))
  options('rule',modeOptions);options('liveRule',modeOptions)
  options('baseline',['union','hot','copies','R1D','C1A','R0A','R1M','R1N'].map(m=>[m,method(m)]))
  set('status','Retrospective study · Rechecked '+fmt(checks.records)+' raw sequences, '+fmt(checks.changes)+' changes and '+fmt(boundaries)+' capacity cases in this browser.')
  const params=new URL(location.href).searchParams
  $('size').value=6048;$('condition').value=11
  for(const k of ['size','condition','rule','scale']){
    const wanted=params.get(k)
    if(Array.from($(k).options).some(o=>o.value===wanted))$(k).value=wanted
    on(k,'change',compare)
  }
  if(params.get('old')==='0')$('old').checked=false
  on('old','change',graph)
  on('share','click',copy)
  on('large','click',()=>setCase(6048,11))
  on('miss','click',()=>setCase(560,9))
  on('shared','click',()=>setCase(560,19,'R1D'))
  for(const k of ['plot','points','samples'])on(k,'click',choose)
  for(const k of ['rank','subset','extra','baseline'])on(k,'change',scores)
  on('bands','change',bound);on('cap','input',bound)
  on('exact','change',()=>setCap(integer('exact')))
  for(const b of document.querySelectorAll('[data-cap]'))b.addEventListener('click',()=>setCap(+b.dataset.cap))
  on('frontier','click',e=>{
    const f=$('frontier').getBoundingClientRect()
    const x=(e.clientX-f.left)*proofWidth/f.width
    setCap((x-45)*1036288/(proofWidth-73))
  })
  on('form','submit',run);on('cancel','click',()=>stop('Simulation cancelled.'))
  on('smallTest','click',()=>changeRun(560,104))
  on('partial','click',()=>changeRun(2369,48))
  on('adopt','click',()=>{
    const j=integer('condition'),miB=study.conditions[j].union/4096
    changeRun(integer('size'),miB,value('rule'))
    if(j>=12)set('runState','Ready. This single sweep has the same distinct footprint as the chart history. Its measurement, if any, refers to the single sweep.')
  })
  for(const k of ['rows','sweep','liveRule'])on(k,'input',()=>{
    set('live','');set('runState','Ready for a new simulation.')
  })
  const anchors=Array.from(document.querySelectorAll('.rail a[href^="#"]'))
  function highlight(){
    const here=anchors.filter(a=>$(a.hash.slice(1)).getBoundingClientRect().top<120).at(-1)??anchors[0]
    for(const a of anchors)if(a===here)a.setAttribute('aria-current','location')
    else a.removeAttribute('aria-current')
  }
  compare();scores();bound();idle()
  window.addEventListener('scroll',highlight,{passive:true})
  let waiting=false
  window.addEventListener('resize',()=>{
    if(!waiting)requestAnimationFrame(()=>{waiting=false;graph();bound();highlight()})
    waiting=true
  })
  if(anchors.some(a=>a.hash===location.hash))$(location.hash.slice(1)).scrollIntoView()
  highlight()
}
start().catch(e=>{
  $('launch').disabled=true
  $('status').className='orange'
  set('status','Verification failed. '+e.message+' Refresh for a consistent deployment or use the offline study.')
})
