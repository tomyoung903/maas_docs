const el=k=>document.getElementById('dl'+k)
const write=(k,s)=>{el(k).textContent=s}
const tag=(t,c,s='')=>{const n=document.createElement(t);n.className=c;n.textContent=s;return n}
const num=x=>x.toLocaleString('en-US')
const pct=x=>(100*x).toFixed(2)+'%'
const us=x=>(x/1000).toFixed(3)
const labels=['Multiply · 64','Multiply · 1,024','RMSNorm · 64','RMSNorm · 1,024']
const choices=()=>({
  lag:el('Lag').valueAsNumber,
  posted:el('Release').value==='post',
  grouped:el('Delivery').value==='group',
  mask:[...el('Bits').querySelectorAll('input')].reduce((m,node,i)=>node.checked?m|(1<<i):m,0)
})
let worker,running=false,started=false,ref,selection,observer
function busy(v){
  running=v
  el('Inputs').disabled=v
  el('Run').disabled=v
  el('Run').textContent=v?'Running…':'Run four launches'
  el('Rows').setAttribute('aria-busy',v)
}
async function measurements(){
  if(!ref){
    const r=await fetch(new URL('./delay-observations.json',import.meta.url))
    if(!r.ok)throw Error('Could not load the measurements')
    const a=await r.json()
    if(a.length!==4)throw Error('Measurement count')
    ref=a.map(({samples,case:id},i)=>{
      if(samples.length!==31||id!==[60,61,72,73][i])throw Error('Measurement order')
      return samples.sort((a,b)=>a-b)[15]
    })
  }
  return ref
}
function show(rows,med){
  const y=rows.map(x=>x.ticks*125/254)
  const error=y.map((x,i)=>x/med[i]-1)
  const worst=Math.max(...error.map(Math.abs))
  const id=error.findIndex(x=>Math.abs(x)===worst)
  const scale=Math.max(...med,...y)*1.035
  const body=el('Rows')
  body.replaceChildren()
  for(const [i,s] of rows.entries()){
    const text=tag('div','dl-name',labels[i])
    text.append(tag('small','',num(s.ticks)+' ticks'))
    const pred=tag('span','dl-pred')
    pred.style.width=100*y[i]/scale+'%'
    const point=tag('span','dl-point')
    point.style.left=100*med[i]/scale+'%'
    const track=tag('div','dl-track')
    track.ariaHidden='true'
    track.append(pred,point)
    const line=tag('div','dl-line'+(id===i?' dl-worst':''))
    const delta=(error[i]===0?'':error[i]>0?'+':'−')+pct(Math.abs(error[i]))
    line.append(text,track,tag('span','',us(y[i])),tag('span','',us(med[i])),tag('b','',delta))
    body.append(line)
  }
  const r=rows[1],out=rows[3]
  write('Largest',pct(worst))
  write('Where',labels[id]+(error[id]<0?' ends early.':' ends late.'))
  write('Admit',num(r.first)+' ticks')
  write('Finish','Last transfer ends at tick '+num(r.service)+'.')
  write('Extra',num(out.bytes)+' bytes')
  write('Detail','The large RMSNorm launch issues '+num(out.grants)+' instructions. The last read starts at tick '+num(out.lastRead)+'.')
  write('Choices','Last run · '+num(selection.lag)+' extra ticks per read · '+(selection.posted?'posted stores':'held stores')+' · '+(selection.grouped?'grouped returns':'individual returns')+' · send on '+[1,2,3,4,5,6,7,8].filter(x=>x===8||((selection.mask>>(x-1))&1)).join(', '))
  el('Output').hidden=false
  write('State','Four runs scored')
  busy(false)
}
function fail(message){
  if(worker)worker.terminate()
  worker=null
  busy(false)
  write('State','Replay stopped')
  el('Error').hidden=false
  write('Error',message||'The browser could not start the CPU replay. The offline version is linked below.')
}
function start(){
  if(running||!el('Form').reportValidity())return
  started=true
  if(observer)observer.disconnect()
  selection=choices()
  el('Error').hidden=true
  const rows=[]
  busy(true)
  write('State','Reading instructions…')
  try{
    if(!worker)worker=new Worker(new URL('./delay-worker.mjs',import.meta.url),{type:'module'})
    worker.onerror=e=>fail(e.message)
    worker.onmessage=async({data})=>{
      if(data.error){fail(data.error);return}
      if(data.i!==rows.length){fail('Unexpected launch order');return}
      rows.push(data.result)
      if(rows.length!==4){write('State','Scheduled '+rows.length+' of 4');return}
      write('State','Reading measurements…')
      try{show(rows,await measurements())}catch(err){fail(err.message)}
    }
    worker.postMessage(selection)
  }catch(err){fail(err.message)}
}
el('Form').addEventListener('submit',e=>{e.preventDefault();start()})
el('Inputs').addEventListener('input',()=>{
  if(started&&!running)write('State','Run to update')
})
el('Form').addEventListener('reset',()=>{if(started&&!running)write('State','Run to update')})
if('IntersectionObserver' in window){
  observer=new IntersectionObserver(a=>{
    if(a.some(x=>x.isIntersecting)&&!started)start()
  },{rootMargin:'180px'})
  observer.observe(el('Form'))
}else start()
