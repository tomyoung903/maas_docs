import {derive,compare} from './spread.mjs'
const el=id=>document.getElementById('sp'+id)
const put=(id,v)=>{el(id).textContent=v}
const fmt=n=>n.toLocaleString('en-US',{maximumFractionDigits:2})
const dec=x=>Math.floor(x*100)/100
const ns=t=>fmt(t)+' ns'
function label(node,tag,txt){
  const a=document.createElement(tag)
  a.textContent=txt
  node.append(a)
}
function plot(m,z,rounded){
  const svg=el('Plot'),W=Math.max(276,Math.round(svg.getBoundingClientRect().width)),H=216
  svg.setAttribute('viewBox','0 0 '+W+' '+H)
  svg.replaceChildren()
  function item(tag,attrs,t){
    const nd=document.createElementNS('http://www.w3.org/2000/svg',tag)
    for(const [k,v] of Object.entries(attrs))nd.setAttribute(k,v)
    if(t!==undefined)nd.textContent=t
    svg.append(nd)
  }
  const left=40,right=W-10,bottom=H-26,top=8
  const x=l=>left+l*(right-left)/1500, y=v=>top+(3500-v)*(bottom-top)/1450
  const teal='var(--teal)',soft='var(--soft)',rust='#92421e'
  function text(u,v,t,fill=soft,align='middle',weight=500){
    item('text',{x:u,y:v,fill,'text-anchor':align,'font-weight':weight},t)
  }
  for(const t of [2200,2600,3000,3400]){
    item('line',{x1:left,y1:y(t),x2:right,y2:y(t),stroke:'#d3dfda'})
    text(left-7,y(t)+4,fmt(t),soft,'end')
  }
  const ticks=[0,...new Set(m.cross),1500]
  const value=l=>rounded?Math.floor(m.diff(l)*125/254):m.diff(l)*125/254
  item('rect',{x:x(ticks[1]),width:x(ticks[2])-x(ticks[1]),y:top,height:bottom-top,fill:teal,opacity:'.055'})
  for(const t of ticks){
    item('line',{x1:x(t),y1:bottom,x2:x(t),y2:y(value(t)),stroke:'#a2bbb4','stroke-dasharray':'3 4'})
    text(x(t),bottom+18,fmt(t),soft,t===0?'start':t===1500?'end':'middle')
  }
  const rows=Array.from({length:1501},(_,i)=>x(i).toFixed(2)+','+y(value(i)).toFixed(2))
  item('polyline',{points:rows.join(' '),fill:'none',stroke:teal,'stroke-width':2.8,'stroke-linejoin':'round'})
  for(const t of ticks.slice(1,3))item('circle',{cx:x(t),cy:y(value(t)),r:4,fill:teal})
  const caption=W>430?'Model floor  ':'Floor  '
  text(x(630),y(z.model)-12,caption+fmt(dec(z.model)),teal,'middle',650)
  item('line',{x1:left,x2:right,y1:y(z.gap),y2:y(z.gap),stroke:rust,'stroke-width':2,'stroke-dasharray':'7 4'})
  text(right-3,y(z.gap)-10,(z.count>1?'Largest B300 gap  ':'B300 gap  ')+fmt(z.gap),rust,'end',650)
}
async function load(name){
  const r=await fetch(new URL(name,import.meta.url))
  if(!r.ok)throw Error(name)
  return r.json()
}
async function start(){
  const m=derive(await load('five-code.json'))
  const obs=await load('multiply-observations.json')
  put('Info',m.instructions+' instructions · 2 sizes')
  el('Body').hidden=false
  const paint=()=>{
    const rounded=el('Clock').value==='round',all=el('Sample').value==='all'
    const target=Number(el('Target').value),z=compare(m,obs,all,rounded,target)
    put('Observed',ns(z.gap))
    put('Readings',all?'largest of 961 gaps':'between medians')
    put('Minimum',ns(dec(z.model)))
    put('Miss',dec(z.lower).toFixed(2)+'%')
    put('Desc','The bound reaches its lowest point at 295 ticks, stays flat through 963 and rises thereafter. The dashed line shows the measured increase.')
    plot(m,z,rounded)
    put('How',(all?'The most favorable comparison uses the fastest small run and the slowest large one. ':'')+
      ns(z.v)+' − '+ns(z.u)+' = '+ns(z.gap)+'. The two predictions must miss by at least '+
      ns(dec(z.model-z.gap))+' in total. Divide by the sum of both measured times to bound the larger relative error.')
    const width=el('Width')
    width.replaceChildren('Even with variable delays, the longest and shortest waits must differ by ')
    label(width,'strong','at least '+fmt(z.required)+' ticks')
    width.append(' to have a chance of meeting this target. That much variation may still fall short.')
    const box=el('Explain')
    box.replaceChildren()
    const [a,,b]=m.large.waves
    for(const [k,w] of [['Each full wave',a],['Last wave',b]]){
      label(box,'p',k+' transfers '+fmt(w.bytes)+' bytes, including '+fmt(w.reads)+' read bytes. It needs at least max('+
        fmt(w.full)+', '+fmt(w.reply)+' + L) ticks. Both terms include the 50 ticks before the first request.')
    }
    label(box,'p','The small run has two groups of SMs. On each of the four issue ports, the upper bounds before delay are '+
      m.small.waves[0].bill.map(a=>fmt(a[0])).join(' and ')+' ticks. Take the larger one and add L once.')
    label(box,'p','Subtracting gives at least '+fmt(m.minimum)+' ticks. Multiply by 125 / 254 ns per tick. '+
      (rounded?'Rounding up each launch separately can reduce the difference to the next lower whole nanosecond.':'The comparison uses the full fraction. The displayed lower bound is rounded down to two decimals.'))
    label(box,'p','The exact error bound for this comparison is '+fmt(z.excess)+' / '+fmt(z.den)+'. The displayed percentage is rounded down. One tick of variation in the read delay can reduce the lower bound on the increase by at most one tick before rounding.')
  }
  for(const id of ['Clock','Sample','Target'])el(id).addEventListener('change',paint)
  paint()
  let last=0
  new ResizeObserver(([entry])=>{
    const width=Math.round(entry.contentRect.width)
    if(width!==last){last=width;paint()}
  }).observe(el('Plot').parentElement)
}
start().catch(e=>{
  el('Body').hidden=true
  put('Info','Could not check the inputs. Use the CPU replay below.')
  console.error(e)
})
