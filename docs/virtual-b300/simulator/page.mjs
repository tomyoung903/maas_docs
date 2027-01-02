import {catalog,modes,preparation,sha} from './core/run.mjs'
import {names} from './names.mjs'
import {graph} from './chart.mjs'
const $=id=>document.getElementById(id)
const set=(id,t)=>{$(id).textContent=t}
const draw=(id,t)=>{$(id).innerHTML=t}
const num=x=>x.toLocaleString('en-US')
const us=x=>(x/1000).toFixed(3)
const sign=x=>(x>0?'+':'')+us(x)
const pct=x=>x.toFixed(2)+'%'
const middle=x=>[...x].sort((a,b)=>a-b)[6]
const select=(id,items)=>$(id).replaceChildren(...items.map(([k,v])=>new Option(v,k)))
const check=(x,msg='Unexpected input')=>{if(!x)throw Error(msg)}
const examples={
  sum:['at_sum',6048,11,'R1A'],norm:['at_layernorm',560,6,'R1A'],
  half:['v_rms8',560,19,'R1D'],unseen:['at_softmax',560,23,'R1A',48,64,12]
}
const schedules=[[0,0,0],...[16,32,40,48,56,64,72,88,104,144,320].map(x=>[0,x,0]),
  [0,0,0],[0,0,0],...[32,48,64].flatMap(x=>[[x,x,x],[x,x,0],[x,x,x/2]])]
const label=j=> j===23?'Custom scratch passes…':j===0?'No sweep':j<12?schedules[j][1]+' MiB sweep':
  j<14?'Delay · '+(j===12?'32,000':'100,000')+' cycles':
  '2 × '+schedules[j][0]+' MiB · '+['same','disjoint','half overlap'][(j-14)%3]
const short=j=> j===0?'0':j<12?''+schedules[j][1]:j<14?['32k','100k'][j-12]:
    schedules[j][0]+['S','D','H'][(j-14)%3]
const ruleNames={R1A:'R1A · primary',R1D:'R1D · fewer tags',R1N:'R1N · bypass',R1M:'R1M · fewer + bypass',
   R0A:'R0A · no floors',C1A:'C1A · shared queue',C1D:'C1D · shared + fewer',C0A:'C0A · shared, no floors',
   union:'Earlier · distinct tags',copies:'Earlier · replicated tags',hot:'Always warm'}
const ordered=[...modes,'union','copies','hot']
const alternatives=['hot','union','copies','R1D','C1A','R0A','R1M','R1N']
let programs,operators,db,worker,choice,queue=[],job=null,plans=new Map(),cache=new Map(),key=''
const inputs=['first','last','overlap']
function specification(){
  const op=$('operator').value,rows=Number($('rows').value),mode=$('mode').value,j=Number($('history').value)
  check(programs[op]?.inputs[rows]&&modes.includes(mode)&&Number.isInteger(j)&&j>=0&&j<=23)
  const [first,last,overlap]=j===23?inputs.map(k=>$(k).valueAsNumber):schedules[j]
  const prep=preparation(mode,first,last,overlap)
  const match=j<23?j:schedules.findIndex(([a,b,h])=>a===first&&b===last&&h===overlap)
  return {op,rows,mode,j,first,last,overlap,prep,match}
}
function setCase([op,rows,j,mode,a=48,b=64,h=12]){
  $('operator').value=op;$('rows').value=rows;$('mode').value=mode;$('history').value=j
  for(const [i,k]of inputs.entries())$(k).value=[a,b,h][i]
  change()
}
function link(s){
  const url=new URL(location.href)
  const {op,rows,j,mode,first,last,overlap}=s
  url.search=new URLSearchParams({op,rows,j,mode,...(j===23?{first,last,overlap}:{})})
  url.hash='run'
  return url.href
}
function getLink(){
  const u=new URLSearchParams(location.search)
  if(!u.size)return examples.sum
  const op=u.get('op'),rows=Number(u.get('rows')),j=Number(u.get('j')),mode=u.get('mode')
  if(!operators.includes(op)||!programs[op].inputs[rows]||!Number.isInteger(j)||j<0||j>23||!modes.includes(mode))return null
  const nums=j===23?inputs.map(k=>/^\d+$/.test(u.get(k)||'')?Number(u.get(k)):NaN):[]
  try{preparation(mode,...nums);return [op,rows,j,mode,...nums]}catch{return null}
}
async function copy(value,button){
  const old=button.textContent
  try{
    await navigator.clipboard.writeText(value);button.textContent='Copied'
    setTimeout(()=>{button.textContent=old},1800)
  }catch{set('progress','Copy this text manually — '+value)}
}
function describe(s){
  const {op,rows,mode,j,first,last,overlap,prep}=s
  const c=programs[op].inputs[rows]
  const type=op==='at_layernorm'?'Initial study': ['at_embedding','v_cache','v_mla_cache'].includes(op)?'Transfer · assumed indices':'Transfer'
  const prefix=(j===12||j===13)?'Elapsed delay does not alter this model. ':''
  set('plan',prefix+type+' · '+num(c.warps)+' warps · '+prep.distinct+' MiB distinct scratch · '+
       num(prep.tags)+' scratch tags after the capacity limit · '+num(prep.cap)+' slots')
  set('command','node predict.mjs '+op+' '+rows+(first?' --first '+first:'')+(last?' --sweep '+last:'')+
     (overlap?' --overlap '+overlap:'')+(mode==='R1A'?'':' --mode '+mode))
}
function stop(text='Stopped. Completed predictions remain available.'){
  if(worker)worker.terminate()
  worker=null;job=null;queue=[]
  status(text)
}
function status(msg){
  const busy=!!job
  $('stop').hidden=!busy;$('start').disabled=busy||!choice;$('all').disabled=busy||!choice
  $('start').textContent=busy?'Running…':'Run model'
  set('progress',msg)
}
function change(){
  if(job)stop('')
  $('custom').hidden=$('history').value!=='23'
  try{choice=specification()}catch(e){
    choice=null;status(e.message);set('plan','Use 0–320 MiB per pass and overlap no larger than the smaller pass.')
    for(const t of ['values','verdict','explain','observed','command'])$(t).hidden=true
    $('copy').disabled=$('share').disabled=true;return
  }
  $('copy').disabled=$('share').disabled=false
  for(const t of ['values','verdict','command'])$(t).hidden=false
  const s=choice,fingerprint=[s.op,s.rows,s.mode].join('/')
  if(fingerprint!==key){key=fingerprint;cache.clear();plans.clear()}
  describe(s);render()
  status(cache.has(s.prep.tags)?'Using the completed local simulation.':'')
}

function run(all){
  if(job||!choice)return
  const {op,rows,mode,first,last,overlap}=choice
  const todo=new Map()
  function request(a,b,h,force=false){
    const p=preparation(mode,a,b,h)
    if(!todo.has(p.tags)&&(force||!cache.has(p.tags)))todo.set(p.tags,{op,rows,mode,first:a,last:b,overlap:h})
  }
  request(first,last,overlap,!all)
  if(all)for(const v of schedules)request(...v)
  queue=Array.from(todo.values())
  if(!queue.length){status('All 23 histories are already simulated.');return}
  try{
    if(!worker){
      worker=new Worker(new URL('./core/worker.mjs',import.meta.url),{type:'module'})
      worker.onerror=event=>{if(event.currentTarget===worker)stop('Worker error. '+(event.message||'Use the offline version.'))}
      worker.onmessage=event=>{
        if(event.currentTarget!==worker||!job)return
        const {result,error,stage,op:program,rows:size}=event.data
        if(error){stop('Simulation failed. '+error);return}
        if(stage){status(job.prefix+stage+'…');return}
        try{
          check(program===job.op&&size===job.rows&&result.mode===job.mode&&result.prep.first===job.first&&result.prep.last===job.last&&result.prep.overlap===job.overlap,'Wrong request returned')
          if(cache.size){
            const old=cache.values().next().value
            for(const k of ['first','second','warm','features'])check(JSON.stringify(old[k])===JSON.stringify(result[k]),'Inconsistent reference')
            if(cache.has(result.prep.tags))check(JSON.stringify(cache.get(result.prep.tags).target)===JSON.stringify(result.target),'Inconsistent target')
          }
          cache.set(result.prep.tags,result)
          if(!cache.has(0))cache.set(0,{...result,target:result.warm,prep:preparation(result.mode),change:0})
          render()
          if(queue.length)next()
          else{
            job=null;status(plans.size===23?'All 23 histories complete.':'Local run complete.')
          }
        }catch(e){stop('Local check failed. '+e.message)}
      }
    }
    next()
  }catch(e){stop('Cannot start the browser worker. '+e.message)}
}
function next(){
  const target=queue.shift(),prefix=queue.length?'After this, '+queue.length+' more · ':''
  job={...target,prefix}
  status(prefix+'Starting local simulation…')
  worker.postMessage(target)
}
function record(){
  const {op,rows,j,match,prep}=choice,v=cache.get(prep.tags)
  return v?{op,rows,width:4096,...v,prep,history:j===23?'custom':label(j),recordedIndex:match}:null
}
function saveResult(){
  const r=record()
  if(!r)return
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob([JSON.stringify(r,null,2)+'\n'],{type:'application/json'}))
  a.download='b300-'+r.op+'-'+r.rows+'-'+r.mode+'-'+r.prep.first+'-'+r.prep.last+'-'+r.prep.overlap+'.json'
  a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)
}
function render(){
  if(!choice)return
  const {op,rows,mode,match}=choice,r=record()
  const trials=db?.trials[op][rows]
  const target=trials&&match>=0?trials[match]:null
  const measured=target?middle(target):null
  const actual=target?measured-middle(trials[0]):null
  const tile=(name,amount,detail,cls)=>'<div><span>'+name+'</span><b class="'+cls+'">'+amount+'</b><small>'+detail+'</small></div>'
  const time=t=>us(t)+' <small>µs</small>'
  const diff=r&&target?r.target.ns-measured:null
  draw('values',tile('Model · '+mode,r?time(r.target.ns):'—',r?num(r.target.ticks)+' ticks':'Run to calculate','blue')+
    tile('B300 · median',target?time(measured):'—',target?us(Math.min(...target))+'–'+us(Math.max(...target))+' µs':match<0?'Custom history · no trial':'See trial status','teal')+
    tile('Absolute time error',diff!==null?pct(100*Math.abs(diff)/measured):'—',diff!==null?sign(diff)+' µs model − chip':'Needs both times','orange'))
  $('explain').hidden=!r
  if(!r)set('verdict',target?'The chip changed by '+sign(actual)+' µs from no sweep. Run the model to compare.':'Only the model is available for this selection.')
  else{
    const {features:f,target:t,warm:w,prep:p}=r
    const a=t.ready+t.pending+t.miss
    check(a===f.reads&&t.writes===f.stores&&t.issues===f.issues)
    let message='Without a sweep the model takes '+us(w.ns)+' µs. Its predicted change is '+sign(r.change)+' µs.'
    if(target)message+=' The measured change is '+sign(actual)+' µs, a difference of '+us(Math.abs(actual-r.change))+' µs.'
    else if(match<0)message+=' No recorded experiment uses these exact passes. A different history can give the same modeled pressure.'
    const span='AD'.includes(mode[2])?f.tags:f.readTags
    if(span+p.tags<=p.cap&&p.tags>0)message+=' All '+num(span)+' target tags fit alongside the scratch tags in this model.'
    if(p.tags===p.cap)message+=' The scratch footprint evicts every target tag in the model.'
    set('verdict',message)
    draw('features',[[f.blocks,'blocks'],[f.waves,f.waves===1?'wave':'waves'],[f.issues,'warp instructions'],[f.requests,'memory instructions'],[t.evictions,'tag evictions']].map(([v,n])=>'<span><b>'+num(v)+'</b> '+n+'</span>').join(''))
    const parts=[[t.ready,'teal','ready'],[t.pending,'purple','pending'],[t.miss,'orange','missed']]
    const desc=parts.map(([v,c,n])=>num(v)+' '+n).join(' · ')
    $('split').setAttribute('aria-label','Read sectors — '+desc)
    draw('split',parts.map(([v,c])=>'<i class="'+c+'" style="flex:'+v+'"></i>').join(''))
    draw('breakdown','<span>Read sectors</span>'+parts.map(([v,c,n])=>'<span><i class="'+c+'"></i>'+num(v)+' '+n+(a?' · '+pct(v*100/a):'')+'</span>').join(''))
    draw('calls',[['First prime',r.first],['Second prime',r.second],['No sweep',w],['Target',t]].map(([n,c])=>
      '<tr><td>'+n+'</td><td>'+us(c.ns)+'</td>'+['ticks','ready','pending','miss','writes','evictions'].map(k=>'<td>'+num(c[k])+'</td>').join('')+'</tr>').join(''))
  }
  plans.clear()
  for(const [i,config]of schedules.entries()){
    const x=cache.get(preparation(mode,...config).tags)
    if(x)plans.set(i,x.target.ns)
  }
  if(trials){$('observed').hidden=false;chart()}
}

function pick(j){
  $('history').value=j;change()
  const b=$('selectHistory').querySelector('[data-pick="'+j+'"]')
  if(b)b.focus({preventScroll:true})
}
function chart(){
  const {op,rows,match}=choice
  const samples=db.trials[op][rows],ref=middle(samples[0]),delta=$('axis').value==='change'
  const v=samples.map((a,j)=>{
    const med=middle(a),gap=med-ref,paired=middle(a.map((x,k)=>x-samples[0][k]))
    const low=Math.min(...a),high=Math.max(...a)
    const b=plans.get(j)
    const forecast=b==null?null:b-(delta?plans.get(0):0)
    const v=delta?gap:med
    const lo=delta?(j?low-Math.max(...samples[0]):0):low
    const hi=delta?(j?high-Math.min(...samples[0]):0):high
    const title=label(j)+' · chip '+us(v)+' µs'+(b!=null?' · model '+us(forecast)+' µs':'')
    return {v,lo,hi,forecast,title,short:short(j),low,high,b,med,gap,paired}
  })
  set('chartName',names[op]+' · '+num(rows)+' rows')
  graph($('chart'),v,match,delta,pick)
  draw('selectHistory',v.map((p,j)=>'<button data-pick="'+j+'" title="'+p.title+'" aria-label="'+p.title+'" aria-pressed="'+(j===match)+'" class="'+(plans.has(j)?'done':'')+'">'+p.short+'</button>').join(''))
  draw('trials',v.map((p,j)=>'<tr class="'+(j===match?'focus':'')+'"><td><button data-pick="'+j+'">'+label(j)+'</button></td><td>'+us(p.med)+'</td><td>'+us(p.low)+'–'+us(p.high)+'</td><td>'+sign(p.gap)+'</td><td>'+sign(p.paired)+'</td><td>'+(p.b==null?'—':us(p.b))+'</td></tr>').join(''))
  set('raw',match<0?'This custom history has no recorded trial.':label(match)+' · retained target times in ns, by round — '+samples[match].join(' · '))
  set('caption',(match<0?'Custom passes are outside this chart.':v[match].title+'.')+' '+plans.size+' of 23 histories simulated. The first 12 labels are MiB, 32k and 100k are delays, S means the same scratch, D means disjoint and H means half overlap.'+
     (delta?' Whiskers use the full range of possible differences from the reference samples.':' Whiskers show minimum to maximum.'))
}
function score(){
  if(!db)return
  const s=db.sheets[$('scope').value],against=$('against').value,k=s.count*22,n=s.count*23
  draw('scores',ordered.map(m=>{
    const [mape,within,mae,delta,bias,paired]=s.scores[m]
    return '<tr class="'+(m==='R1A'?'mainRow':m===against?'focus':'')+'"><td>'+ruleNames[m]+'</td><td>'+pct(mape)+'</td><td>'+us(mae/n)+'</td><td>'+num(within)+' / '+num(n)+'</td><td>'+us(delta/k)+'</td><td>'+us(paired/k)+'</td></tr>'
  }).join(''))
  const {min,gain,max}=s.vs[against]
  const message=min>0?'R1A wins for every allowed timing.':max<0?'R1A loses for every allowed timing.':min===0&&max===0?'Both rules always tie.':'A strict winner is unresolved over these ranges.'
  set('gain','Across '+num(k)+' changes, the reduction in mean absolute error from '+ruleNames[against]+' to R1A is '+(gain/k).toFixed(2)+' ns. The tight range is '+(min/k).toFixed(2)+' to '+(max/k).toFixed(2)+' ns. '+message)
}

async function observations(){
  const response=await fetch(new URL('observed.json',import.meta.url))
  check(response.ok,'HTTP '+response.status)
  const bytes=await response.arrayBuffer()
  check(await sha(bytes)==='6a51c9b61a0ce56e55a3f17ff02351d79cb8c9d25667e6345d900fcbb759663b','Trial file digest')
  const data=JSON.parse(new TextDecoder().decode(bytes))
  check(JSON.stringify(data.inputs)===JSON.stringify(schedules),'History mismatch')
  for(const op of operators)for(const size of Object.keys(programs[op].inputs)){
    const a=data.trials[op][size]
    check(a.length===23&&a.every(r=>r.length===13&&r.every(x=>Number.isSafeInteger(x)&&x>0)),'Incomplete trials')
  }
  select('scope',[['transfer','Transfer · 37 operators'],['direct','Transfer · no index substitutions'],['proxy','Transfer · assumed indices'],['all','All 38 operators'],...operators.map(op=>[op,names[op]])])
  select('against',alternatives.map(m=>[m,ruleNames[m]]))
  $('against').value='copies'
  db=data
  score();render()
  $('boardStatus').hidden=true
  $('table').hidden=false
}
async function main(){
  programs=await catalog()
  operators=Object.keys(programs).sort((a,b)=>names[a].localeCompare(names[b],'en'))
  check(operators.length===38)
  const sizes=Object.keys(programs.at_sum.inputs)
  check(sizes.length===12&&operators.every(op=>JSON.stringify(Object.keys(programs[op].inputs))===JSON.stringify(sizes)))
  select('operator',operators.map(k=>[k,names[k]]))
  select('rows',sizes.map(t=>[t,num(Number(t))]))
  select('history',Array.from({length:24},(_,j)=>[j,label(j)]))
  select('mode',modes.map(m=>[m,m]))
  for(const id of ['operator','rows','history','mode'])$(id).onchange=change
  for(const id of inputs)$(id).oninput=change
  $('examples').onclick=e=>{const k=e.target.dataset.case;if(k)setCase(examples[k])}
  $('share').onclick=()=>copy(link(choice),$('share'))
  $('copy').onclick=()=>copy($('command').textContent,$('copy'))
  $('start').onclick=()=>run(false)
  $('all').onclick=()=>run(true)
  $('stop').onclick=()=>stop()
  $('json').onclick=saveResult
  $('axis').onchange=chart
  $('scope').onchange=$('against').onchange=score
  $('selectHistory').onclick=$('trials').onclick=e=>{if(e.target.dataset.pick!==undefined)pick(Number(e.target.dataset.pick))}
  const initial=getLink()
  $('box').hidden=false;$('load').hidden=true
  setCase(initial||examples.sum)
  if(!initial)status('This link has invalid settings. Showing the default.')
  let width=-1
  const ro=new ResizeObserver(([entry])=>{
    if(entry.contentRect.width!==width){
      width=entry.contentRect.width
      if(db&&choice&&width>0)chart()
    }
  })
  ro.observe($('chart'))
  window.addEventListener('pagehide',()=>stop(''))
  if(location.search===''&&initial)run(false)
  observations().catch(e=>{db=null;$('boardStatus').hidden=false;set('boardStatus','Cannot verify the measurements. '+e.message+' The model runs independently.')})
}
main().catch(e=>{$('load').hidden=false;set('load','Unable to initialize the local model. '+e.message+'. You can still download the offline version.')})
