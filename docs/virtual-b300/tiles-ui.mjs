import {programs,predict} from './tiles.mjs'
const el=name=>document.getElementById('fp'+name)
const set=(id,t)=>el(id).textContent=t
const labels=['Blockwise','Axis','MXFP8']
const sources=['vLLM · CUTLASS','vLLM · CUTLASS','FlashInfer']
const names={stream:'Streaming',cold:'Cold',resident:'Resident'}
const us=ns=>(ns/1000).toFixed(3)
const fmt=n=>n.toLocaleString('en-US')
const minIndex=a=>a.indexOf(Math.min(...a))
let data=null,current=1392,runs=[],network='loading'
const byRows=()=>data?.table.find(x=>x.rows===current)
function recalc(rows){
  const mode=el('Policy').value
  const codes=programs(rows)
  // The simulator receives no reference row and no measured time.
  const forecasts=codes.map(code=>predict(rows,code,mode))
  current=rows
  runs=forecasts
  el('N').value=rows
  render()
}
function render(){
  const mode=el('Policy').value
  const forecast=runs.map(x=>x.ns), pick=minIndex(forecast)
  const ref=byRows(),actual=ref?.actual
  if(ref&&!forecast.every((ns,j)=>ns===ref[mode][j]))throw Error('Schedule differs from Lean archive')
  const win=actual?minIndex(actual):-1
  const top=Math.max(...forecast,...(actual??[]))
  const status=ref?'41 rounds':network==='loading'?'Loading trials':'Simulation only'
  set('State',status)
  el('Size').value=ref?String(current):''
  const block=runs[pick]
  set('SizeLabel',fmt(current)+' × 2,048 · K = 4,096')
  const hp=(t,j)=>'<span class="fp-val'+(j?' fp-strong':'')+'">'+(t?us(t)+' µs':'—')+'</span>'
  const bar=(t,col)=>'<i class="fp-bar '+col+'" style="width:'+(100*t/top)+'%"></i>'
  el('Rows').innerHTML=runs.map((t,i)=>
    '<div class="fp-item"><div class="fp-label"><strong>'+labels[i]+'</strong><small>'+sources[i]+'</small></div>'+
    '<div class="fp-pair"><div>'+bar(t.ns,'sim')+'</div><div>'+(ref?bar(actual[i],'silicon'):'')+'</div></div>'+
    '<div class="fp-values">'+hp(t.ns,i===pick)+hp(actual?.[i],i===win)+'</div></div>').join('')
  const headline=labels[pick]+' is the model’s choice.'
  set('Take',!ref?headline+' '+(network==='loading'?'Checking the archive.':'No archived timing at this size.'):pick===win?
    labels[pick]+' wins in the model and on the B300.':
    'The model chooses '+labels[pick]+'. '+labels[win]+' wins on the B300. Choosing '+labels[pick]+' costs '+(100*(actual[pick]/actual[win]-1)).toFixed(2)+'% more time.')
  set('Stats',labels[pick]+' · '+fmt(block.tasks)+' tasks on '+fmt(block.workers)+' workers · '+block.stages+' stages · '+fmt(block.ticks)+' ticks · '+(block.hbm/1e6).toFixed(2)+' MB charged to HBM')
  set('Floor','Resident minimum for '+labels[pick]+' under the resource rules · '+fmt(block.ideal)+' ticks. Each worker needs '+fmt(block.job)+' ticks per task.')
  el('Confirm').hidden=!ref
  if(ref){
    const s=data.samples.find(x=>x.rows===current)
    const times=s.rounds.map(v=>v[win]),rounds=s.rounds.filter(t=>t[win]===Math.min(...t)).length
    const chosen=['resident','cold','stream'].map(k=>minIndex(ref[k]))
    let bound=''
    if(runs[0].sm===1){
      const bytes=current*4096*16+2048*4096*Math.ceil(current/runs[0].m)
      const available=8000*Math.max(...s.rounds.map(v=>v[0]))
      if(available<bytes)bound=' Blockwise alone requests '+(bytes/1e6).toFixed(2)+' MB of input tiles. Even its slowest run allows only '+(available/1e6).toFixed(2)+' MB at 8 TB/s.'
    }
    set('Confirm',labels[win]+' led or tied in '+rounds+' of 41 rounds. Its measured times ranged from '+us(Math.min(...times))+' to '+us(Math.max(...times))+' µs.'+
       (new Set(chosen).size===1&&pick!==win?' All three memory rules choose the same slower kernel.':'')+bound)
  }
  if(!data)return
  const sc=data.scores[mode]
  set('Rate',names[mode]+' · '+sc.exact+' of 32 winners · '+sc.within+' within 3% · '+sc.mape.toFixed(2)+'% mean absolute percentage error')
  for(const bt of el('Strip').children){
    const r=data.table[+bt.dataset.i],q=minIndex(r[mode])
    const regret=r.actual[q]/Math.min(...r.actual)-1
    const agree=['resident','cold','stream'].every(k=>minIndex(r[k])===q)
    bt.className='fp-tick '+(regret===0?'exact':regret<=.03?'near':'miss')+(agree&&regret?' forced':'')
    bt.setAttribute('aria-pressed',String(r.rows===current))
    const text=fmt(r.rows)+' rows · '+labels[q]+' · '+(regret?(100*regret).toFixed(2)+'% slower':'fastest')+(agree&&regret?' · all three rules miss':'')
    bt.title=text
    bt.setAttribute('aria-label',text)
  }
}
function showError(e){
  set('Error',e.message)
  el('Error').hidden=false
}
function attempt(n){
  el('Error').hidden=true
  try{recalc(n)}catch(e){showError(e)}
}
el('Form').onsubmit=e=>{e.preventDefault();attempt(el('N').valueAsNumber)}
el('Policy').onchange=()=>attempt(current)
el('Size').onchange=e=>{if(e.target.value)attempt(+e.target.value);else el('N').focus()}
el('Fault').onclick=()=>attempt(1392)
el('Inversion').onclick=()=>{el('Policy').value='cold';attempt(304)}
el('Capacity').onclick=()=>{el('Policy').value='stream';attempt(1120)}
el('Ready').hidden=false
attempt(current)
async function load(){
  const r=await fetch(new URL('./tiles-results.json',import.meta.url))
  if(!r.ok)throw Error('The B300 archive is unavailable. The calculator can still run.')
  data=await r.json()
  data.table.forEach((v,i)=>{
    el('Size').add(new Option(fmt(v.rows)+' rows',v.rows))
    const button=document.createElement('button')
    button.type='button'
    button.dataset.i=String(i)
    button.onclick=()=>attempt(v.rows)
    el('Strip').append(button)
  })
  el('Results').hidden=false
  el('Size').disabled=false
  network='ready'
  render()
}
load().catch(e=>{network='error';data=null;render();showError(e)})
