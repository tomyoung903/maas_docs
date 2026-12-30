import {decisions,distribution,observed,contrast} from './packing-data.mjs'
const el=x=>document.getElementById('pack'+x)
const fmt=x=>Number(x).toLocaleString('en-US')
const ns=x=>(x/1000).toFixed(3)
const label=['Blockwise','Axis','MXFP8']
const unit={axis:'Axis',mx:'MXFP8',block:'Blockwise'}
const words={stream:'streaming',cold:'cold with sharing',resident:'resident'}
const policy=()=>el('Mode').value
const size=()=>el('Size').valueAsNumber
function add(p,name,txt,cl){
  const v=document.createElement(name)
  if(txt!=null)v.textContent=txt
  if(cl)v.className=cl
  p.append(v)
  return v
}
async function read(file){
  const r=await fetch(new URL(file,import.meta.url))
  if(!r.ok)throw Error('HTTP '+r.status)
  return r.json()
}
let worker=null,archive=null,active=null,measurements=null,unavailable=false
function cancel(why=''){
  if(worker)worker.terminate()
  worker=null
  el('Run').disabled=false
  el('Stop').hidden=true
  el('RunInfo').textContent=why
}
function flag(message=''){
  el('Error').textContent=message
  el('Error').hidden=!message
}
function board(id,q,n,at,fixed){
  const chart=el(id),s=distribution(q,at)
  chart.replaceChildren()
  const heading=add(chart,'div',null,'pack-cap')
  add(heading,'strong',fixed?'Two-block clusters':q.slots+' slots')
  add(heading,'span',q.workers+' active · '+s.peak+' max')
  const grid=add(chart,'div',null,'pack-bins')
  grid.style.setProperty('--workers',q.slots)
  grid.style.setProperty('--levels',Math.max(3,Math.ceil(n/q.workers),...distribution(q,n).counts))
  grid.setAttribute('role','img')
  grid.setAttribute('aria-label',q.workers+' clusters, '+at+' tasks assigned, '+s.full+' clusters have the largest count of '+s.peak)
  for(let j=0;j<q.slots;j++){
    const col=add(grid,'div',null,j<q.workers?'':'pack-unused')
    if(j>=q.workers){col.title='Unoccupied slot';continue}
    col.title='Cluster '+(j+1)+' · '+s.counts[j]+' assigned'
    for(let t=0;t<s.counts[j];t++)add(col,'i',null,s.z===j&&t===s.counts[j]-1?'pack-last':'')
  }
  add(chart,'div','Cluster '+(s.z+1)+' takes task '+at+' at tick '+fmt(s.tick)+'.','pack-turn')
  return s
}
function step(){
  if(!active)return
  const {plan:p}=active,n=p.n,at=Number(el('At').value)
  const a=board('Left',p.left,n,at,p.fixed)
  const b=board('Right',p.right,n,at,p.fixed)
  el('AtLabel').textContent=fmt(at)+' of '+fmt(n)+' tasks assigned'
  el('Prev').disabled=at===1
  el('Next').disabled=at===n
  el('Read').textContent=p.fixed?'Both schedules use the same two-block kernel. Neither four-block limit applies.':
    'The busiest cluster takes '+a.peak+' '+(a.peak===1?'task':'tasks')+' with 37 slots and '+b.peak+' with 33. '+
    (b.peak>a.peak?b.full+' of the 33 take the extra task.':'The two limits give the same maximum at this point.')
}
function showTable(){
  if(!active)return
  const {m,plan:p}=active
  const s=measurements?.get(m),v=s?observed(s):null
  const columns=[p.left,p.right,v]
  el('Rows').replaceChildren()
  for(let i=0;i<3;i++){
    const row=add(el('Rows'),'tr')
    add(row,'th',label[i]).scope='row'
    for(const d of columns){
      const cell=add(row,'td',d?ns(d.ns[i]):'—')
      if(d?.k===i){
        cell.className='pack-best'
        cell.setAttribute('aria-label',ns(d.ns[i])+' microseconds, fastest')
      }
    }
  }
  const old=p.left.k,j=p.right.k
  let text=old===j?'Both forecasts choose '+label[j]+'. ':'The lower limit switches the prediction from '+label[old]+' to '+label[j]+'. '
  if(!v)text+=unavailable?'Recorded results are unavailable.':measurements?'This size has no B300 measurement.':'Loading the separate B300 trials.'
  else{
    const gap=v.ns[j]-v.ns[v.k]
    if(gap)text+=label[v.k]+' wins on the B300. The 33-slot choice costs '+fmt(gap)+' ns more ('+(100*gap/v.ns[v.k]).toFixed(2)+'%). '
    else text+=label[j]+' also has the fastest B300 median. '
    const x=old!==j?old:j,y=old!==j?j:v.k
    if(x!==y){
      const {lo,hi}=contrast(v,x,y)
      if(lo>0||hi<0){
        const [u,w,g]=lo>0?[y,x,lo]:[x,y,-hi]
        text+='Even the slowest '+label[u]+' run beat the fastest '+label[w]+' run by '+fmt(g)+' ns.'
      }else{
        const better=s.rounds.filter(a=>a[y]<a[x]).length
        text+=label[y]+' beat '+label[x]+' in '+better+' of 41 rounds.'
      }
    }
  }
  el('Take').textContent=text
}
function draw(m,mode,row,local){
  const p=decisions(m,row)
  active={m,plan:p}
  el('Status').textContent=local?'Local simulation':'Lean archive'
  el('Context').textContent=fmt(m)+' rows · '+words[mode]+' · '+p.n+' axis tasks. '+
    (p.fixed?'The axis program uses pairs of blocks.':'A task covers up to 256 rows and 256 columns.')
  el('At').max=p.n
  el('At').value=p.n
  el('Body').hidden=false
  step()
  showTable()
}
function select(){
  cancel();flag()
  const m=size(),k=policy()
  el('Saved').value=archive?.[m]?String(m):''
  if(archive?.[m]){
    draw(m,k,archive[m][k],false)
    el('RunInfo').textContent='Saved Lean schedules · run again to check the shared decoder.'
  }else{
    active=null
    el('Body').hidden=true
    el('Status').textContent='Custom size'
    el('RunInfo').textContent=el('Size').checkValidity()?'Ready to run on this CPU.':'Use a multiple of 16 from 80 through 8,192.'
  }
}
function run(event){
  event.preventDefault()
  if(!el('Form').reportValidity())return
  select()
  const m=size(),mode=policy()
  const fail=text=>{cancel('Simulation stopped.');flag(text)}
  try{
    worker=new Worker(new URL('./packing-worker.mjs',import.meta.url),{type:'module'})
    el('Stop').hidden=false
    el('Run').disabled=true
    el('RunInfo').textContent='Loading untimed instructions…'
    worker.onerror=e=>fail(e.message||'The browser could not start the worker.')
    worker.onmessage=({data})=>{
      if(data.error){fail(data.error);return}
      if(!data.result){
        el('RunInfo').textContent=unit[data.unit]+(data.unit==='axis'&&m>256?' · '+data.slots+' slots':'')+' · '+fmt(data.count)+' grants'
        return
      }
      try{
        const row=data.result
        let msg=fmt(data.count)+' grants.'
        if(archive?.[m]){
          const base=archive[m][mode]
          for(const key of ['code','limited','limitedTicks','base','packed']){
            if(JSON.stringify(base[key])!==JSON.stringify(row[key]))throw Error('The local schedule disagrees with the saved '+key+' field.')
          }
          if(row.ticks[0]!==base.ticks[0]||row.ticks[1]!==base.ticks[1])throw Error('A non-MX clock changed.')
          const delta=row.ticks[2]-base.ticks[2]
          msg+=' '+(delta?'MXFP8 moved by '+(delta>0?'+':'')+delta+' ticks.':'All finish ticks match Lean.')
        }else msg+=' No archived schedule for this size.'
        draw(m,mode,row,true)
        cancel(msg)
      }catch(e){fail(e.message)}
    }
    worker.postMessage({m,mode})
  }catch(e){fail(e.message)}
}
async function initialize(){
  el('Form').onsubmit=run
  el('Stop').onclick=()=>cancel('Cancelled. No simulation is running.')
  el('Size').oninput=select
  el('Saved').onchange=()=>{
    el('Size').value=el('Saved').value
    select()
    if(!el('Saved').value)el('Size').focus({preventScroll:true})
  }
  el('Mode').onchange=select
  el('Examples').onclick=e=>{
    const b=e.target.closest('[data-size]')
    if(!b)return
    el('Size').value=b.dataset.size
    el('Mode').value=b.dataset.mode||'cold'
    select()
  }
  el('At').oninput=step
  el('Prev').onclick=()=>{el('At').stepDown();step()}
  el('Next').onclick=()=>{el('At').stepUp();step()}
  try{
    archive=await read('packing-schedules.json')
    for(const m of Object.keys(archive)){
      add(el('Saved'),'option',fmt(m)).value=m
    }
    el('Saved').disabled=false
    if(!worker)select()
  }catch(e){
    el('Status').textContent='No archive'
    el('RunInfo').textContent='The saved file did not load. You can still run a local simulation.'
  }
  try{
    const s=await read('tiles-results.json')
    measurements=new Map(s.samples.map(v=>[v.rows,v]))
  }catch(e){unavailable=true}
  showTable()
}
initialize().catch(e=>flag(e.message))
