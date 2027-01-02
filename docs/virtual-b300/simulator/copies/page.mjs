import {digest,expand,cap,inspect,select,trace,alternate,slowCap} from './model.mjs'

const el=id=>document.getElementById(id)
const write=(id,text)=>{el(id).textContent=text}
const num=n=>n.toLocaleString('en-US')
const set=(id,v)=>{el(id).value=String(v)}
const val=id=>el(id).value
const setHTML=(id,s)=>{el(id).innerHTML=s}
const ticks=n=>num(n)+(n===1?' tick':' ticks')
const names=['board','arm','cost','lag','extra','row','spacing','point','other','linegap']
const desc=r=>r.board+' · '+(r.arm?'Repeat':'First')+' · '+r.n+' stages · '+r.d+' slot'+(r.d>1?'s':'')
const clamp=(x,lo,hi)=>Math.min(hi,Math.max(lo,Math.round(x)))
let data,rows,view,follow=true,shareTimer,scale=800,grab=0
const text=(x,y,t,anchor='middle',cls='')=>'<text x="'+x+'" y="'+y+'" text-anchor="'+anchor+'" class="'+cls+'">'+t+'</text>'
const line=(x,y,a,b,c)=>'<line x1="'+x+'" y1="'+y+'" x2="'+a+'" y2="'+b+'" class="'+c+'"/>'
const rect=(x,y,w,h,c)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" class="'+c+'" rx="1"/>'
const x=c=>53+455*c/300,y=f=>261-228*f/scale
function graph(rows,c,f,e){
 let src=''
 for(let t=0;t<=scale;t+=scale/4)src+=line(53,y(t),508,y(t),'grid')+text(44,y(t)+4,num(t),'end')
 for(let t=0;t<=300;t+=50)src+=line(x(t),33,x(t),261,'grid')+text(x(t),279,t)
 src+=text(53,18,'Delay in ticks','start','title')+text(508,297,'Service ticks per stage','end','title')
 let path='M'+x(1)+' 261',end=x(1)
 for(let k=1;k<=300;k++){
  const v=Math.min(scale,cap(rows,k,e));if(v<0)break
  end=x(k)
  path+=' H'+end.toFixed(2)+' V'+y(v).toFixed(2)
 }
 src+='<path d="'+path+' V261 Z" class="region"/>'
 src+=line(x(c),y(f),x(c),261,'guide')+line(53,y(f),x(c),y(f),'guide')
 src+='<circle cx="'+x(c)+'" cy="'+y(f)+'" r="6" class="dotPick"/>'
 src+=text(x(c)+(c>218?-10:10),y(f)+(f>.89*scale?22:-12),'('+c+', '+num(f)+')',c>218?'end':'start','label')
 setHTML('frontier',src)
 el('frontier').setAttribute('aria-label','Service '+ticks(c)+', delay '+ticks(f)+'. '+el('cap').textContent+' maximum delay for this service time.')
}
function selected(){
 const {c,f,e,summary}=view
 const r=summary.outcomes.find(v=>v.r.id===val('row'))??summary.critical
 const {min,short,count,end,bulk,reuse}=r
 const t=r.r,best=t.best
 write('selected',desc(t)+'. The shortest interval took '+ticks(min)+'. The model requires at least '+ticks(end)+'. '+(short>e?'The gap is '+ticks(short-e)+' after the allowance.':'The schedule fits the shortest recording with the selected allowance.')+' '+num(count)+' of '+num(t.count)+' blocks fail.')
 const parts=trace(t.n,t.d,c,f).slice(0,10)
 const mx=parts.at(-1).end,xx=t=>93+630*t/mx
 let svg=''
 for(let i=0;i<=4;i++){
   const a=Math.round(mx*i/4)
   svg+=line(xx(a),8,xx(a),218,'grid')+text(xx(a),236,num(a))
 }
 for(const p of parts){
   const h=p.i*21+13
   svg+=text(82,h+11,'Slot '+(p.slot+1),'end')
   for(const [a,b,k]of [[p.from,p.first,'wait'],[p.first,p.start,'queueing'],[p.start,p.end,'work']]){
     if(b>a)svg+=rect(xx(a),h,Math.max(.45,xx(b)-xx(a)),13,k)
   }
 }
 setHTML('timeline',svg)
 write('timecopy','First ten stages, in ticks since the initial slot became available. Total work with the initial delay requires '+ticks(bulk)+'. Reusing a slot requires at least '+ticks(reuse)+'. The larger bound wins. The shortest interval was recorded in configuration '+best[1]+', pair '+(best[9]+1)+', block '+best[10]+', SM '+best[11]+'.')
}
function compare(){
 const style=[['before','Start of each copy’s service'],['last','Start of each copy’s final line'],['hidden','Completion signal only']]
 setHTML('alternates',style.map(([k,name])=>{
    const {limits,count}=alternate(rows,data.rules,k,val('spacing'),val('point'),434)
    return '<tr><td>'+name+'</td><td>'+ticks(limits[2])+'</td><td class="'+(count?'orange':'teal')+'">'+num(count)+'</td></tr>'
 }).join(''))
}
function countLines(){
 const h=+val('other'),m=val('linegap')
 const row=data.lines.find(r=>r.board==='B'&&r.rule===m&&r.point==='issue'&&r.other===h)
 const [[,,,n,,,,,T],result,overhead,x]=row.critical
 const N=192*n,k=slowCap(n,T-overhead,x,h)
 if(k!==result.count||n!==24||T!==13263)throw Error('Line totals failed verification')
 const ratio=(N-k)/N*100
 write('early','At least '+num(N-k)+' eligible early')
 write('late','At most '+num(k)+' late')
 el('mixed').style.width=ratio+'%'
 el('mix').setAttribute('aria-label',ratio.toFixed(1)+'% must be eligible early')
 const parts=result.slots.map(([a,b,n])=>n+' stage'+(n===1?'':'s')+' with '+a+' late lines from the small copy and '+b+' from the large one')
 write('alloc','One feasible allocation has '+parts.join(', then ')+'. It uses '+ticks(result.duration)+' for service and delays plus '+ticks(overhead)+' of other instruction time.')
}
function run(){
 const c=+val('cost'),f=+val('lag')
 const e=clamp(+val('extra')||0,0,100000)
 const tests=select(rows,val('board'),val('arm'))
 const summary=inspect(tests,c,f,e),{limit,service,needed,critical,count,total,outcomes}=summary
 view={c,f,e,tests,summary}
 scale=800
 while(scale<Math.max(f,cap(tests,1,e)+1))scale*=2
 if(grab)scale=grab
 for(const k of ['edge','tick']){
    const button=el('presets').querySelector('[data-demo="'+k+'"]')
    button.disabled=limit<0
    button.title=limit<0?'Reduce service time or increase the block allowance first.':''
 }
 el('lag').max=scale
 write('cshow',ticks(c));write('fshow',ticks(f))
 write('bytes',(24576/c).toLocaleString('en-US',{maximumFractionDigits:2})+' bytes per tick for 24 KiB')
 write('maxservice',service?'Service may take up to '+ticks(service)+' at this delay.':'No positive service time can fit.')
 write('nfail',num(count));el('nfail').className=count?'orange':'teal'
 write('denom','out of '+num(total)+' measured blocks')
 write('cap',limit<0?'None':ticks(limit));write('atcost','at '+ticks(c)+' per stage')
 write('deficit',num(Math.max(0,needed-e)));write('worst',needed?'total allowance required · '+num(needed):'no extra allowance needed')
 write('note',count?'The choice falls outside the compatible region.':'The selected times allow this choice.')
 write('verdict',count?'Largest shortfall after allowance · '+desc(critical.r)+'. The model needs '+ticks(critical.end)+'. The fastest block took '+ticks(critical.min)+'.':'A feasible schedule exists for every selected block. The timers leave open which schedule ran.')
 graph(tests,c,f,e)
 const key=val('row')
 const options=outcomes.slice().sort((a,b)=>a.r.board.localeCompare(b.r.board)||a.r.arm-b.r.arm||a.r.n-b.r.n||a.r.d-b.r.d)
 setHTML('row',options.map(({r})=>'<option value="'+r.id+'">'+desc(r)+'</option>').join(''))
 if(!options.some(v=>v.r.id===key))follow=true
 set('row',follow?critical.r.id:key)
 setHTML('groups',outcomes.map(({r,end,min,count})=>'<tr><td><button type="button" data-group="'+r.id+'" aria-label="Show '+desc(r)+'">'+r.board+'</button></td><td>'+(r.arm?'Repeat':'First')+'</td><td>'+r.n+'</td><td>'+r.d+'</td><td>'+num(r.count)+'</td><td>'+num(min)+'</td><td>'+num(end)+'</td><td class="'+(count?'orange':'teal')+'">'+num(count)+'</td></tr>').join(''))
 selected()
}
function reset(c=192,f=434,e=0,arm='both'){
 follow=true
 el('lag').max=8192
 for(const [k,v]of Object.entries({cost:c,lag:f,extra:e,board:'AB',arm}))set(k,v)
 run()
}
function demo(id){
 if(id==='first')reset(192,434,0,'0')
 else if(id==='edge'||id==='tick'){
   const v=view.summary.limit
   if(v<0)return
   else{set('lag',v+(id==='tick'));run()}
 }else if(id==='294')reset(192,294)
 else{
   if(id==='all'){
    for(const k of ['spacing','point','other','linegap'])el(k).selectedIndex=0
    compare();countLines()
   }
   reset()
 }
}
function save(){
 const {c,f,e,summary}=view
 const table=[['device','call','stages','slots','samples','min_ticks','service','delay','allowance','bulk','reuse','lower_bound','too_fast','config','pair_1_based','block_0_based','sm_id']]
 for(const {r,min,end,count,bulk,reuse}of summary.outcomes){
    table.push([r.board,r.arm?'repeat':'first',r.n,r.d,r.count,min,c,f,e,bulk,reuse,end,count,r.best[1],r.best[9]+1,r.best[10],r.best[11]])
 }
 const uri=URL.createObjectURL(new Blob([table.map(r=>r.join(',')).join('\r\n')+'\r\n'],{type:'text/csv'}))
 const a=document.createElement('a');a.href=uri;a.download='tensor-copy-'+c+'-'+f+'-'+e+'.csv';a.click()
 setTimeout(()=>URL.revokeObjectURL(uri),3000)
}
function pick(ev){
 const p=new DOMPoint(ev.clientX,ev.clientY).matrixTransform(el('frontier').getScreenCTM().inverse())
 set('cost',clamp(300*(p.x-53)/455,1,300));set('lag',clamp((261-p.y)*scale/228,0,scale));run()
}
function restore(name,v){
 const p=el(name)
 if(v===null||!p)return
 if(p.tagName==='SELECT'){
   if([...p.options].some(o=>o.value===v))p.value=v
 }else if(/^\d{1,6}$/.test(v))p.value=clamp(+v,+p.min,+p.max)
}
async function init(){
 const r=await fetch('data.json')
 if(!r.ok)throw Error('Data download failed')
 const buf=await r.arrayBuffer()
 const got=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',buf)),n=>n.toString(16).padStart(2,'0')).join('')
 if(got!==digest)throw Error('Archive verification failed')
 data=JSON.parse(new TextDecoder().decode(buf));rows=expand(data)
 const params=new URLSearchParams(location.search)
 el('lag').max=8192
 for(const id of names)if(id!=='row')restore(id,params.get(id))
 setHTML('necessary',data.necessary.map(([c,f,e,n,d,t],i)=>'<tr><td>'+n+' / '+d+'</td><td>'+num(t)+'</td><td>'+c+'</td><td>'+f+'</td><td>'+num(e)+'</td><td><button data-proof="'+i+'">Try '+n+' / '+d+'</button></td></tr>').join(''))
 run();compare();countLines()
 if(params.has('row')){restore('row',params.get('row'));follow=val('row')!==params.get('row');selected()}
 for(const k of ['cost','lag','extra','board','arm'])el(k).addEventListener('input',run)
 el('extra').onchange=()=>{set('extra',view.e);run()}
 for(const k of ['spacing','point'])el(k).onchange=compare
 for(const k of ['linegap','other'])el(k).onchange=countLines
 el('row').onchange=()=>{follow=false;selected()}
 el('follow').onclick=()=>{follow=true;run()}
 el('csv').onclick=save
 el('groups').onclick=ev=>{
   const id=ev.target.dataset.group
   if(id){follow=false;set('row',id);selected();el('trace').scrollIntoView()}
 }
 el('presets').onclick=e=>{if(e.target.dataset.demo)demo(e.target.dataset.demo)}
 el('necessary').onclick=ev=>{
   const i=ev.target.dataset.proof
   if(i!==undefined){const [c,f,e]=data.necessary[i];reset(c,f,e);el('experiment').scrollIntoView()}
 }
 el('frontier').onpointerdown=ev=>{grab=scale;el('frontier').setPointerCapture(ev.pointerId);pick(ev)}
 el('frontier').onlostpointercapture=()=>{grab=0;run()}
 el('frontier').onpointermove=ev=>{if(el('frontier').hasPointerCapture(ev.pointerId))pick(ev)}
 el('share').onclick=async()=>{
    const link=new URL(location.href);link.search='';link.hash='experiment'
    for(const k of names)if(k!=='row'||!follow)link.searchParams.set(k,k==='extra'?view.e:val(k))
    history.replaceState(null,'',link)
    try{await navigator.clipboard.writeText(link.href);write('share','Copied')}catch{write('share','Link in address bar')}
    clearTimeout(shareTimer);shareTimer=setTimeout(()=>write('share','Copy link'),2200)
 }
 document.querySelectorAll('.live').forEach(q=>q.hidden=false)
 el('loading').hidden=true
}
init().catch(e=>{write('loading','The clock data could not be verified. Reload the page or use the archive below. '+e.message)})
