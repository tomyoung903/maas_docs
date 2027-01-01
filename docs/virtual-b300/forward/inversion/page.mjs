import {f,sign,c,word,traceChart,sweepChart,inspect,ns,ceil,xpos,getLines} from './plots.mjs'
import {footprints} from './supply.mjs'
const $=id=>document.getElementById(id)
const all=q=>[...document.querySelectorAll(q)]
let path,screen,rows,worker,selected,chart,zoom=false,sets
const get=async name=>{
 const resp=await fetch(name+'.json')
 if(!resp.ok)throw Error(name+' returned '+resp.status)
 return resp.json()
}
const stats=a=>a.map(([x,y])=>'<span>'+x+' <b>'+y+'</b></span>').join('')
const read=el=>Number($(el).value)
const fail=message=>{$('fail').textContent=message;$('fail').hidden=false}
const settings=()=>({n:read('blocks'),k:read('capacity'),d:read('data'),c:read('retention'),miss:!!read('path')})
const samples={
 both:[2367,21,434,434,0],data:[2367,21,434,294,0],slot:[2367,21,294,434,0],
 cold:[2367,21,434,434,1],free:[2368,64,434,434,0],queue:[2368,64,434,434,1]
}
function preset([n,k,d,r,h]){
 for(const [el,v]of Object.entries({blocks:n,capacity:k,data:d,retention:r,path:h}))$(el).value=v
 submit()
}
function busy(does){
 $('cancel').disabled=!does
 $('go').textContent=does?'Restart':'Run simulator'
 $('result').setAttribute('aria-busy',does)
}
function cancel(){
 worker?.terminate();worker=null;busy(false)
 $('progress').textContent='Cancelled. Last completed run is shown if available.'
}
function submit(){
 if(!$('run').reportValidity()||!path)return
 const run=settings()
 worker?.terminate()
 busy(true)
 $('fail').hidden=true
 $('progress').textContent='Simulating each warp…'
 all('[data-sample]').forEach(el=>el.setAttribute('aria-pressed',String(
   [run.n,run.k,run.d,run.c,+run.miss].join(',')===samples[el.dataset.sample].join(','))))
 const current=new Worker(new URL('./worker.mjs',import.meta.url),{type:'module'})
 worker=current
 const finish=()=>{current.terminate();worker=null;busy(false)}
 current.onerror=e=>{if(worker===current){finish();fail(e.message||'Could not start the simulator.');$('progress').textContent='Simulation failed.'}}
 current.onmessage=({data})=>{
    if(worker!==current)return
    if(data.status){$('progress').textContent=data.status;return}
    finish()
    if(data.error){fail(data.error);$('progress').textContent='Simulation failed.';return}
    try{render(data.ref,data.out);$('progress').textContent='Complete · '+(data.out.feedback?'event by event':'checked against queue service')}
    catch(e){fail(e.message);$('progress').textContent='Consistency check failed.'}
 }
 current.postMessage({...run,path})
}
function cursor(){
 if(!chart)return
 const t=read('tick')
 $('cursorTime').textContent=f(t)
 const x=chart.position(t)-chart.left
 document.querySelector('#debt .cursorLine').setAttribute('transform','translate('+x+' 0)')
 $('cursor').innerHTML=selected.map((z,i)=>{
    const u=inspect(z,t)
    return '<div><b class="'+(i?'teal':'blue')+'">'+(i?'Selected':'Reference')+'</b> · '+f(u.r)+' reads · '+f(u.w)+' writes · <strong>'+f(u.debt)+'</strong> HBM ticks left</div>'
 }).join('')
}
function render(a,b){
 if(a.n!==b.n||a.window!==b.window||a.ticks===null||b.ticks===null)throw Error('Incomplete schedule.')
 const n=b.n,k=b.window,d=b.ready,r=b.retention
 const cert=[2367,2368].includes(n)&&((k===21&&(!b.miss||r===434))||(k===64&&d===r&&!b.miss))&&
    [294,434].includes(d)&&[294,434].includes(r)
 for(const x of [a,b]){
    const row=rows.find(y=>y[0]===n&&y[1]===k&&y[2]===x.ready&&y[3]===x.retention&&y[4]===Number(x.miss))
    if(row&&[x.ticks,x.latest,x.lastRead,x.l2,x.hbm].some((v,i)=>row[5+i]!==v))throw Error('This schedule differs from the C++ comparison.')
 }
 const tag=f(n)+' blocks · '+f(k)+' slots per SM'
 $('caption').textContent=tag+' · '+d+' ticks for data · '+r+' for the slot · '+(b.miss?'L2 → HBM':'L2 reads')
 const dt=b.ticks-a.ticks,dn=ns(b.ticks)-ns(a.ticks)
 $('times').innerHTML=[['Reference','blue',a.ticks,ns(a.ticks)],['Selected','teal',b.ticks,ns(b.ticks)],['Difference',c(dt),dt,dn]].map(([label,col,t,v],i)=>
    '<div><span>'+label+'</span><b class="'+col+'">'+(i===2?sign(t):f(t))+' <small>ticks</small></b><span>'+(i===2?sign(v):f(v))+' ns</span></div>').join('')
 $('counts').innerHTML=stats([['Instructions',f(b.grants)],['Reads',f(n*4)],['Writes',f(n*4)],['Longest read service',word(b.delay,'tick')]])
 const text=dt===0?'The grid finishes at the same tick.':'The selected grid finishes '+word(Math.abs(dt),'tick')+(dt<0?' earlier.':' later.')
 const end=b.drain>ceil(b.hbm)?'Local work sets the finish.':b.drain===ceil(b.hbm)?'Local work and HBM finish together.':'The last HBM response sets the finish.'
 $('reason').textContent=text+' '+end+' Local work ends at '+f(b.drain)+' and HBM at '+f(ceil(b.hbm))+'.'
 const kind=cert?'Lean covers these exact settings. ':'This is a simulation outside the two-grid Lean certificate. '
 $('witness').textContent=kind+(b.feedback?'The provisional schedule exceeded the shorter wait of '+f(b.limit)+' ticks. A full replay fed delayed responses back into warp selection. '+f(b.late)+' reads exceeded the shorter wait in the final run.':b.robust?'The queue bounds preserve this finish even if any subset of reads goes to HBM.':b.hitCertified&&!b.miss?'Every read fits both waits on L2. The finish survives every queue order at a tied tick.':'The selected memory order meets both waits. The wider bound does not certify every ordering and route.')
 selected=[a,b];chart=traceChart(a,b)
 $('debt').innerHTML=chart.html
 $('tick').max=chart.total;$('tick').value=a.origin[0]
 $('queueKey').textContent=tag+' · '+d+' / '+r+' · '+(b.miss?'HBM':'L2')
 $('edge').innerHTML=selected.map((z,i)=>'<tr><th class="'+(i?'teal':'blue')+'">'+(i?'Selected':'Reference')+'</th>'+[z.firstWrite,z.latest,z.origin[0],z.suffix,ceil(z.hbm)].map(t=>'<td>'+f(t)+'</td>').join('')+'</tr>').join('')
 cursor()
 $('result').hidden=false
}
function drawSweep(){
 const n=read('setN')
 $('setK').min=zoom?6:1
 const k=read('setK')
 sets=getLines(rows,n)
 $('kDisplay').textContent=k
 $('sweep').innerHTML=sweepChart(sets,k,zoom)
 const [a,b,h]=sets.map(s=>s[k-1])
 $('sweepStats').innerHTML=stats([['L2 · 294',f(a)],['L2 · 434',f(b)],['HBM · 434',f(h)]])
 $('sweepCompare').innerHTML='With L2 held fixed the delay changes time by <b class="'+c(b-a)+'">'+sign(b-a)+' ticks</b>. With HBM reads as well the change from the same reference is <b class="'+c(h-a)+'">'+sign(h-a)+' ticks</b>.'
 $('expandScale').setAttribute('aria-pressed',zoom)
 $('expandScale').textContent=zoom?'Show all slots':'Zoom from 6 slots'
}
function matrix(){
 const key=$('case').value,x=screen.details[key]
 const steps=[x.policy,x.cost,x.change]
 $('decompose').innerHTML=steps.map((n,i)=>'<div><span>'+['Order change','Added service','Total change'][i]+'</span><b class="'+c(n)+'">'+sign(n)+' <small>ticks</small></b></div>').join('')
 const a=x.order[0][0],b=x.order[3][0],end=x.order[3][3]
 $('explain').textContent='Start at '+f(a)+' ticks. Keep the cheaper service and follow the all-miss order to reach '+f(b)+'. With the same order, charging the all-miss service takes the finish to '+f(end)+' ticks. The rounded difference is '+sign(x.ns)+' ns.'
 document.querySelector('#matrix tbody').innerHTML=x.order.map((line,i)=>'<tr><th>'+['L2 · 294','L2 · 434','HBM · 294','HBM · 434'][i]+'</th>'+
    line.map((v,j)=>'<td class="'+(i===0&&j===0?'start':i===3&&j===0?'change':i===3&&j===3?'end':i===j?'dia':'')+'">'+f(v)+'</td>').join('')+'</tr>').join('')
}
function supply(mixed=false){
 if(mixed)$('sectorCount').value=347
 const n=read('sectorCount')
 const {per,pos,unused,need,peak,feasible}=footprints(n)
 all('[data-limit]').forEach(el=>el.setAttribute('aria-pressed',el.dataset.limit===(mixed?'mixed':String(n))))
 $('sectorOut').textContent=mixed?'347 on average':String(n)
 const sizes=Array.from({length:148},(_,i)=>mixed?21+(i<93):per)
 $('slotMap').innerHTML=sizes.map((k,i)=>'<i title="SM '+i+' · '+k+' slots" class="'+['orange','blue','teal','purple'][k-20]+'"></i>').join('')
 const installed=mixed?3201:pos
 $('slotMap').setAttribute('aria-label',mixed?'93 SMs at 22 positions, 55 at 21.':per+' slots on each of 148 SMs.')
 $('slotNumbers').innerHTML=stats([['Slots',f(installed)],['Unused sectors',f(mixed?140:unused)],['Slots short',f(mixed?0:need)],['Read ceiling',Math.min(7.67232,mixed?7.67232:peak).toFixed(6)+' TB/s']])
 $('slotClaim').textContent=mixed?'The same total budget now fits 3,201 slots. Allocate 352 sectors to 93 SMs and 336 to the other 55.':feasible?'The packet model can sustain its nominal bus rate. This statement assumes an unlimited supply of ready, independent reads.':'The window binds before the nominal bus rate. '+f(n%16)+' sectors per SM remain after packing '+word(per,'load')+'.'
}
function period(){
 const run=new Worker(new URL('./worker.mjs',import.meta.url),{type:'module'})
 const finish=note=>{run.terminate();$('period').disabled=false;$('periodResult').textContent=note}
 $('period').disabled=true;$('periodResult').textContent='Checking each issue and both queues…'
 run.onerror=()=>finish('The worker failed to run.')
 run.onmessage=({data})=>{
    if(data.error){finish(data.error);return}
    const z=data.period
    finish('Verified '+f(z.period)+' reads in '+f(z.ticks)+' ticks. Minimum reuse gap '+f(z.minReuse)+', minimum same-SM gap '+z.minPort+'.')
 }
 run.postMessage({type:'period'})
}
function hook(){
 $('run').onsubmit=e=>{e.preventDefault();submit()}
 $('cancel').onclick=cancel
 $('run').oninput=()=>{
   if(worker)cancel()
   $('progress').textContent='Run to apply these settings.'
   all('[data-sample]').forEach(el=>el.setAttribute('aria-pressed','false'))
 }
 all('[data-sample]').forEach(b=>b.onclick=()=>preset(samples[b.dataset.sample]))
 $('tick').oninput=cursor
 $('debt').onclick=e=>{if(chart){$('tick').value=xpos($('debt'),e,0,chart.total);cursor()}}
 $('setN').onchange=drawSweep;$('setK').oninput=drawSweep
 $('sweep').onclick=e=>{$('setK').value=xpos($('sweep'),e,zoom?6:1,64);drawSweep()}
 $('expandScale').onclick=()=>{zoom=!zoom;drawSweep()}
 for(const [node,route]of [['replayHit',0],['replayMiss',1]])$(node).onclick=()=>{
    preset([read('setN'),read('setK'),434,434,route]);$('experiment').scrollIntoView()
 }
 $('case').onchange=matrix
 $('sectorCount').oninput=()=>supply()
 all('[data-limit]').forEach(b=>b.onclick=()=>{
    if(b.dataset.limit!=='mixed')$('sectorCount').value=b.dataset.limit
    supply(b.dataset.limit==='mixed')
 })
 $('period').onclick=period
 const links=all('.rail a[href^="#"]')
 const update=()=>{
   const top=window.scrollY+150
   const here=links.findLast(a=>$(a.hash.slice(1)).getBoundingClientRect().top+window.scrollY<=top)||links[0]
   for(const a of links)if(a===here)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current')
 }
 window.addEventListener('scroll',update,{passive:true});update()
}
async function start(){
 ;[path,screen,rows]=await Promise.all(['cosh','screen','sweep'].map(get))
 if(path.length!==151||screen.cases!==1134||screen.faster!==17||rows.length!==1024)throw Error('The study data are incomplete.')
 for(const [label,x]of Object.entries(screen.details).sort((a,b)=>a[1].change-b[1].change||a[0].localeCompare(b[0]))){
    $('case').add(new Option(label+' · '+sign(x.change)+' ticks',label))
 }
 $('case').value='f16-cosh-2367'
 hook();matrix();supply();drawSweep();submit()
}
start().catch(e=>{fail('The simulator could not load. '+e.message);$('progress').textContent='Load failed.'})
