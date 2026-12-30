import {intervals,order} from './writes.mjs'
const el=id=>document.getElementById(id)
function add(dest,tag,msg,cls){
  const node=document.createElement(tag)
  if(cls)node.className=cls
  if(msg!=null)node.textContent=msg
  dest.append(node)
  return node
}
const us=ns=>(ns/1000).toFixed(3)+' µs', N=n=>n.toLocaleString('en-US')
const duration=r=>r.ns
async function observations(){
  const res=await fetch('./chip-joint.json')
  if(!res.ok)throw new Error('Cannot load the measured times.')
  const all=await res.json()
  return [72,73].map(c=>{
    const row=all.find(r=>r.case===c)
    if(row.op!=='v_rms8'||row.samples.length!==31||row.d!==4096)throw new Error('Unexpected measurements.')
    return {size:row.t,median:[...row.samples].sort((x,y)=>x-y)[15]}
  })
}
function plot(results,observed){
  const rows=el('writeRows')
  rows.replaceChildren()
  results.forEach((r,i)=>{
    const {size,median}=observed[i],model=duration(r)
    const top=add(rows,'div',null,'write-meta')
    add(top,'b',N(size)+' rows')
    const detail=add(top,'span')
    add(detail,'strong',us(model));detail.append('  /  ');add(detail,'em',us(median))
    const bar=add(rows,'div',null,'write-track')
    bar.setAttribute('aria-hidden','true')
    add(bar,'i').style.width=(model/90)+'%'
    add(bar,'b').style.left='calc('+(median/90)+'% - 1.5px)'
  })
  const gap=duration(results[1])-duration(results[0]),actual=observed[1].median-observed[0].median
  el('writeGap').textContent=us(gap)
  el('writeTarget').textContent=us(actual)
  el('writeExcess').textContent='+'+us(gap-actual)
  const [small,large]=results
  el('writeNote').textContent='The small grid finishes at tick '+N(small.ticks)+' and the large one at tick '+N(large.ticks)+'. The last uninterrupted stretch of link traffic begins at ticks '+N(small.busy)+' and '+N(large.busy)+', respectively. The large grid sends '+N(large.requests)+' output sectors and '+N(large.request_bytes/32-large.requests)+' read sectors.'
}
function partition(mask){
  const bands=intervals(mask)
  const colors=[]
  const labels=el('writePartition')
  labels.replaceChildren()
  bands.forEach(([lo,hi],i)=>{
    const cls='wg'+i%4
    for(let q=lo;q<=hi;q++)colors[q]=cls
    add(labels,'span',lo===hi?'Store '+(lo+1):'Stores '+(lo+1)+'–'+(hi+1),cls)
  })
  const bytes=el('writeBytes')
  bytes.replaceChildren()
  const indices=Array.from({length:8},(_,i)=>order.indexOf(i))
  bytes.setAttribute('aria-label','In each group of eight addresses the bytes are written by stores '+indices.map(x=>x+1).join(', ')+', in address order.')
  for(let start=0;start<32;start+=8){
    const part=add(bytes,'div')
    indices.forEach((index,b)=>{
      const box=add(part,'span',index+1,colors[index])
      box.title='Byte '+(start+b)+' · store '+(index+1)+' · send after store '+(bands.find(([lo,hi])=>lo<=index&&index<=hi)[1]+1)
    })
  }
  return bands.length
}
function init(){
  const panel=el('writeNumbers'),fail=el('writeFail'),status=el('writeStatus')
  const presets=[...el('writePresets').querySelectorAll('button')],bits=[]
  let mask=0,serial=0,readings
  function warn(e){
    fail.hidden=false
    panel.hidden=true
    status.textContent='Replay unavailable'
    fail.textContent=(e.message||'Unable to run this program.')+' The CPU package below includes the same experiment.'
  }
  try{
    const worker=new Worker(new URL('./writes-worker.mjs',import.meta.url),{type:'module'})
    const draw=n=>{
      mask=n
      serial++
      panel.setAttribute('aria-busy','true')
      status.textContent='Replaying both sizes…'
      presets.forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.mask)===mask)))
      bits.forEach((b,i)=>{
        const send=((mask|128)>>i)&1
        b.replaceChildren()
        add(b,'b',i+1)
        b.append(send?'Send':'Hold')
        if(i<7)b.setAttribute('aria-pressed',String(!!send))
      })
      worker.postMessage({serial,mask})
    }
    for(let i=0;i<8;i++){
      const b=add(el('writeSteps'),i===7?'span':'button')
      bits.push(b)
      if(i===7){b.title='The last store always sends.';continue}
      b.type='button'
      b.setAttribute('aria-label','Send after store '+(i+1))
      b.addEventListener('click',()=>draw(mask^(1<<i)))
    }
    for(const b of presets){b.disabled=false;b.addEventListener('click',()=>draw(Number(b.dataset.mask)))}
    worker.onerror=warn
    worker.onmessage=async({data})=>{
      if(data.serial!==serial)return
      try{
        if(data.error)throw new Error(data.error)
        readings??=observations()
        const actual=await readings
        if(data.serial!==serial)return
        const count=partition(mask)
        plot(data.results,actual)
        status.textContent=count+(count===1?' transfer':' transfers')+' per sector'
        panel.hidden=false;fail.hidden=true;panel.setAttribute('aria-busy','false')
      }catch(e){if(data.serial===serial){readings=null;warn(e)}}
    }
    draw(0)
  }catch(e){warn(e)}
}
if('IntersectionObserver'in window){
  const watch=new IntersectionObserver(rows=>{
    if(rows.some(o=>o.isIntersecting)){watch.disconnect();init()}
  },{rootMargin:'700px'})
  watch.observe(el('writeTitle'))
}else init()
