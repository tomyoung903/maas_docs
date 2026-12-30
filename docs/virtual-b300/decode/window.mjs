// Exact, piecewise-constant result for the 16 x 8192 program.
export const edges=[0,131072,323072,350208,354304,360960,365056,372224]
export const ticks=[0,442119,442127,442192,442127,442192,442127,442119]
const first=315392,end=379904,px=x=>105+(x-first)/(end-first)*575
const us=n=>(n/1000).toFixed(3)+' µs',int=n=>n.toLocaleString('en-US')
const yOf=t=>t===442119?126:t===442127?114:18
export function resolve(capacity) {
  const bytes=BigInt(capacity)
  if(bytes<0n)throw new RangeError('Negative capacity')
  const i=edges.findLastIndex(x=>bytes>=x)
  return {i,t:ticks[i],ns:Math.ceil(1000*ticks[i]/2032)}
}
export function chartPath(){
  let path='M105 126'
  for(let j=2;j<edges.length;j++) path+=' H'+px(edges[j])+' V'+yOf(ticks[j])
  return path+' H680'
}
const el=id=>document.getElementById(id)
function start() {
  const bytes=el('atlasBytes'),box=el('atlasForm'),msg=el('atlasAnswer')
  el('plateauLine').setAttribute('d',chartPath())
  function show() {
    if(!box.reportValidity())return
    const c=BigInt(bytes.value),{t,ns}=resolve(c)
    let description=''
    if(!t) description=c<512n?'The first packet is too large.':'A partial write would be evicted.'
    else description=int(t)+' ticks · '+us(ns)+' · '+us(282081-ns)+' earlier than the fastest B300 trial.'
    const visible=c>=first&&c<=end
    msg.textContent=int(c)+' bytes. '+description+(visible?'':' This capacity lies outside the zoomed range.')
    const mark=el('capPoint'),axis=el('capRule')
    for(const node of [mark,axis])node.style.display=visible?'':'none'
    if(visible){
      const x=px(Number(c)),y=yOf(t)
      mark.setAttribute('cx',x);mark.setAttribute('cy',y)
      axis.setAttribute('d','M'+x+' 3V143')
    }
    for(const b of box.querySelectorAll('[data-atlas]'))b.setAttribute('aria-pressed',BigInt(b.dataset.atlas)===c)
  }
  box.addEventListener('submit',e=>{e.preventDefault();show()})
  for(const b of box.querySelectorAll('[data-atlas]'))b.onclick=()=>{bytes.value=b.dataset.atlas;show()}
  bytes.oninput=()=>{if(bytes.validity.valid)show();else msg.textContent='Enter a whole number of bytes.'}
  show()
}
async function loadInputs() {
  const result=await fetch('window.json')
  if(!result.ok)throw new Error('Unable to load comparisons.')
  const {rows,fields}=await result.json()
  const data=rows.map(r=>Object.fromEntries(fields.map((k,i)=>[k,r[i]])))
  const menu=el('shapePick'),plot=el('shapeBars'),desc=el('shapeInfo')
  for(const r of data)menu.add(new Option(r.batch+' × '+int(r.length),[r.batch,r.length].join(',')))
  function show(){
    const r=data[menu.selectedIndex]
    const lines=[['B300 median',r.median,'measured'],['Cache',r.ns,'primary'],['Flush',r.flush,''],['Stream',r.stream,''],['Local',r.local,'']]
    const max=Math.max(...lines.map(s=>s[1]))
    plot.replaceChildren()
    for(const [name,value,style]of lines){
      const b=document.createElement('span'),p=document.createElement('div'),i=document.createElement('i'),amount=document.createElement('span')
      b.textContent=name;i.style.width=value/max*100+'%';i.className=style;p.append(i)
      amount.textContent=us(value);plot.append(b,p,amount)
    }
    desc.textContent=r.samples+' physical trials from '+us(r.min)+' to '+us(r.max)+'. The cache forecast is '+(100*(1-r.ns/r.median)).toFixed(2)+'% below the median. The simulated reference evicts '+int(r.evictions)+' packets. Across '+int(r.pieces)+' verified intervals from '+int(r.low)+' to '+int(r.high)+' bytes, the issue log stays fixed. The individual range can extend beyond the checked region.'
    for(const b of document.querySelectorAll('[data-shape]'))b.setAttribute('aria-pressed',b.dataset.shape===menu.value)
  }
  menu.onchange=show
  for(const b of document.querySelectorAll('[data-shape]'))b.onclick=()=>{menu.value=b.dataset.shape;show()}
  menu.value='16,8192';show()
}
if(typeof document!=='undefined'){
  start()
  loadInputs().catch(e=>{el('shapeInfo').textContent='The comparison data did not load. Use the JSON download below.';console.error(e)})
}
