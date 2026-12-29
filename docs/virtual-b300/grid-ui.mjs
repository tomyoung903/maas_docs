import {prepare, predict, maxTiles} from './grid.mjs'
const $ = name => document.getElementById('wave' + name)
const text = (k, s) => { $(k).textContent = s }
const fmt = n => n.toLocaleString('en-US', {maximumFractionDigits:2})
const us = n => (n/1000).toFixed(3) + ' µs'
const loadJSON = async name => {
  const r = await fetch('grid-'+name+'.json')
  if (!r.ok) throw Error('Unable to load '+name)
  return r.json()
}
const exampleButtons = Array.from(document.querySelectorAll('[data-wave]'))
const batchButtons = Array.from(document.querySelectorAll('[data-wave-set]'))
let model, readings = {}, batch = 'fresh', full = false, selected = -1, points = [], screen = []
function unpack(rows) {
  return rows.map(({i,n,t,d,samples}) => {
    if (n*1024 !== t*d || !samples.length || samples.some(x=>!(x>0))) throw Error('Invalid observation')
    const sorted = samples.slice().sort((x,y)=>x-y)
    function percentile(p) {
      const rank = p*(sorted.length-1), low=Math.floor(rank)
      return sorted[low] + (rank-low)*(sorted[Math.ceil(rank)]-sorted[low])
    }
    return {i,n,t,d,count:samples.length,median:percentile(.5),p10:percentile(.1),p90:percentile(.9)}
  })
}
const mb = (i,n) => n * model.spec[i].sectors / 32768
const q = (i,n) => predict(model,i,n,$('Mode').value)
function draw(current) {
  const {i,bytes} = current
  const request = bytes/1048576
  const bound = full ? (model.spec[i].sectors===192 ? 384 : 256) : 144
  const maxX = Math.max(bound,Math.ceil(request/24)*24)
  const xmax = Math.min(maxTiles,Math.floor(maxX/mb(i,1)))
  const samples = new Set([1,current.n,xmax])
  for (let k=1;k<720;k++) samples.add(Math.ceil(xmax*k/720))
  if (xmax < 100000) for (let k=current.cap;k<=xmax;k+=current.cap) {
    samples.add(k); if(k<xmax) samples.add(k+1)
  }
  const visible=points.map((r,k)=>({...r,k})).filter(r=>mb(i,r.n)<=maxX)
  for (const r of visible) samples.add(r.n)
  const curve = [...samples].sort((a,b)=>a-b).map(n=>[mb(i,n),q(i,n).ns/1000])
  const peak = Math.max(...curve.map(v=>v[1]), ...visible.map(r=>r.median/1000))
  const delta = [1,2,3,4,5,6,8,10,12,15,20,25,30,40,50,80,100,200,300,400,500,600,750,1000].find(d=>4*d>=peak*1.03) || Math.ceil(peak/4)
  const x = v => 54 + 616*v/maxX, y = v => 269 - 242*v/(4*delta)
  let svg=''
  for (let j=0;j<5;j++) {
    const yy=y(j*delta),xx=x(j*maxX/4)
    svg += '<path d="M54 '+yy+' H670" stroke="var(--line)"/><text x="44" y="'+(yy+4)+'" text-anchor="end">'+fmt(j*delta)+'</text>'
    svg += '<text x="'+xx+'" y="295" text-anchor="middle">'+fmt(j*maxX/4)+'</text>'
  }
  const xx=x(request)
  svg+='<path d="M'+xx+' 19V269" stroke="#65726d" stroke-dasharray="4 4"/>'
  svg+='<path d="M'+curve.map(([a,b])=>x(a).toFixed(2)+' '+y(b).toFixed(2)).join('L')+'" stroke="var(--teal)" stroke-width="2.6" fill="none" stroke-linejoin="round"/>'
  screen=visible.map(r=>({x:x(mb(i,r.n)), y:y(r.median/1000),k:r.k}))
  for (const p of screen) svg+='<circle cx="'+p.x+'" cy="'+p.y+'" r="3.5" fill="var(--ochre)" fill-opacity=".83" stroke="var(--card)" stroke-width=".8"/>'
  const dot=(xx,yy,colour)=>'<circle cx="'+xx+'" cy="'+yy+'" r="6" stroke="var(--card)" stroke-width="2" fill="'+colour+'"/>'
  const chosen=points[selected]
  if (chosen) {
    svg+='<path d="M'+xx+' '+y(current.ns/1000)+' V'+y(chosen.median/1000)+'" stroke="var(--ochre)" stroke-width="2"/>'
    svg+=dot(xx,y(chosen.median/1000),'var(--ochre)')
  }
  svg+=dot(xx,y(current.ns/1000),'var(--teal)')
  $('Plot').innerHTML=svg
  $('Plot').setAttribute('aria-label', visible.length+' measurements and simulated durations up to '+fmt(maxX)+' MiB. '+fmt(current.n)+' blocks, predicted '+us(current.ns)+(chosen?', median '+us(chosen.median):', unmeasured'))
  $('Zoom').disabled=request>(model.spec[i].sectors===192?384:256)
  $('Zoom').setAttribute('aria-pressed',String(full))
  text('Zoom',$('Zoom').disabled?'Fit to selection':full?'Zoom in':'Show full range')
}
function show(n=Number($('Blocks').value),preferred) {
  const i=Number($('Op').value)
  let prediction
  try {prediction=q(i,n)}
  catch(e) {
    $('Error').hidden=false; text('Error',e.message)
    for (const k of ['Model','Real','Diff','Ops','Observed','Score']) text(k,'—')
    $('Plot').innerHTML=''; screen=[]; $('Pick').value=''; selected=-1
    $('Plot').setAttribute('aria-label','Enter a valid block count')
    return
  }
  $('Error').hidden=true
  if(Number($('Blocks').value)!==n)$('Blocks').value=n
  const set=readings[batch]
  points=(set||[]).filter(r=>r.i===i)
  selected=points.findIndex(r=>r.n===n && (preferred===undefined || r.t===preferred))
  if(selected<0)selected=points.findIndex(r=>r.n===n)
  const row=points[selected]
  for(const b of batchButtons)b.setAttribute('aria-pressed',String(batch===b.dataset.waveSet))
  for(const b of exampleButtons)b.setAttribute('aria-pressed',String(i===0 && Number(b.dataset.wave.split(',')[0])===n))
  $('Pick').replaceChildren(new Option(row?'Select a shape':set?'No observation at this size':'Measurements unavailable',''),
    ...points.map((v,j)=>new Option(fmt(v.t)+' × '+fmt(v.d)+' · '+fmt(v.n)+' blocks',j)))
  $('Pick').options[0].disabled=true
  $('Pick').value=row?String(selected):''
  $('Pick').disabled=!points.length
  $('Prev').disabled=selected===0 || !points.length
  $('Next').disabled=selected===points.length-1 || !points.length
  const {ns,ticks,bytes,full:filled,rest}=prediction
  text('Model',us(ns))
  text('Real',row?us(row.median):'—')
  const signed=row?(ns/row.median-1)*100:null
  text('Diff',row?(signed>0?'+':'')+signed.toFixed(1)+'%':'—')
  text('Ops',fmt(filled)+' full waves + '+fmt(rest)+' blocks · '+fmt(ticks)+' ticks · '+fmt(bytes/1048576)+' MiB requested')
  text('Observed',row?fmt(row.count)+' samples · p10 to p90 of '+us(row.p10)+' to '+us(row.p90)+'. A positive error means the model ran slower.':
    set?'This size has no recorded duration. The model still gives a prediction.':'Only predictions are available for this set.')
  if(points.length){
    const errors=points.map(r=>Math.abs(q(r.i,r.n).ns/r.median-1)*100)
    const average=errors.reduce((a,b)=>a+b,0)/errors.length
    text('Score','Across all '+points.length+' shapes of this kernel, mean absolute percentage error is '+average.toFixed(2)+'% and '+errors.filter(e=>e<=10).length+' predictions fall within 10%.')
  } else text('Score','Independent simulated wave costs loaded.')
  draw(prediction)
}
function pick(k) {
  const r=points[k]
  if(r)show(r.n,r.t)
}
async function start(){
  try{
    model=prepare(await loadJSON('ticks'))
    $('Body').hidden=false
    show()
  }catch(e){text('Status','Simulation unavailable');text('Error',e.message);$('Error').hidden=false;return}
  text('Status','16,576 Lean runs')
  $('Op').onchange=()=>show()
  $('Mode').onchange=()=>show(undefined,points[selected]?.t)
  $('Blocks').oninput=()=>show()
  $('Zoom').onclick=()=>{
    full=!full
    const r=points[selected],n=Number($('Blocks').value)
    show(n,r?.t)
  }
  $('Pick').onchange=()=>pick(Number($('Pick').value))
  $('Prev').onclick=()=>pick(selected<0?points.length-1:selected-1)
  $('Next').onclick=()=>pick(selected+1)
  for(const b of batchButtons)b.onclick=()=>{batch=b.dataset.waveSet;show()}
  for(const b of exampleButtons)b.onclick=()=>{
    $('Op').value='0';$('Mode').value='stream'
    const [n,t]=b.dataset.wave.split(',').map(Number)
    show(n,batch==='fresh'?n:t)
  }
  $('Plot').onclick=e=>{
    if(!screen.length)return
    const at=new DOMPoint(e.clientX,e.clientY).matrixTransform($('Plot').getScreenCTM().inverse())
    const dist=p=>Math.hypot(p.x-at.x,p.y-at.y)
    const nearest=screen.reduce((a,b)=>dist(a)<dist(b)?a:b)
    if(dist(nearest)<28)pick(nearest.k)
  }
  await Promise.all(['fresh','activity'].map(async key=>{
    try{readings[key]=unpack(await loadJSON(key))}
    catch(e){readings[key]=null}
    if(batch===key)show(undefined,points[selected]?.t)
  }))
}
start()
