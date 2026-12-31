import {allow,describe,floor,mid,micro,percent,review} from './logic.mjs'
import {rules} from './sim.mjs'
const $=id=>document.getElementById(id)
const show=(id,x)=>{$(id).textContent=x}
const txt=(tag,s,cl)=>{const a=document.createElement(tag);a.textContent=s;if(cl)a.className=cl;return a}
const select=(id,options,current)=>{$(id).replaceChildren(...options.map(k=>new Option(String(k),String(k))));$(id).value=String(current)}
const num=x=>x.toLocaleString('en-US')
const scaled=(x,y)=>num(x)+' / '+num(y)+' = '+(x/y).toFixed(5)
const pp=x=>x.toFixed(2)+' pp'
const svgns='http://www.w3.org/2000/svg'
function markers(x,y,u,v){
  const svg=$('series'),h=192
  const top=Math.max(...x,...y,u,v)
  const stride=[2,4,5,10,15,20,25,30,40,50,100].find(n=>n*5000>=top*1.05)
  const scale=ns=>128+ns*578/(stride*5000)
  const desc='Device medians '+micro(mid(x))+' and '+micro(mid(y))+' microseconds. Model times '+micro(u)+' and '+micro(v)+' microseconds.'
  svg.replaceChildren()
  svg.setAttribute('aria-label',desc)
  function s(kind,attrs,value){
    const node=document.createElementNS(svgns,kind)
    for(const [k,w] of Object.entries(attrs))node.setAttribute(k,w)
    if(value!==undefined)node.textContent=value
    svg.append(node)
    return node
  }
  s('title',{},desc)
  for(let i=0;i<=5;i++){
    const a=scale(i*stride*1000)
    s('line',{x1:a,x2:a,y1:12,y2:h-32,stroke:'var(--line)'})
    s('text',{x:a,y:h-8,'text-anchor':'middle',fill:'var(--muted)'},String(i*stride))
  }
  s('text',{x:810,y:h-8,'text-anchor':'end',fill:'var(--muted)'},'µs')
  for(const [i,[name,series,n]] of [['B300 first',x,mid(x)],['B300 repeat',y,mid(y)],['Model first',null,u],['Model repeat',null,v]].entries()){
    const color=i<2?'var(--teal)':'var(--blue)',cy=24+i*36+(i>=2?10:0)
    s('text',{x:0,y:cy+5,fill:'#d6e1ed'},name)
    s('line',{x1:128,x2:scale(n),y1:cy,y2:cy,stroke:color,'stroke-opacity':0.35,'stroke-width':6})
    if(series){
      for(const [j,t]of series.entries()){
        const marker=s('circle',{cx:scale(t),cy:cy+(j%7-3)*2.5,r:2.7,fill:color,'fill-opacity':0.72})
        const tip=document.createElementNS(svgns,'title')
        tip.textContent='Trial '+(j+1)+' · '+num(t)+' ns'
        marker.append(tip)
      }
      s('line',{x1:scale(n),x2:scale(n),y1:cy-15,y2:cy-9,stroke:'white','stroke-width':2.5})
    }else s('circle',{cx:scale(n),cy,r:4.5,fill:color})
    s('text',{x:810,y:cy+5,fill:color,'text-anchor':'end'},micro(n)+' µs')
  }
}
let study,pairs,metrics
const cells=new Map(),scoreRows=new Map()
function key(){return [$('batch').value,$('length').value,$('board').value].join('-')}
function tolerance(){
  if(!study)return
  const t=Number($('tolerance').value)
  show('target',percent(t/100))
  let n=0
  for(const [id,btn]of cells){
    const r=pairs.proof[id],yes=allow(r,t)
    n+=Number(!yes)
    btn.classList.toggle('pass',yes)
    btn.setAttribute('aria-pressed',String(id===key()))
    const label='Batch '+r.shape.split('-')[0]+', '+r.shape.split('-')[1]+' tokens, board '+r.device+' · '+percent(floor(r),4)+(yes?' within target':' above target')
    btn.title=label;btn.setAttribute('aria-label',label)
  }
  show('reject',n+' fail');show('accept',(180-n)+' pass')
  $('fill').style.width=100*n/180+'%'
  const q=pairs.proof[key()]
  const [b,l]=q.shape.split('-')
  show('picked','Board '+q.device+' · '+b+' × '+num(Number(l))+' · '+percent(floor(q),4))
  show('reason',allow(q,t)?'The observed ranges allow this error.':'The least possible error exceeds the target.')
  for(const b of document.querySelectorAll('[data-limit]'))b.classList.toggle('set',Number(b.dataset.limit)===t)
}
function inputs(id){
  const [b,t,d]=id.split('-')
  $('batch').value=b;$('length').value=t;$('board').value=d
  render()
}
function render(){
  const id=key(),q=pairs.proof[id],rule=$('choice').value
  const [first,again]=pairs.times[q.shape][q.device],cold=mid(first),repeat=mid(again)
  const [u,v]=pairs.clocks[q.source][study.positions.get(rule)]
  const [b,t]=q.shape.split('-')
  show('pairname','Batch '+b+' · '+num(Number(t))+' tokens · Board '+q.device)
  show('observed',percent(100*(1-repeat/cold)))
  show('predicted',percent(100*(1-v/u)))
  show('gap_rule','Rule '+rule+' · '+micro(u)+' → '+micro(v)+' µs')
  show('distance',pp(100*q.gap[0]/q.gap[1]))
  markers(first,again,u,v)
  const [mx,my]=q.observed
  const [a,z]=q.extreme
  show('explain','Across all rules the most the model can save is '+percent(100*(1-z/a))+'. Even the slowest repeat saved '+percent(100*(1-my/mx))+' against the fastest first call. Their difference is the closest possible gap in percentage points.')
  $('samples').replaceChildren(...[first,again].map((s,j)=>txt('p',(j?'Repeat · ':'First · ')+s.join(' '),'trials')))
  show('modelRatio',scaled(z,a))
  show('sourceInfo','Rule '+q.rule+', using '+(q.units==='clocks'?'raw ticks.':'the times rounded up to nanoseconds.'))
  show('trialRatio',scaled(my,mx))
  show('equation','e ≥ (r − s) / (r + s) = '+num(q.minimum[0])+' / '+num(q.minimum[1])+' ≈ '+percent(floor(q),5))
  const c=q.scale[0]/q.scale[1]
  show('attain','One way to attain that limit for '+b+' × '+num(Number(t))+' on board '+q.device+' gives '+(a*c/1000).toFixed(5)+' µs for the first call and '+(z*c/1000).toFixed(5)+' µs for the repeat. Compare these with '+micro(mx)+' and '+micro(my)+' µs at the trial extremes. This construction uses the answers and serves only to prove the bound.')
  for(const [r,tr]of scoreRows)tr.classList.toggle('focus',r===rule)
  tolerance()
}
function grid(){
  const t=$('map'),head=t.createTHead(),row=head.insertRow()
  for(const z of ['Batch','Chip',...study.lengths])row.append(txt('th',z))
  const body=t.createTBody()
  for(const b of study.batches)for(const board of ['A','B']){
    const tr=body.insertRow()
    tr.append(txt('th',b),txt('th',board))
    for(const t of study.lengths){
      const id=[b,t,board].join('-'),q=pairs.proof[id]
      const btn=txt('button',floor(q).toFixed(2))
      btn.type='button'
      btn.addEventListener('click',()=>inputs(id))
      cells.set(id,btn);tr.insertCell().append(btn)
    }
  }
}
function table(){
  for(const k of metrics.rules){
    const t=metrics.score[k],r=t.both
    const row=$('scores').insertRow()
    const control=txt('button',k)
    control.title=describe(k)
    control.addEventListener('click',()=>{
      $('choice').value=k;render();$('simRule').value=k;updateDefinition()
      $('experiment').scrollIntoView({block:'start'})
    })
    row.insertCell().append(control)
    for(const item of [percent(t.archive.mape),percent(r.first.mape),percent(r.repeat.mape),r.sameDirection+' / 180',percent(r.predReduction),pp(r.ratioMAEPoints),r.ratioInRange+' / 180']){
      row.insertCell().textContent=item
    }
    scoreRows.set(k,row)
  }
}
function populate(){
  const {batches,lengths,largest,smallest}=study
  select('batch',batches,74);select('length',lengths,383);select('choice',rules,'1210')
  for(const k of ['board','batch','length','choice'])$(k).addEventListener('change',render)
  $('hardest').onclick=()=>inputs(largest)
  $('smallest').onclick=()=>inputs(smallest)
  $('tolerance').oninput=tolerance
  for(const b of document.querySelectorAll('[data-limit]'))b.onclick=()=>{$('tolerance').value=b.dataset.limit;tolerance()}
  $('rerun').onclick=()=>{
    $('simB').value=$('batch').value;$('simT').value=$('length').value
    $('simRule').value=$('choice').value;updateDefinition()
    $('form').requestSubmit()
  }
  grid();table();render()
}
let active
function updateDefinition(){show('definition',describe($('simRule').value))}
function stop(){
  if(active)active.terminate()
  active=null;$('go').disabled=false;$('cancel').disabled=true
}
function complete(data){
  const {cold,repeat,b,t,rule,q}=data
  const a=cold.ns,r=repeat.ns
  $('events').replaceChildren()
  for(const [name,x]of [['First',cold],['Repeat',repeat]]){
    const tr=$('events').insertRow()
    tr.append(txt('th',name))
    for(const v of [num(x.ticks),micro(x.ns),num(x.issues),num(x.miss),num(x.raisedMiss),num(x.writes)])tr.insertCell().textContent=v
  }
  const cut=cold.miss-repeat.miss
  show('arith','The repeat '+(cut>0?'avoided '+num(cut)+' sector misses':cut<0?'had '+num(-cut)+' extra sector misses':'had the same number of sector misses')+' and '+(cold.ticks===repeat.ticks?'finished at the same tick.':(cold.ticks>repeat.ticks?'finished earlier by ':'finished later by ')+num(Math.abs(cold.ticks-repeat.ticks))+' ticks. ')+(a===r?'':' The predicted saving is '+percent(100*(1-r/a),3)+'.'))
  const prog=b+'-'+q,exact=pairs?.times[b+'-'+t]
  const rec=pairs?.clocks[prog]?.[rules.indexOf(rule)]
  if(rec&&[a,r,cold.ticks,repeat.ticks].some((n,i)=>n!==rec[i]))throw Error('The replay differs from the recorded clock.')
  const note=rec?' The predicted clocks match the saved program.':''
  show('runtime','Completed batch '+b+', length '+num(t)+', rule '+rule+'.'+note)
  show('record',exact?'Device medians for this exact input in µs. '+['A','B'].map(j=>'Board '+j+' ran in '+micro(mid(exact[j][0]))+' and '+micro(mid(exact[j][1]))+'.').join(' '):'No exact device pair for this shape in the 90-shape study.')
  $('outputs').replaceChildren(txt('p','Template '+q+' · SHA-256'),txt('code',data.template,'hash'),
    txt('p','A delayed miss means the latency rule moved the predicted response past the end of sector service. Other work can still hide this delay.'))
  for(const [name,x]of [['First',cold],['Repeat',repeat]]){
    $('outputs').append(txt('p',name+' call · '+num(x.hit)+' ready hits · '+num(x.held)+' pending hits · '+num(x.sharedLoads)+' delayed shared reads · '+num(x.privateReads)+' private stack reads · '+num(x.fused)+' merged writes.'))
  }
  $('result').hidden=false
}
function simulate(e){
  e.preventDefault()
  stop()
  $('result').hidden=true
  const b=$('simB').valueAsNumber,t=$('simT').valueAsNumber,rule=$('simRule').value
  $('go').disabled=true;$('cancel').disabled=false
  const error=s=>{stop();show('runtime','Could not finish. '+s)}
  try{
    const runner=new Worker(new URL('./worker.mjs',import.meta.url),{type:'module'})
    active=runner
    show('runtime','Starting the worker…')
    runner.onerror=evt=>{if(active===runner)error(evt.message||'The worker did not start.')}
    runner.onmessage=({data})=>{
      if(active!==runner)return
      if(data.error)return error(data.error)
      if(data.stage){
        show('runtime',{loading:'Checking the untimed template…',cold:'Scheduling the first call…',repeat:'Scheduling the repeat with retained tags…'}[data.stage])
        return
      }
      stop()
      try{complete(data.result)}catch(ex){error(ex.message)}
    }
    runner.postMessage({b,t,rule})
  }catch(ex){error(ex.message)}
}
select('simRule',rules,'1210')
updateDefinition()
$('simRule').onchange=updateDefinition
$('form').onsubmit=simulate
$('cancel').onclick=()=>{stop();show('runtime','Simulation canceled.')}
window.addEventListener('pagehide',stop)
function navigate(){
  const nav=[...document.querySelectorAll('.rail a[href^="#"]')]
  let here=nav[0]
  for(const a of nav)if(document.querySelector(a.hash).getBoundingClientRect().top<=115)here=a
  for(const a of nav){
    if(a===here)a.setAttribute('aria-current','location')
    else a.removeAttribute('aria-current')
  }
}
window.addEventListener('scroll',navigate,{passive:true})
navigate()
async function read(url){
  const r=await fetch(url)
  if(!r.ok)throw Error('HTTP '+r.status+' for '+url)
  return r.json()
}
async function main(){
  ;[pairs,metrics]=await Promise.all([read('pairs.json'),read('metrics.json')])
  if(pairs.rules.join()!==rules.join())throw Error('Rule mismatch')
  study=review(pairs,metrics)
  populate()
  $('status').hidden=true
}
main().catch(err=>{
  show('status','Comparison failed to load. '+err.message+' You can still run the simulator.')
  $('status').classList.add('warning')
})
