import {joined,validate,string} from './design.mjs'
import {setDesign,setResults,setService} from './panels.mjs'
const $=s=>document.getElementById(s)
const fmt=n=>n.toLocaleString('en-US')
const us=n=>(n/1000).toFixed(3)+' µs'
function node(tag,value,cls=''){
  const b=document.createElement(tag)
  b.textContent=value;b.className=cls
  return b
}
function stat(id,rows){
  $(id).replaceChildren(...rows.map(([a,b])=>{
    const span=node('span',a+' ');span.append(node('b',b));return span
  }))
}
const same=(a,b)=>string(a)===string(b)
function renderTable(rows,center){
  const tab=$('grants').tBodies[0]
  tab.replaceChildren()
  for(const [i,a,b] of rows){
    const tr=tab.insertRow()
    tr.append(node('th',fmt(i)))
    for(const r of [a,b])for(const col of r.slice(0,4))tr.append(node('td',fmt(col)))
    if(!same(a,b))tr.classList.add('changed')
    if(i===center){
      tr.classList.add('focus')
      const labels=['warp','PC','issue','done','hazard release','external bytes','local finish']
      const diff=labels.flatMap((name,j)=>a[j]===b[j]?[]:[name+' '+fmt(a[j])+' → '+fmt(b[j])])
      $('grantInfo').textContent='Grant '+fmt(i)+' · '+(diff.length?diff.join(' · '):'All seven fields agree.')
    }
  }
  $('ordinal').value=center
  $('range').textContent='Choose a grant between 0 and '+fmt(Number($('ordinal').max))+'.'
}
function renderHash({code,layout,out}){
  const list=[['Program',code],['Port layout',layout]]
  for(const [side,t]of [['Separate',out.a],['Shared',out.b]]){
    list.push([side+' · '+fmt(t.head[2])+' grants',t.trace],[side+' · '+fmt(t.records)+' reservations',t.booking])
  }
  $('evidenceHashes').replaceChildren(...list.flatMap(([label,b])=>[node('p',label,'muted'),node('code',b,'hash')]))
}
function renderBars(bins,jump){
  const peak=Math.max(1,...bins.map(x=>x[0]))
  $('timeline').replaceChildren(...bins.map(([n,at],i)=>{
    if(n===0)return node('span','')
    const b=node('button','')
    b.style.setProperty('--v',Math.max(6,n*100/peak)+'%')
    b.title=fmt(n)+' differences · inspect grant '+fmt(at)
    b.setAttribute('aria-label','Part '+(i+1)+' of 64 · '+b.title)
    b.onclick=()=>jump(at)
    return b
  }))
  $('peak').textContent=bins.some(x=>x[0])?'Peak · '+fmt(peak)+' differences':'All decisions agree'
  $('histHelp').hidden=!bins.some(x=>x[0])
}
function timing(row,mode,modes){
  const a=row.ns[modes.indexOf(mode+'-stores')],b=row.ns[modes.indexOf(mode+'-together')]
  const diff=row.delta[mode]
  stat('times',[['Separate copies',us(a)],['Shared copies',us(b)],['B300 median',us(row.median)],['Shortfall',((1-b/row.median)*100).toFixed(2)+'%']])
  $('comparison').textContent='Archived result · '+fmt(diff.length)+' grants. '+(diff.delta?'The first difference is at grant '+fmt(diff.delta[0][0])+'.':'All seven fields agree for every grant.')
  $('trialSummary').textContent=fmt(row.observed.length)+' B300 trials · '+us(row.observed[0])+' to '+us(row.observed.at(-1))
  $('readings').textContent='Recorded durations in ns · '+row.observed.map(fmt).join('  ·  ')
  $('caseSummary').hidden=false
}
function replay(data,dict,options){
  const params=new URLSearchParams(location.search)
  const proposed=Number(params.get('case'))
  $('case').replaceChildren(...options())
  $('case').value=dict.has(proposed)?proposed:1067
  if(params.get('link')==='local')$('link').value='local'
  if(params.get('ports')==='shared')$('ports').value='shared'
  $('case').disabled=false
  let worker=null,selected,mode,busy=false,ready=false
  function stop(){
    worker?.terminate();worker=null;busy=false;ready=false
    $('execution').hidden=true;$('start').disabled=false
  }
  function select(){
    selected=dict.get(Number($('case').value));mode=$('link').value+'-'+$('ports').value
    stop()
    timing(selected,mode,data.modes)
    $('permalink').href='?case='+selected.id+'&link='+$('link').value+'&ports='+$('ports').value+'#replay'
    $('status').className='note'
    $('status').textContent='Select “Run both” to recompute this case and inspect individual grants.'
  }
  function fail(message){
    stop()
    $('status').className='warning'
    $('status').textContent='Replay stopped. '+message+' The archived comparison above is still available.'
  }
  function jump(index){
    const n=Number($('ordinal').max)
    if(!ready||!Number.isSafeInteger(index)||index<0||index>n){
      $('range').textContent='Enter a whole number from 0 to '+fmt(n)+'.';return
    }
    worker.postMessage({id:selected.id,mode,index})
  }
  function show(r){
    if(r.error)throw Error(r.error)
    if(r.status){$('status').textContent=r.status;return}
    if(r.index!==undefined){
      if(selected.mark?.ordinal===r.index){
        const g=selected.mark.grant,target=r.rows.find(x=>x[0]===r.index)
        if(!same(target,[r.index,g[mode+'-stores'],g[mode+'-together']]))throw Error('Marker mismatch')
      }
      return renderTable(r.rows,r.index)
    }
    if(!busy||r.id!==selected.id||r.mode!==mode)throw Error('Stale result')
    const {out}=r
    validate(out,selected,mode,data.modes)
    const {changes,pair,bins}=out,{delta,length}=pair
    $('status').className='note'
    $('status').textContent='Verified both schedules · '+fmt(out.a.head[0])+' ticks each · '+us(out.a.head[1])+' · both grant and reservation digests match.'
    $('change').textContent=fmt(changes)+' of '+fmt(length)+' grants differ'
    $('story').textContent=delta?'The first difference is at grant '+fmt(delta[0][0])+'. After grant '+fmt(delta[1][0])+', every recorded decision agrees again.':'Both models make the same decisions throughout the program. Their port reservation logs can still differ.'
    $('ordinal').max=length-1
    $('first').disabled=$('last').disabled=!delta
    $('first').onclick=()=>jump(delta[0][0])
    $('last').onclick=()=>jump(delta[1][0])
    const mark=selected.mark
    $('marker').hidden=!mark
    if(mark){
      $('marker').textContent='Marker '+fmt(mark.ordinal)
      $('marker').onclick=()=>jump(mark.ordinal)
    }
    renderHash(r);renderBars(bins,jump);renderTable(r.rows,r.focus)
    $('execution').hidden=false;busy=false;ready=true;$('start').disabled=false
  }
  function start(){
    stop();busy=true;$('start').disabled=true
    $('status').className='note';$('status').textContent='Starting replay…'
    try{
      worker=new Worker(new URL('worker.mjs',import.meta.url),{type:'module'})
      worker.onmessage=({data:r})=>{try{show(r)}catch(e){fail(e.message)}}
      worker.onerror=e=>fail(e.message||'Failed to start a module worker in this browser.')
      worker.postMessage({id:selected.id,mode})
    }catch(e){fail(e.message)}
  }
  $('start').onclick=start
  $('go').onclick=()=>jump($('ordinal').valueAsNumber)
  $('ordinal').onkeydown=e=>{if(e.key==='Enter')$('go').click()}
  for(const id of ['case','link','ports'])$(id).onchange=select
  for(const b of document.querySelectorAll('button[data-pick]'))b.onclick=()=>{
    $('case').value=b.dataset.pick;select()
  }
  select()
}
async function main(){
  const r=await fetch(new URL('audit.json',import.meta.url))
  if(!r.ok)throw Error('Audit data unavailable (HTTP '+r.status+')')
  const data=await r.json(),dict=joined(data)
  const rows=Array.from(dict.values())
  const options=()=>rows.map(({id,b,t})=>new Option('#'+id+' · '+b+' × '+fmt(t),id))
  const ui={$,node,stat,fmt}
  setResults(ui,rows,data.modes)
  setDesign(ui,dict,data.modes,options)
  replay(data,dict,options)
  if(location.hash&&document.getElementById(location.hash.slice(1)))document.getElementById(location.hash.slice(1)).scrollIntoView()
}
setService({$,stat,fmt})
main().catch(e=>{
  $('notice').hidden=false;$('notice').className='warning';$('notice').textContent=e.message
  $('status').textContent='Replay unavailable. Download the study below to run the checks locally.'
})
const links=Array.from(document.querySelectorAll('.rail a[href^="#"]'))
function highlight(){
  let name=links[0].hash
  for(const a of links)if($(a.hash.slice(1)).getBoundingClientRect().top<110)name=a.hash
  for(const a of links)if(a.hash===name)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current')
}
addEventListener('scroll',highlight,{passive:true});highlight()
