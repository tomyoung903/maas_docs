import {prepare} from './grid.mjs'
import {sizes,programs,forecast,compare,median} from './history.mjs'
const $=k=>document.getElementById('hist'+k)
const fmt=x=>(x/1000).toFixed(3)
const us=x=>fmt(x)+' µs'
const err=x=>(x>0?'+':'')+x.toFixed(1)+'%'
function plot(points,selected,mode){
  const x=j=>69+j*83
  const top=Math.max(...points.flatMap(p=>[p[mode],p.high]))
  const unit=top>24000?10000:top>11000?5000:top>5200?2500:1000
  const end=Math.ceil(top*1.02/unit)*unit
  const y=t=>232-213*t/end
  const chosen=points[selected-1]
  let s='<title>Target time in microseconds after eight control sweeps. For '+selected*16+' MiB the model gives '+us(chosen[mode])+', the median is '+us(chosen.median)+'.</title>'
  s+='<rect x="'+(x(selected-1)-27)+'" y="8" width="54" height="225" rx="7" fill="var(--chip)"/>'
  for(let k=0;k<=end;k+=unit){
    s+='<text x="42" text-anchor="end" y="'+(y(k)+4)+'">'+k/1000+'</text><path class="chip-grid" d="M51 '+y(k)+'H669"/>'
  }
  for(const col of ['median',mode]){
    const d=points.map((p,j)=>[x(j),y(p[col])].join(',')).join(' ')
    s+='<polyline points="'+d+'" stroke-width="2.6" '+(col===mode?'stroke-dasharray="6 4"':'')+' class="'+(col===mode?'predicted':'measured')+'"/>'
  }
  points.forEach((p,j)=>{
    const center=x(j)
    s+='<g transform="translate('+center+' 0)" data-u="'+p.u+'"><title>'+16*p.u+' MiB · model '+us(p[mode])+' · measured '+us(p.median)+'</title>'
    s+='<path d="M0 '+y(p.high)+'V'+y(p.low)+'M-7 '+y(p.high)+'h14M-7 '+y(p.low)+'h14" class="measured" stroke-width="2"/>'
    s+='<circle cy="'+y(p.median)+'" r="5" fill="var(--ochre)" stroke="var(--card)"/>'
    s+='<rect x="-4.5" y="'+(y(p[mode])-4.5)+'" width="9" height="9" fill="var(--teal)" stroke="var(--card)"/>'
    s+='<text x="0" text-anchor="middle" y="256">'+16*p.u+'</text><rect x="-37" y="1" width="74" height="265" fill="transparent"/></g>'
  })
  $('Plot').innerHTML=s
}
function sequence(xs){
  return '<div class="hist-seq">'+xs.map(i=>'<b class="'+(i===0?'same':'')+'">'+('ABCDEFGH'[i])+'</b>').join('')+'</div>'
}
async function fetchData(name){
  const f=await fetch('./'+name+'.json')
  if(!f.ok)throw Error(name+' could not be loaded.')
  return f.json()
}
async function init(){
  const m=prepare(await fetchData('grid-ticks'))
  const plans=programs.map((_,i)=>sizes.map(n=>forecast(m,i,n)))
  const data=await fetchData('sweep-activity')
  if(data.length!==256)throw Error('Incomplete sweep')
  programs.forEach((p,i)=>$('Op').add(new Option(p,i)))
  sizes.forEach((v,i)=>$('Size').add(new Option(v+' MiB',i)))
  $('Size').value='2'
  $('Size').disabled=$('Op').disabled=false
  const draw=()=>{
    const mode=$('Rule').value,level=+$('Range').value
    const {arm,paired,wins,ratio}=compare(plans[+$('Op').value][+$('Size').value],data)
    const cell=arm[level-1]
    $('Value').value=level*16+' MiB'
    $('Trace').innerHTML=sequence(cell.seq[0])+'<strong>Prime</strong>'+sequence(cell.seq[1])+'<strong>Probe</strong>'
    $('Model').textContent=us(cell[mode])
    $('Real').textContent=us(cell.median)
    $('Error').textContent=err(100*(cell[mode]/cell.median-1))
    $('Explanation').textContent=(mode==='lru'?cell.size+' + '+16*level+' = '+cell.total+' MiB. '+(cell.hit?'This fits in 126.5 MiB, so the model expects every sector to hit.':'This exceeds 126.5 MiB, so the model expects every sector to miss.'):(mode==='stream'?'Every requested sector crosses the link.':'Every request pays only local service.'))+' The median time between the two launches was '+us(cell.elapsed)+'.'
    $('Pairs').textContent='At 128 versus 16 MiB, the median probe took '+ratio.toFixed(3)+'× as long. The probe ran longer in '+wins+' of 33 pairs. The median paired change was '+us(median(paired))+'.'
    $('Body').innerHTML=arm.map(r=>'<tr class="'+(r.u===level?'picked':'')+'"><td><button data-u="'+r.u+'">'+16*r.u+'</button></td><td>'+fmt(r[mode])+'</td><td>'+fmt(r.median)+'</td><td>'+fmt(r.low)+'–'+fmt(r.high)+'</td><td>'+fmt(r.elapsed)+'</td><td>'+fmt(r.idle)+'</td></tr>').join('')
    plot(arm,level,mode)
  }
  for(const name of ['Size','Op','Rule','Range'])$(name).oninput=draw
  for(const box of [$('Plot'),$('Body')])box.onclick=e=>{
    const a=e.target.closest('[data-u]')
    if(a){$('Range').value=a.dataset.u;draw()}
  }
  draw()
  $('Output').hidden=false
  $('Status').textContent='256 conditions · 8,448 observations'
}
function start(){init().catch(e=>{$('Fail').hidden=false;$('Fail').textContent=e.message;$('Status').textContent='Unavailable'})}
if('IntersectionObserver'in window){
  const o=new IntersectionObserver(rows=>{if(rows.some(r=>r.isIntersecting)){o.disconnect();start()}},{rootMargin:'1200px'})
  o.observe($('Title'))
}else start()
