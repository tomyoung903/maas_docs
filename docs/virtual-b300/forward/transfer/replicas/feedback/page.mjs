import {designs,thresholds,evaluate,ps} from './measure.mjs'
import {challenge,observable,traces} from './minimum.mjs'
const $=id=>document.getElementById(id)
const fmt=(x,n=0)=>x.toLocaleString('en-US',{minimumFractionDigits:n,maximumFractionDigits:n})
const micro=t=>fmt(t/2032,3)+' µs'
const label=s=>(book.names[s].precision==='f16'?'FP16':'BF16')+' · '+s.replace(/^(bf16|f16)-/,'')
const tr=(a,c='')=>'<tr class="'+c+'"><th scope="row">'+a[0]+'</th>'+a.slice(1).map(x=>'<td>'+x+'</td>').join('')+'</tr>'
const table=(cols,body)=>'<div class="scroll"><table><thead><tr>'+cols.map(x=>'<th scope="col">'+x+'</th>').join('')+'</tr></thead><tbody>'+body+'</tbody></table></div>'
const metric=(title,s,info,c='')=>'<div>'+title+'<b class="'+c+'">'+s+'</b><span>'+info+'</span></div>'
const check=(v,m)=>{if(!v)throw Error(m)}
const files=async p=>{const r=await fetch(p);check(r.ok,'Unable to read '+p);return r.json()}
const show=v=>v.map(x=>fmt(x)).join(', ')
const service=['Whole','Split']
let book,jobs,active,choice=0,example=null
function options(){
  const key=$('op').value,n=Number($('n').value),layout=Number($('split').value),limit=Number($('count').value)
  check(Number.isInteger(n)&&n>=1&&n<=32768,'Set the grid to 1 through 32,768 blocks.')
  check(Number.isInteger(limit)&&limit>=1&&limit<=32,'Use 1 through 32 launches.')
  const id=book.names[key].path
  return {key,n,layout,limit,ordered:$('ordered').checked,
    q:{...book.programs[id],tiles:n},saved:jobs.find(x=>x.n===n&&x.program===id)}
}
function extend(trial,n){
  const out=trial.rows.slice(0,n)
  if(trial.cycle){
    const {prefix,period}=trial.cycle
    while(out.length<n)out.push(out[prefix+(out.length-prefix)%period])
  }
  return out
}
function explain(t,n){
  if(!t.cycle||t.rows.length>n)return 'No state repeat within '+n+(n===1?' launch':' launches')
  const {period,prefix}=t.cycle
  return period===1?'Fixed state after launch '+prefix:'Cycle of '+period+' after '+prefix+' launches'
}
function plot(rows,n){
  const w=870,h=247,start=70,end=834,top=16,bottom=210
  const max=Math.max(...rows.flat().map(r=>r.ticks/2032))
  const unit=10**(Math.floor(Math.log10(max))-1)
  const high=Math.ceil(1.08*max/(unit*4))*unit*4
  const x=i=>n===1?(start+end)/2:start+(end-start)*i/(n-1)
  const y=t=>bottom-(bottom-top)*t/2032/high
  let svg='<svg viewBox="0 0 '+w+' '+h+'" role="img" aria-label="Simulated kernel duration by launch. Whole transfers are blue and split transfers are orange. The table below gives exact values.">'
  for(let i=0;i<=4;i++){
    const v=high*i/4,p=bottom-(bottom-top)*i/4
    svg+='<line x1="'+start+'" y1="'+p+'" x2="'+end+'" y2="'+p+'" stroke="var(--line)"/><text x="'+(start-12)+'" y="'+(p+4)+'" text-anchor="end">'+fmt(v,Math.max(0,-Math.floor(Math.log10(unit))))+'</text>'
  }
  for(let j=0;j<n;j++){
    if(n<=16||j===n-1||(!(j%2)&&j!==n-2))svg+='<text x="'+x(j)+'" y="234" text-anchor="middle">'+(j+1)+'</text>'
  }
  for(const [i,a]of rows.entries()){
    const color=i?'#f6ad6b':'#72baff'
    const marks=a.map((v,j)=>x(j)+','+y(v.ticks)).join(' ')
    svg+='<polyline fill="none" stroke="'+color+'" stroke-width="'+(i?2.4:3.6)+'" points="'+marks+'" '+(i?'stroke-dasharray="8 4"':'')+'/>'
    for(const [j,v]of a.entries())svg+='<circle stroke="var(--bg)" stroke-width="1" fill="'+color+'" r="'+(i?3.8:5.9)+'" cx="'+x(j)+'" cy="'+y(v.ticks)+'"><title>'+service[i]+' · Launch '+(j+1)+' · '+fmt(v.ticks)+' ticks</title></circle>'
  }
  return '<div class="graphbox"><div class="leg"><span>Duration in µs</span><b>● Whole</b><b>● Split</b></div>'+svg+'</svg><div class="caption">Launch number · 2,032 MHz · common points overlap</div></div>'
}
function draw(x,results){
  const {limit:n,key,q}=x
  const rows=results.map(t=>extend(t,n))
  check(rows.every(a=>a.length===n),'Incomplete schedule')
  const view=Math.min(1,n-1)
  $('answer').innerHTML='<div class="compare">'+rows.map((a,i)=>metric(service[i]+' · Launch '+(view+1),micro(a[view].ticks),explain(results[i],n),i?'amber':'blue')).join('')+metric('Difference at launch '+(view+1),micro(Math.abs(rows[0][view].ticks-rows[1][view].ticks)),fmt(4*x.n*q.arity)+' read packets per launch')+'</div>'
  $('chart').innerHTML=plot(rows,n)
  const scalar=rows[1][view]
  const count=scalar.loads[1]+scalar.loads[2]
  $('actual').textContent=label(key)+' · '+fmt(x.n)+' blocks · '+fmt(q.path.length)+' instructions per warp. '+fmt(count)+' read packets miss exactly one half during launch '+(view+1)+' under the split rule.'
  const per=i=>rows[i].map(({ticks,loads,charged},j)=>tr([
    j+1,fmt(ticks),micro(ticks),fmt(loads[0]),fmt(loads[1]+loads[2]),fmt(loads[3]),fmt(charged/4096,3)])).join('')
  $('details').innerHTML='<details><summary>Inspect every launch and HBM charge</summary>'+rows.map((a,i)=>
    '<h3>'+service[i]+' transfers</h3>'+table(['Launch','Ticks','Time','Both hit','One miss','Both miss','HBM MiB'],per(i))).join('')+
    '<p class="caption">HBM traffic includes stores. Hit and miss counts are read packets. Entries after the first repeated state follow from the exact cycle.</p></details>'
}
function reset(){
  if(active)for(const w of active.workers)w.terminate()
  active=null
  $('play').textContent='Run locally'
}
function preview(){
  reset()
  for(const id of ['answer','chart','actual','details'])$(id).replaceChildren()
  try{
    const x=options()
    const j=x.layout*2
    if(x.saved&&x.limit<=12){
      draw(x,x.saved.trials.slice(j,j+2))
      $('live').textContent='Saved simulation · independently checked in both event orders'
    }else $('live').textContent='Custom run · choose Run locally to compute both sequences.'
  }catch(e){$('live').textContent=e.message}
}
function preset(name,n,scroll=false){
  $('op').value=name;$('n').value=n;$('count').value=12
  preview()
  if(scroll)$('run').scrollIntoView({block:'start'})
}
function run(){
  if(active){preview();$('live').textContent='Cancelled. '+$('live').textContent;return}
  const start=performance.now()
  const controller={workers:[],progress:['0','0'],results:[]}
  active=controller
  const fail=m=>{if(controller===active){reset();$('live').textContent='Replay failed. '+m}}
  try{
    const x=options()
    for(const id of ['answer','chart','actual','details'])$(id).replaceChildren()
    const note=()=>{$('live').textContent='Computing locally · Whole '+controller.progress[0]+' · Split '+controller.progress[1]+' · up to '+x.limit+' launches'}
    $('play').textContent='Cancel';note()
    for(const [i,r]of ['whole','split'].entries()){
      const w=new Worker(new URL('./worker.mjs',import.meta.url),{type:'module'})
      controller.workers.push(w)
      w.onerror=e=>fail(e.message||'Worker unavailable.')
      w.onmessage=({data})=>{
        if(active!==controller)return
        if(data.error){fail(data.error);return}
        if(data.progress){controller.progress[i]=data.progress;note();return}
        controller.results[i]=data;controller.progress[i]='done';note();w.terminate()
        const trials=controller.results
        if(!trials[0]||!trials[1])return
        try{
          const limit=Math.min(12,x.limit)
          if(x.saved)for(let j=0;j<2;j++){
            const a=extend(trials[j],limit),b=extend(x.saved.trials[x.layout*2+j],limit)
            check(a.length===limit&&b.length===limit,'Missing controls.')
            for(let u=0;u<limit;u++)check(a[u].ticks===b[u].ticks&&a[u].charged===b[u].charged&&
              String(a[u].loads)===String(b[u].loads),'Saved schedule differs at launch '+(u+1))
          }
          draw(x,trials)
          $('live').textContent='Computed locally in '+fmt((performance.now()-start)/1000,2)+' s · '+(x.ordered?'strict event order':'batched local steps')+
            (x.saved?' · matched both controls through launch '+limit:' · custom grid')
          reset()
        }catch(e){fail(e.message)}
      }
      w.postMessage({q:x.q,layout:x.layout?'contiguous':'alternating',service:r,limit:x.limit,ordered:x.ordered})
    }
  }catch(e){fail(e.message)}
}
function design(v){
  choice=v;example=null
  const d=designs[v]
  $('cold').setAttribute('aria-pressed',String(!v))
  $('warm').setAttribute('aria-pressed',String(!!v))
  $('testname').textContent=label(d.name)+' · '+fmt(d.n)+' blocks'
  $('markers').innerHTML=Array.from({length:12},(_,i)=>'<span class="'+(d.pick.includes(i+1)?'mark':'')+'">'+(i+1)+'</span>').join('')
  $('procedure').textContent='Start empty. Run '+d.pick.at(-1)+' launches in sequence and record '+show(d.pick.slice(0,2))+' and '+d.pick.at(-1)+'. The best pair uses '+d.pair.join(' and ')+'.'
  $('measure').innerHTML=d.pick.map((k,i)=>'<label for="value'+i+'">Launch '+k+'<input type="text" inputmode="decimal" maxlength="11" id="value'+i+'" placeholder="ns"></label>').join('')
  for(let i=0;i<3;i++)$('value'+i).oninput=()=>{example=null;assess()}
  assess()
}
function assess(){
  const d=designs[choice],job=jobs[d.index],low=+$('slow').value,high=+$('fast').value
  for(const k of ['plan','bounds','verdict','testtable'])$(k).replaceChildren()
  try{
    const E=ps($('error').value)
    check(E!==null,'Enter an error bound.')
    const {best,pair}=thresholds(choice,low,high,E)
    const how=best.separated?(pair.separated?'Two suffice':'Use three'):'No guarantee'
    const display=x=>x.possible?fmt(x.ns,3)+' ns':'No margin'
    $('plan').innerHTML='<div class="compare">'+metric('Worst-case test',how,best.separated?'At the entered error bound':'The models can overlap',best.separated?'teal':'amber')+
      metric('Three-reading limit',display(best),choice?'Same limit as 165 timings':'Same limit as 180 timings')+
      metric('Two-reading limit',display(pair),'Best pair in this menu')+'</div>'
    $('bounds').textContent='Error must be strictly below the limit. Displayed values are rounded. The decision uses exact integer arithmetic.'+
      (!best.possible?' At this clock spread even exact readings can overlap.':'')
    const times=[0,1,2].map(i=>ps($('value'+i).value))
    const r=evaluate(job,d.pick,times,low,high,E)
    if(!r.used){$('verdict').textContent='Enter readings or try a simulated example.';return}
    const summary=r.whole?(r.split?'Both still possible':'Only whole fits'):(r.split?'Only split fits':'Both rejected')
    $('verdict').innerHTML='<p><b>'+summary+'</b> · '+r.used+' of 3 supplied'+(example!==null?' · simulated example':'')+'</p>'
    const data=r.fits.map((item,j)=>tr([service[j%2],j<2?'Even / odd':'First 74 / last 74',
      item.feasible?'Fits':'Rejected',item.feasible?fmt(item.low,3)+' to '+fmt(item.high,3):'—'])).join('')
    $('testtable').innerHTML=table(['Transfer','SM layout','Decision','Possible offset, ns'],data)+
      '<p class="caption">The same offset must work for all supplied timings. Ranges are rounded to the nearest picosecond.</p>'
  }catch(e){if(!$('plan').hasChildNodes())$('plan').textContent=e.message;else $('verdict').textContent=e.message}
}
function demo(id){
  const d=designs[choice],job=jobs[d.index]
  example=id
  for(const [j,k]of d.pick.entries()){
    const t=id===null?'':id===2?[16000,24000,11000][j]:(job.ticks[id][k-1]*1000/2032+900).toFixed(3)
    $('value'+j).value=t
  }
  if(id!==null){
    $('slow').value=2032;$('fast').value=2032;$('error').value=100
  }
  assess()
}
function probe(){
  const word=$('word')
  $('steps').replaceChildren()
  try{
    const number=(t,max=999999)=>{
      check(/^[0-9]+$/.test(t.trim())&&Number(t)<=max,'Enter integer tags from 0 to 999,999 and a capacity from 0 to 32.')
      return Number(t)
    }
    const stack=s=>{
      const v=s.trim()?s.split(',').map(t=>number(t)):[]
      check(v.length<=32,'Use at most 32 integers in each stack.')
      return v
    }
    const c=number($('ways').value,32),k=number($('key').value)
    const a=stack($('left').value),b=stack($('right').value)
    const seq=challenge(c,k,a,b)
    const info=x=>x===null?'absent':'newer set {'+x.join(', ')+'}'
    const message=seq===null?'Equivalent for this tag':seq.length?'Touch '+seq.join(' → ')+', then probe '+k:'Probe '+k+' right now'
    word.innerHTML='<p><b>'+message+'</b></p><p class="caption">Left · '+info(observable(c,k,a))+' &nbsp; / &nbsp; Right · '+info(observable(c,k,b))+'</p>'
    const states=[a,b].map(s=>traces(c,k,s,seq||[]))
    const line=x=>'<span class="slots">'+x.stack.map(t=>'<i class="'+(t===k?'target':'')+'">'+t+'</i>').join('')+
      '<b class="'+(x.hit?'teal':'amber')+'">'+(x.hit?'Hit':'Miss')+'</b></span>'
    $('steps').innerHTML=table(['After touch','Left · probe '+k,'Right · probe '+k],
      states[0].map((item,j)=>tr([j===0?'Initial':item.tag,line(item),line(states[1][j])])).join(''))+
      '<p class="caption">'+(seq===null?'Every allowed continuation gives the same answer for this probe.':seq.length+' intervening '+(seq.length===1?'touch':'touches')+' required. The last observation is the first that distinguishes these states.')+' Probe results in the table do not update the stacks.</p>'
  }catch(e){word.textContent=e.message}
}
function clean(i){
  const inputs=[[4,7,'2, 3, 7, 8','2, 6, 7, 8'],[4,7,'2, 3, 7, 8','3, 2, 7, 9'],[6,9,'9','1, 9'],[3,7,'7, 3, 6','1, 2, 3']][i]
  for(const [j,id]of ['ways','key','left','right'].entries())$(id).value=inputs[j]
  probe()
}
async function init(){
  const [programs,data]=await Promise.all([files('../programs.json'),files('controls.json')])
  book=programs;jobs=data.jobs
  const keys=Object.keys(book.names).sort()
  check(keys.length===116&&keys.every(k=>/^[a-z0-9_-]+$/i.test(k)),'Invalid program index.')
  check(jobs.length===15&&data.totals.grants===2352736920&&data.totals.runs===310,'Invalid controls.')
  for(const item of jobs){
    check(item.trials.length===4&&item.names.every(n=>book.names[n].path===item.program),'Missing program.')
    for(const [i,r]of item.trials.entries()){
      const seq=extend(r,12)
      check(seq.length===12&&seq.every((v,j)=>v.ticks===item.ticks[i][j]&&v.loads.reduce((a,b)=>a+b,0)===4*item.n*item.arity),'Invalid launch table.')
    }
  }
  for(const d of designs)check(jobs[d.index].names.includes(d.name)&&d.n===jobs[d.index].n,'Invalid test shape.')
  $('op').innerHTML=keys.map(s=>'<option value="'+s+'">'+label(s)+'</option>').join('')
  $('cases').innerHTML=table(['Program','Blocks','Whole A','Split A','Whole B','Split B'],jobs.map((item,j)=>
    tr(['<button class="link" data-idx="'+j+'">'+label(item.names[0])+'</button>',fmt(item.n),...item.trials.map(t=>t.cycle?'Fixed at '+(t.cycle.prefix+1):'Open')])).join(''))+
    '<p class="caption">A uses even and odd SMs. B groups the first 74 and the last 74. Fixed gives the first launch in the certified period-one tail. Open means no repeated state through launch 12.</p>'
  $('play').onclick=run
  for(const id of ['op','n','split','count','ordered'])$(id).oninput=preview
  for(const id of ['slow','fast','error'])$(id).oninput=assess
  for(const id of ['ways','key','left','right'])$(id).oninput=probe
  $('cold').onclick=()=>design(0);$('warm').onclick=()=>design(1);$('clear').onclick=()=>demo(null)
  for(const b of document.querySelectorAll('[data-go]'))b.onclick=()=>preset(...b.dataset.go.split(','))
  for(const b of document.querySelectorAll('[data-demo]'))b.onclick=()=>demo(+b.dataset.demo)
  for(const b of document.querySelectorAll('[data-mhz]'))b.onclick=()=>{
    const [l,h]=b.dataset.mhz.split(',')
    $('slow').value=l;$('fast').value=h;assess()
  }
  for(const b of document.querySelectorAll('[data-probe]'))b.onclick=()=>clean(+b.dataset.probe)
  for(const b of document.querySelectorAll('[data-idx]'))b.onclick=()=>{
    const j=jobs[+b.dataset.idx]
    preset(j.names[0],j.n,true)
  }
  const nav=[...document.querySelectorAll('.rail a[href^="#"]')]
  function activeSection(){
    const best=nav.filter(e=>$(e.hash.slice(1)).getBoundingClientRect().top<125).at(-1)||nav[0]
    for(const e of nav)if(e===best)e.setAttribute('aria-current','location');else e.removeAttribute('aria-current')
  }
  preset('fmax',16192);design(0);probe()
  addEventListener('scroll',activeSection,{passive:true});activeSection()
  $('status').textContent=''
}
init().catch(e=>{$('status').textContent='Could not load the study. '+e.message;console.error(e)})
