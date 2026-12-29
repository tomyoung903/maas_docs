const $=k=>document.getElementById('rad'+k)
const fmt=x=>x.toLocaleString('en-US')
const us=x=>(x/1e3).toFixed(3)+' µs'
const pct=x=>(x>0?'+':'')+x.toFixed(2)+'%'
const choice=()=>({width:+$('Width').value,t:+$('Rows').value,bit:+$('Bit').value,mode:$('Link').value})
const buttons=[...document.querySelectorAll('[data-rad]')]
const range=(a,b)=>Array.from({length:b-a+1},(_,i)=>a+i)
const median=x=>[...x].sort((a,b)=>a-b)[Math.floor(x.length/2)]
const bits=x=>x.toString(2).padStart(32,'0')
function drawWords(p,q,bit){
  let str=''
  const segs=[[1,11],[12,22],[23,32]]
  for(const [i,data]of [null,bits(p),bits(q)].entries()){
    str+='<span class="rad-row">'+['Pass','8th','9th'][i]+'</span>'
    for(const [j,[a,b]]of segs.entries()){
      const active=bit>=a
      str+='<div class="rad-stripe'+(active?' read':'')+'">'
      if(!data)str+='<small>'+['1 · bits 1–11','2 · 12–22','3 · 23–32'][j]+'</small>'
      else str+=range(a,b).map(k=>'<span class="'+(k===bit?'rad-diff':'')+'">'+data[k-1]+'</span>').join('')
      str+='</div>'
    }
  }
  $('Bits').innerHTML=str
  $('Which').textContent=bit
  buttons.forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.rad===bit)))
  const pass=1+(bit>11)+(bit>22)
  $('Explain').textContent='Pass '+pass+' separates the keys. '+(pass===1?'The first 11 bits suffice.':pass===2?'The first 11 bits match.':'The first 22 bits match.')+' Bit 1 is the sign bit.'
}
function drawChart(rows,bit,k){
  const max=Math.max(...rows.map(v=>Math.max(v[k],v.hi)))
  const unit=(max>40000?15000:max>24000?10000:max>12000?5000:max>6000?2500:1500)
  const cap=Math.ceil(max*1.03/unit)*unit
  const x=i=>59+(i-3)*21.1,y=t=>206-182*t/cap
  let m='<title>Virtual and measured times in microseconds for the 30 input words.</title>'
  m+='<rect x="'+(x(bit)-10)+'" width="20" y="5" height="213" rx="5" fill="var(--chip)"/>'
  for(let a=0;a<=cap;a+=unit)m+='<path class="chip-grid" d="M46 '+y(a)+'H685"/><text x="39" y="'+(y(a)+4)+'" text-anchor="end">'+(a/1000)+'</text>'
  for(const a of [12,23])m+='<path d="M'+(x(a)-10.55)+' 8V207" fill="none" stroke="var(--soft)" opacity=".45" stroke-dasharray="4 5"/>'
  for(const v of ['measured',k]){
    const points=rows.map(z=>x(z.bit)+','+y(z[v])).join(' ')
    m+='<polyline points="'+points+'" stroke-width="2.3" fill="none" stroke="var(--'+(v===k?'teal':'ochre')+')" '+(v===k?'stroke-dasharray="5 3"':'')+'/>'
  }
  for(const z of rows){
    const j=z.bit,p=x(j)
    m+='<g transform="translate('+p+' 0)" data-point="'+j+'"><title>Bit '+j+' · model '+us(z[k])+' · median '+us(z.measured)+'</title>'
    m+='<path d="M0 '+y(z.hi)+'V'+y(z.lo)+'M-4 '+y(z.hi)+'h8M-4 '+y(z.lo)+'h8" stroke="var(--ochre)" stroke-width="1.6"/>'
    m+='<circle cy="'+y(z.measured)+'" r="'+(j===bit?5.4:3.3)+'" fill="var(--ochre)" stroke="var(--card)"/>'
    const side=j===bit?10:6.5
    m+='<rect x="'+(-side/2)+'" y="'+(y(z[k])-side/2)+'" width="'+side+'" height="'+side+'" fill="var(--teal)" stroke="var(--card)"/>'
    if([3,7,11,12,17,22,23,27,32].includes(j))m+='<text x="0" text-anchor="middle" y="232">'+j+'</text>'
    m+='<rect x="-10.5" width="21" y="2" height="235" fill="transparent"/></g>'
  }
  $('Plot').innerHTML=m
}
let seq=0,task,all,worker,waiting
async function load(name){
  const f=await fetch('./radix-'+name+'.json')
  if(!f.ok)throw Error('Could not open '+name)
  return f.json()
}
function immutable(){
  if(!all)all=Promise.all([load('model'),load('samples')]).then(([est,values])=>{
    if(est.length!==360||est.length!==values.length)throw Error('Incomplete archive')
    return est.map((v,i)=>{
      const m=values[i]
      if(v.t!==m.t||v.w!==m.w||v.bit!==m.bit||m.series.length!==23)throw Error('Mismatched observations')
      return {...v,measured:median(m.series),lo:Math.min(...m.series),hi:Math.max(...m.series)}
    })
  })
  return all
}
function error(e){
  $('Status').textContent='Replay stopped'
  $('Output').hidden=true
  $('Fail').textContent=e.message||String(e)
  $('Fail').hidden=false
}
async function display({data}){
  const {id,results}=data
  try{
    if(seq!==id)return
    if(data.error)throw Error(data.error)
    const {width,t,bit,mode}=choice()
    const archive=await immutable()
    if(seq!==id)return
    const points=archive.filter(a=>a.w===width&&a.bit===bit)
    if(points.length!==2)throw Error('No grid pair')
    const measure=mode==='stream'?'ns':'nsLocal'
    for(let j=0;j<2;j++){
      const a=results[j],b=points[j]
      if(a.stream.ns!==b.ns||a.local.ns!==b.nsLocal||a.stream.ticks!==b.ticks||a.local.ticks!==b.ticksLocal||
        a.stats.issues!==b.perCTA||a.stats.barriers!==b.barriers||a.stats.bank!==b.bank||a.stats.atoms!==b.atoms)
        throw Error('Browser replay disagrees with Lean')
    }
    const idx=Number(t===1184),run=results[idx],clock=run[mode],observed=points[idx],s=run.stats
    drawWords(run.pivot,run.ninth,bit)
    drawChart(archive.filter(v=>v.w===width&&v.t===t),bit,measure)
    $('Model').textContent=us(clock.ns)
    $('Real').textContent=us(observed.measured)
    $('Range').textContent='Range '+us(observed.lo)+' – '+us(observed.hi)
    $('Error').textContent=pct(100*(clock.ns/observed.measured-1))
    $('Count').textContent='One block issued '+fmt(s.issues)+' warp instructions and reached '+s.barriers+' block barriers. The grid ran for '+fmt(clock.ticks)+' simulated ticks.'
    const ratio=points[1].measured/points[0].measured
    $('Scale').innerHTML='<span>From 1 to 8 waves</span><b>Model '+(points[1][measure]/points[0][measure]).toFixed(2)+'×</b><b>GPU '+ratio.toFixed(2)+'×</b><span>'+us(points[0].measured)+' → '+us(points[1].measured)+'</span>'
    $('Winners').textContent='The eight selected column indices are '+[...run.ids].sort((a,b)=>a-b).join(', ')+'. The selected set is unchanged at every bit position for this width.'
    $('Detail').textContent='Per block, the interpreter tracked '+fmt(s.active)+' active lane instructions, '+fmt(s.atoms)+' atomic contributions and '+s.copies+' bulk '+(s.copies===1?'copy':'copies')+'. All output indices are distinct and their values match the corresponding input words.'
    $('Output').hidden=false
    $('Output').removeAttribute('aria-busy')
    $('Status').textContent='Browser and Lean agree'
  }catch(e){if(id===seq)error(e)}
}
function render(delay=0){
  const {width,bit}=choice(),id=++seq
  drawWords(0x3fffffff,0x3fffffff^(1<<(32-bit)),bit)
  $('Status').textContent='Executing 16 warps…'
  $('Output').setAttribute('aria-busy','true')
  $('Fail').hidden=true
  clearTimeout(task)
  task=setTimeout(()=>{
    try{
      if(!worker){
        worker=new Worker(new URL('./radix-worker.mjs?v=57',import.meta.url),{type:'module'})
        worker.onmessage=display
        worker.onerror=()=>error(Error('Worker unavailable. Try the CPU replay.'))
      }
      worker.postMessage({width,bit,id})
    }catch(e){error(e)}
  },delay)
}
function select(bit){$('Bit').value=bit;render()}
$('Bit').addEventListener('input',()=>render(68))
for(const k of ['Width','Rows','Link'])$(k).addEventListener('change',()=>render())
buttons.forEach(b=>b.addEventListener('click',()=>select(b.dataset.rad)))
$('Plot').addEventListener('click',e=>{
  const p=e.target.closest('[data-point]')
  if(p)select(p.dataset.point)
})
drawWords(0x3fffffff,0x3fffffff^(1<<20),12)
if('IntersectionObserver'in window){
  waiting=new IntersectionObserver(es=>{
    if(es.some(e=>e.isIntersecting)){waiting.disconnect();if(!worker)render()}
  },{rootMargin:'450px'})
  waiting.observe($('Bits'))
}else render()
