import {graph} from '../chart.mjs'
import {names,rules,sweep,title,band,limit,ballpark,panel,checkResult} from './stats.mjs'
const el=id=>document.getElementById(id)
const html=(id,s)=>{el(id).innerHTML=s}
const write=(id,s)=>{el(id).textContent=s}
const hide=(id,h=true)=>{el(id).hidden=h}
const val=id=>el(id).value
const set=(id,s)=>{el(id).value=String(s)}
const select=(id,options)=>el(id).replaceChildren(...options.map(([k,v])=>new Option(v,k)))
const num=x=>x.toLocaleString('en-US')
const us=x=>(x/1000).toFixed(3).replace('-','−')
const sign=x=>(x>0?'+':'')+us(x)
const pct=x=>x.toFixed(2)+'%'
const hz=j=>title(data.scenarios[j])
const short=j=>{
 const s=data.scenarios[j]
 return j<12?String(s.current):j<14?['32k','100k'][j-12]:s.current+['s','d','h'][(j-14)%3]
}
const shape=r=>names[r.op]+' · '+num(r.t)+' rows'
const cell=(a,b,c,d='')=>'<div>'+a+'<b class="'+d+'">'+b+'</b><span>'+c+'</span></div>'
const table=(a,chosen=false)=>'<tr'+(chosen?' class="selected"':'')+'>'+a.map(v=>'<td>'+v+'</td>').join('')+'</tr>'
const families={all:'All 36 shapes',...names,diagnostic:'Block FP8 · 3 diagnostic shapes',other:'Block FP8 · remaining 9 shapes'}
const pick=(id,value)=>{if([...el(id).options].some(o=>o.value===String(value)))set(id,value)}
let data,worker,active,watch,pairPlot=false
const params=()=>new URLSearchParams(location.search)
function remember(){
 const url=new URL(location.href)
 for(const k of ['op','rows','history','mode','axis','shape','band','threshold','group'])url.searchParams.set(k,val(k))
 if(pairPlot)url.searchParams.set('pair','1')
 else url.searchParams.delete('pair')
 history.replaceState(null,'',url)
}
async function copy(id,v){
 const b=el(id),original=b.textContent
 try{await navigator.clipboard.writeText(v);b.textContent='Copied'}
 catch{b.textContent='Select text to copy';if(id==='share')write('progress',v)}
 b.disabled=true
 setTimeout(()=>{b.textContent=original;b.disabled=false},1500)
}
function stop(label){
 if(worker)worker.terminate()
 worker=null
 el('start').disabled=val('mode')==='cold'
 hide('stop')
 if(label)write('progress',label)
}
function simulate(){
 const {r,m,i}=active
 if(m==='cold'||worker)return
 const q={op:r.op,rows:r.t,mode:m,sweep:sweep(data.scenarios[i])}
 hide('fresh')
 const w=worker=new Worker(new URL('./core/worker.mjs',import.meta.url),{type:'module'})
 write('progress','Checking program bytes and starting WebAssembly…')
 el('start').disabled=true
 hide('stop',false)
 w.onerror=e=>{if(w===worker)stop('Worker failed. '+(e.message||'Check WebAssembly support.'))}
 w.onmessage=({data:z})=>{
    if(w!==worker)return
    if(z.error){stop('Stopped. '+z.error);return}
    if(z.phase!=null){write('progress',['Prime 1','Prime 2','Timed call'][z.phase]+' · '+num(z.issued)+' instructions issued');return}
    try{
       const b=z.result,t=b.target
       checkResult(data,r,m,i,b)
       const info=[['First prime',us(b.first)+' µs'],['Second prime',us(b.second)+' µs'],['Target',us(t.ns)+' µs'],['Ticks',num(t.ticks)],['Issues',num(t.issues)],['Workers',t.workers],['Logical bytes',num(t.bytes)],['Service bytes',num(t.serviceBytes)],['Private bytes',num(t.spill[10])],['Ready reads',num(t.ready)],['Pending reads',num(t.finishing)],['Misses',num(t.filled)]]
       html('fresh','<div class="counters">'+info.map(([k,x])=>'<div>'+k+'<b>'+x+'</b></div>').join('')+'</div><button id="save">Download replay ↓</button>')
       el('save').onclick=()=>{
          const a=document.createElement('a'),f=new Blob([JSON.stringify({input:q,simulation:b},null,2)],{type:'application/json'})
          a.href=URL.createObjectURL(f);a.download='fp8-'+r.key+'-'+m+'-'+i+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)
       }
       hide('fresh',false)
       stop('Verified all three call records · '+us(t.ns)+' µs · '+num(t.ticks)+' model ticks.')
    }catch(e){stop('Replay mismatch. '+e.message)}
 }
 w.postMessage(q)
}
function plot(){
 if(!active)return
 const {r,i,m}=active,change=val('axis')==='change',t0=change?r.actual[0][1]:0
 const rows=r.actual.map(([l,y,h],j)=>{
    const u=ballpark(r,m,j),forecast=change?u.delta:u.x
    return {v:y-t0,lo:l-t0,hi:h-t0,forecast,short:short(j),title:hz(j)+' · B300 '+us(y-t0)+' µs · '+m+' '+us(forecast)+' µs'}
 })
 graph(el('chart'),rows,i,change,j=>{set('history',j);render(false)})
 const pair=pairPlot&&val('shape')===r.key?limit(r,Number(val('band'))):null
 const mark=j=>pair?j===pair.i?'A':j===pair.j?'B':'':''
 html('histories',rows.map((a,j)=>'<button data-pick="'+j+'" aria-pressed="'+(i===j)+'" title="'+a.title+'" aria-label="'+a.title+'">'+(mark(j)?'<b>'+mark(j)+'</b>':a.short)+'</button>').join(''))
 write('caption',(pair?'A is '+hz(pair.i)+' and B is '+hz(pair.j)+'. ':'')+'The first 12 columns show a single sweep in MiB. Then come two delays in cycles. For two passes of the indicated size, s repeats the same range, d uses disjoint ranges and h overlaps half.'+(change?' Each measured value subtracts the no-sweep median.':''))
}
function rank(){
 const {r,m,i}=active
 const group=data.families.map(f=>data.rows.find(q=>q.t===r.t&&q.op===f))
 const y=group.map(q=>q.actual[i][1]),x=group.map(q=>q.ns[m][i])
 const best=Math.min(...y),k=x.indexOf(Math.min(...x))
 write('rankTitle',num(r.t)+' rows · '+hz(i)+' · '+m)
 html('choices',group.map((q,j)=>table([names[q.op],us(x[j]),us(y[j]),pct(100*(y[j]-best)/best)],k===j)).join(''))
 write('winner',m+' picks '+names[group[k].op]+'. Its measured median '+(y[k]===best?'is fastest.':'is '+us(y[k]-best)+' µs slower than the fastest.'))
}
function accuracy(){
 const group=val('group'),s=data.scores[group],m=val('mode'),u=s[m]
 write('n',u.n+' times · '+u.k+' changes')
 html('metrics',data.methods.map(k=>{
    const z=s[k]
    return table(['<button data-rule="'+k+'" title="'+rules[k]+'">'+k+'</button>',pct(z.mape),us(z.mae),z.within10,us(z.delta),us(z.paired),z.fullSign+' / '+z.n/23],k===m)
 }).join(''))
 write('reference','Always predicting zero change gives '+us(u.zero)+' µs MAE and '+us(u.pairedZero)+' µs paired MAE. Select a clock to use it throughout the page.')
}
function render(follow=true){
 const r=data.rows.find(q=>q.op===val('op')&&q.t===Number(val('rows')))
 const m=val('mode'),i=Number(val('history')),s=data.scenarios[i],b=ballpark(r,m,i),[l,,h]=r.actual[i]
 active={r,i,m}
 if(follow){set('shape',r.key);pairPlot=false}
 stop(m==='cold'?'The earlier clock is available as an archived comparison.':'Showing the archived prediction. Run to calculate it again on your CPU.')
 hide('fresh')
 hide('cli',m==='cold')
 hide('start',m==='cold')
 html('values',cell('B300 median',us(b.y)+' µs',us(l)+' – '+us(h)+' µs','teal')+cell('Prediction · '+m,us(b.x)+' µs',num(r.ticks[m][i])+' model ticks','blue')+cell('Absolute error',pct(b.error),us(Math.abs(b.x-b.y))+' µs too fast','orange'))
 write('verdict',i?'Compared with no sweep, the median changed by '+sign(b.actual)+' µs. The clock predicts '+sign(b.delta)+' µs.':'This is the no-sweep reference. Both prime calls precede the target.')
 write('rounds',hz(i)+' · retained times in round order, µs · '+r.rounds.map(a=>us(a[i])).join(', ')+'.')
 html('trials',r.actual.map(([lo,y,hi],j)=>{
    const z=ballpark(r,m,j)
    return table(['<button data-history="'+j+'">'+hz(j)+'</button>',us(lo),us(y),us(hi),us(z.x),sign(z.actual),sign(r.paired[j][1]),sign(z.delta)],i===j)
 }).join(''))
 write('command','node predict.mjs '+r.op+' '+r.t+' --mode '+m+' --sweep '+sweep(s))
 write('plan',rules[m]+'. '+(m==='cold'?'This clock has no history input.':'The model sees '+sweep(s)+' MiB of distinct scratch, split equally between reads and writes. It ignores idle time and collapses overlapping ranges to their union. Large launches can take several minutes.'))
 plot();rank();accuracy();certificate()
}
function certificate(){
 const r=data.rows.find(q=>q.key===val('shape')),k=Number(val('band'))
 const {n,d,i,j,p,q,h,l}=limit(r,k)
 const bar=(a,b,tag)=>'<div class="bar"><span>'+tag+'</span><div><i style="width:'+(100*b/a).toFixed(3)+'%"></i></div><strong>'+num(b)+' ns</strong></div>'
 const box=(key,z,value,isA)=>{
   const [lo,hi]=band(r,z,k),y=r.actual[z][1]
   return '<div><h3>'+key+' · '+hz(z)+'</h3>'+bar(Math.max(l,h),value,isA?'At least':'At most')+'<p>Median '+num(y)+' ns<br>Allowed '+num(lo)+' – '+num(hi)+' ns</p></div>'
 }
 html('pair',box('A',i,l,true)+box('B',j,h,false))
 const factor=x=>x.toFixed(5)
 html('constraint','<p>The smallest allowed ratio A / B is <strong>'+l+' / '+h+' ≈ '+factor(l/h)+'</strong>. The largest clock ratio is <strong>'+p+' / '+q+' ≈ '+factor(p/q)+'</strong>.</p><div class="floor"><strong>'+ (100*n/d).toFixed(4)+'%</strong> least possible worst error for these 23 histories</div>')
 write('exact','= '+n+' / '+d+' ≈ '+(100*n/d).toFixed(4)+'%')
 html('ratios',data.methods.map(a=>{
   const x=r.ns[a][i],y=r.ns[a][j]
   return table([a,num(x),num(y),factor(x/y)],x*q===y*p)
 }).join(''))
 const t=Number(val('threshold')),fails=a=>a.limits[k][0]*1000>t*a.limits[k][1]
 const missed=data.rows.filter(fails).length
 write('tval',(t/10).toFixed(1)+'%')
 html('blocks',data.rows.map(a=>'<button data-shape="'+a.key+'" class="'+(fails(a)?'fail':'pass')+(a.key===r.key?' current':'')+'" aria-label="'+shape(a)+' · '+pct(100*a.limits[k][0]/a.limits[k][1])+'" title="'+shape(a)+' · '+pct(100*a.limits[k][0]/a.limits[k][1])+'">'+(fails(a)?'×':'·')+'</button>').join(''))
 write('result',missed+' of 36 shapes cannot reach '+(t/10).toFixed(1)+'% under this rule. Each × marks a proven failure. Select a shape to inspect its pair.')
 remember()
}
function preset(op,t,m,j){
 set('op',op);set('rows',t);set('mode',m);set('history',j);set('axis','change');render()
}
async function main(){
 const res=await fetch(new URL('./panel.json',import.meta.url))
 if(!res.ok)throw Error('HTTP '+res.status)
 data=await panel(await res.arrayBuffer())
 data.rows.sort((a,b)=>data.families.indexOf(a.op)-data.families.indexOf(b.op)||a.t-b.t)
 select('op',Object.entries(names))
 select('rows',[...new Set(data.rows.map(r=>r.t))].map(t=>[t,num(t)]))
 select('history',data.scenarios.map((s,j)=>[j,hz(j)]))
 select('mode',[...data.methods.slice(1),'cold'].map(m=>[m,m+' · '+rules[m]]))
 select('shape',data.rows.map(r=>[r.key,shape(r)]))
 select('group',Object.entries(families))
 set('history',11);set('op','v_cutlass')
 const init=params()
 for(const id of ['op','rows','mode','history','axis','band','group'])pick(id,init.get(id))
 set('shape',data.rows.find(a=>a.op===val('op')&&a.t===Number(val('rows'))).key)
 pick('shape',init.get('shape'))
 if(/^\d{1,3}$/.test(init.get('threshold')))set('threshold',init.get('threshold'))
 pairPlot=init.get('pair')==='1'&&val('shape')===data.rows.find(r=>r.op===val('op')&&r.t===Number(val('rows'))).key
 for(const id of ['op','rows'])el(id).onchange=()=>render()
 for(const id of ['history','mode'])el(id).onchange=()=>render(false)
 el('axis').onchange=()=>{plot();remember()}
 el('group').onchange=()=>{accuracy();remember()}
 el('shape').onchange=()=>{pairPlot=false;plot();certificate()}
 el('band').onchange=()=>{plot();certificate()}
 el('threshold').oninput=certificate
 el('follow').onclick=()=>{set('shape',active.r.key);pairPlot=false;plot();certificate()}
 el('hardest').onclick=()=>{set('shape',data.maxima[+val('band')][2]);pairPlot=false;plot();certificate()}
 el('jump').onclick=()=>{
    const r=data.rows.find(q=>q.key===val('shape')),u=limit(r,+val('band'))
    set('op',r.op);set('rows',r.t);set('history',u.i);set('axis','time')
    pairPlot=true;render(false);location.hash='experiment';el('box').scrollIntoView({block:'start'})
 }
 el('start').onclick=simulate
 el('stop').onclick=()=>stop('Replay stopped. The saved results are unchanged.')
 el('copy').onclick=()=>copy('copy',el('command').textContent)
 el('share').onclick=()=>{const u=new URL(location.href);u.hash='experiment';copy('share',u.href)}
 document.addEventListener('click',e=>{
    const b=e.target.closest('button')
    if(!b)return
    const x=b.dataset
    if(x.pick||x.history){set('history',x.pick||x.history);render(false)}
    if(x.rule){set('mode',x.rule);render(false)}
    if(x.shape){set('shape',x.shape);el('shape').onchange()}
    if(x.preset==='sweep')preset('v_cutlass',560,'R1A',11)
    if(x.preset==='reverse')preset('v_blockmm',1216,'R1A',11)
    if(x.preset==='overlap')preset('fi_mxmm',832,'R1A',19)
 })
 for(const id of ['box','certificate','report','ranking'])hide(id,false)
 render(false)
 hide('loading')
 watch=new ResizeObserver(()=>plot());watch.observe(el('chart'))
 if(['#accuracy','#limits','#machine','#check','#experiment'].includes(location.hash))document.querySelector(location.hash).scrollIntoView()
}
main().catch(e=>{hide('loading',false);write('loading','Unable to check the archive. '+e.message);console.error(e)})
