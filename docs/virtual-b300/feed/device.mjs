import {headings,forecast,allowance,check} from './duplex.mjs'
const $=k=>document.getElementById(k)
const fmt=x=>x.toLocaleString('en-US')
const amount=x=>fmt(x)+(x===1?' tick':' ticks')
function table(rows){
  const t=$('duplexTimes')
  t.replaceChildren()
  rows.forEach((p,i)=>{
    const row=t.insertRow()
    if(i===2)row.className='focus'
    const h=document.createElement('th');h.scope='row';h.textContent=headings[i];row.append(h)
    for(const k of ['mbytes','cbytes','separate','common','serial'])row.insertCell().textContent=fmt(p[k])
  })
}
async function boot(){
  const resp=await fetch(new URL('duplex-plan.json',import.meta.url))
  if(!resp.ok)throw Error('Cannot load device protocol')
  const data=check(await resp.json())
  const fields=['pattern','client','matLoops','transferRatio']
  let mod
  function show(){
    const target=$('budget')
    target.className='note'
    try{
      if($('elapsed').validity.badInput)throw Error('Enter a nonnegative integer clock difference.')
      if(!$('elapsed').value){
        const a=allowance(mod.port,0,$('jitter').valueAsNumber)
        target.textContent=a.gap?'A clock difference below '+amount(a.gap)+' would contradict exclusive service with full demand at the stated error allowance. Count both endpoint ticks.':'With this error allowance even a zero clock difference cannot rule out the single port.'
        return
      }
      const a=allowance(mod.port,$('elapsed').valueAsNumber,$('jitter').valueAsNumber)
      const first=amount(a.capacity)+' available. '
      target.className=a.gap?'warning':'note'
      target.textContent=first+(a.gap?'The path falls short by '+fmt(a.missing)+' bytes. At full demand and a limit of 128 bytes per client per tick, at least '+amount(a.gap)+' must serve both clients.':'This interval is compatible with the capacity bound. It cannot confirm the service rule.')+' The smallest error allowance that removes the contradiction is ±'+amount(a.minError)+' per endpoint.'
    }catch(e){target.textContent=e.message}
  }
  function read(){
    const [p,k,m,r]=fields.map(id=>Number($(id).value))
    const c=m*r/2
    const i=data.tests.findIndex(t=>t.join(',')===[p,k,m,c].join(','))
    if(i===-1)throw Error('Unrecognized test')
    mod=forecast(m,c)
    const label=i===data.primary?'Primary case':'Case '+i
    $('caseSpec').textContent=label+' · '+fmt(mod.matrix)+' matrix commands and '+fmt(mod.client)+' transfer warp instructions. Full demand requires at least '+fmt(mod.port)+' port ticks.'
    table([forecast(m,0),forecast(0,c),mod])
    $('elapsed').value='';$('jitter').value='0'
    show()
  }
  for(const id of fields)$(id).onchange=read
  for(const id of ['elapsed','jitter'])$(id).oninput=show
  for(const id of ['separate','common','serial'])$('try'+id).onclick=()=>{$('elapsed').value=mod[id];show()}
  $('primaryDevice').onclick=()=>{
    for(const [i,k] of fields.entries())$(k).value=[3,0,1024,2][i]
    read()
  }
  read()
  $('duplexForm').disabled=false
}
boot().catch(e=>{$('caseSpec').textContent=e.message})
