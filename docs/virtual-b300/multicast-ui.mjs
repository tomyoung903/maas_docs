import {orders,schedule,reconstruct} from './multicast.mjs'
const el=id=>document.getElementById('mc'+id)
const choices=orders(),cases=choices.map(schedule)
const bins=[...new Set(cases.map(x=>x.duration))].sort((a,b)=>a-b)
function bar(row,p,cls,title,content=''){
  const e=document.createElement('span')
  e.className=cls
  e.textContent=content
  e.style.left=(p.start/3.2)+'%'
  e.style.width=((p.end-p.start)/3.2)+'%'
  e.title=title+' · '+p.start+'–'+p.end
  row.append(e)
}
function activate([stream,cold]){
  const presets=[stream,choices.find(c=>schedule(c).duration===bins[1]),cold]
  const sliders=el('Rank')
  const values=el('Buckets')
  const list=el('Presets').querySelectorAll('button')
  const lanes=[el('Left'),el('Right')]
  const set=(id,s)=>el(id).textContent=s
  function draw(j){
    const {order,packets,waits,duration,idle,early}=cases[j]
    sliders.value=String(j)
    sliders.setAttribute('aria-valuetext','Order '+(j+1)+' of 70, '+duration+' ticks')
    set('Order',(j+1)+' / '+choices.length)
    set('Time',duration+' ticks')
    set('Status',order===stream?'Streaming trace':order===cold?'Reuse trace':'Constructed order')
    set('Slack',idle+' idle port-ticks')
    set('Delta',duration===bins[0]?'Minimum time':(duration-bins[0])+' ticks above minimum')
    const late=4-early
    set('Note',early+' private transfers precede the first multicast. '+(late===0?
      'Both ports finish their private work together. The four multicasts can follow without a gap.':
      (late===1?'One private packet still needs':'Two private packets still need')+
        ' the other port. The first multicast forces the two clocks to agree before that work can begin.'))
    el('Seq').replaceChildren()
    for(const [k,p] of packets.entries()){
      const b=document.createElement('span')
      b.textContent=p.tag
      b.className=p.both?'every':p.owner?'right':'left'
      b.title=p.tag+' → '+(p.both?'both ports':p.owner?'right port':'left port')
      el('Seq').append(b)
    }
    for(const [i,row] of lanes.entries()){
      row.replaceChildren()
      for(const w of waits)if(w.port===i)bar(row,w,'mcWait','Waiting')
      for(const p of packets)if(p.ports.includes(i))bar(row,p,p.both?'every':i?'right':'left',
        p.tag+' · '+p.bytes.toLocaleString('en-US')+' B',p.both?'':p.tag)
      row.setAttribute('aria-label',(i?'Right':'Left')+' port, '+packets.filter(p=>p.ports.includes(i)).map(p=>p.tag+' from '+p.start+' to '+p.end).join(', '))
      row.style.setProperty('--end',(duration/3.2)+'%')
    }
    list.forEach((b,i)=>b.setAttribute('aria-pressed',String(order===presets[i])))
    for(const [i,row]of Array.from(values.children).entries())row.classList.toggle('active',bins[i]===duration)
  }
  for(const ticks of bins){
    const n=cases.filter(x=>x.duration===ticks).length
    const b=document.createElement('button')
    b.type='button'
    b.style.setProperty('--frac',100*n/choices.length+'%')
    b.textContent=ticks+' ticks · '+n+' orders'
    b.addEventListener('click',()=>draw(cases.findIndex(x=>x.duration===ticks)))
    values.append(b)
  }
  list.forEach((b,i)=>b.addEventListener('click',()=>draw(choices.indexOf(presets[i]))))
  sliders.max=String(choices.length-1)
  sliders.addEventListener('input',()=>draw(Number(sliders.value)))
  draw(choices.indexOf(cold))
  el('Panel').hidden=false
}
async function load(){
  const response=await fetch(new URL('thin-ports.json',import.meta.url))
  if(!response.ok)throw Error()
  activate(reconstruct(await response.json()))
}
load().catch(()=>{el('Status').textContent='The trace could not be loaded. Download the replay below.'})
