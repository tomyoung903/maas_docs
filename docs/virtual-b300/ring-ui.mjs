const el=k=>document.getElementById('ring'+k)
const f=n=>n.toLocaleString('en-US')
const options=()=>({id:+el('Program').value,stream:el('Mode').value==='stream',poll:el('Wait').value==='test'})
const current=()=>Object.values(options()).join('/')
const showError=err=>{
  el('Result').hidden=true
  el('Status').textContent='Unavailable'
  el('Error').textContent=String(err)
  el('Error').hidden=false
}
let run=null,observations
function draw(){
  if(!run)return
  const {ticks,transfers,atoms,activity,misses}=run
  const i=+el('Tile').value-1
  const a=transfers[2*i],b=transfers[2*i+1],m=atoms[4*i],n=atoms[4*i+3]
  const L=104,R=742,K=(R-L)/ticks,x=t=>L+t*K
  const top=91,H=top+activity.length*13
  const gap=Math.max(a[3],b[3])
  const title='Slice '+(i+1)+' starts matrix service at tick '+f(m[0])+'. Final tick '+f(ticks)+'.'
  let svg='<title id="ringCaption">'+title+'</title>'
  for(let j=0;j<=4;j++){
    const t=Math.round(j*ticks/4)
    svg+='<path d="M'+x(t)+' 23V'+H+'" stroke="#d8dfda"/><text x="'+x(t)+'" y="15" text-anchor="'+(j===4?'end':j===0?'start':'middle')+'">'+f(t)+(j===4?' ticks':'')+'</text>'
  }
  for(const [j,name]of ['TMA copies','FP8 MMA','Failed tests'].entries())svg+='<text x="0" y="'+(39+j*21)+'">'+name+'</text>'
  for(const [y,events,group,color]of [[28,transfers,2,'#006a62'],[49,atoms,4,'#ac531b']]){
    for(const [k,[start,end,issue,done,w,bytes,op]]of events.entries()){
      const selected=Math.floor(k/group)===i
      const c=op==='Tstore'?'#62558d':color
      const line=(op==='Tmma'?'Matrix':op==='Tstore'?'Output':'Input')+' · warp '+w+' · issued '+f(issue)+' · service '+f(start)+'–'+f(end)+' · ready '+f(done)
      svg+='<rect x="'+x(start)+'" y="'+y+'" width="'+Math.max(.75,(end-start)*K-.25)+'" height="13" rx="1" fill="'+c+'" fill-opacity="'+(selected||op==='Tstore'?1:.32)+'"><title>'+line+'</title></rect>'
    }
  }
  svg+='<path d="M'+x(gap)+' 41V45H'+x(m[0])+'V49" stroke="#263432" stroke-width="1.35" fill="none"/>'
  svg+='<path d="'+misses.map(([t])=>'M'+x(t)+' 70v10').join('')+'" stroke="#a1492b" stroke-width="1.6"/>'
  for(const [w,events]of activity.entries()){
    const y=top+w*13
    svg+='<text x="0" y="'+(y+9)+'">'+(w?'W'+w:'Warp 0')+'</text>'
    svg+='<path d="M'+L+' '+(y+5)+'H'+R+'" stroke="#ebede8" stroke-width="8"/>'
    const pixels=new Set(events.map(t=>Math.round(x(t)*2)*.5))
    svg+='<path d="'+[...pixels].map(j=>'M'+j+' '+(y+1)+'v8').join('')+'" stroke="#36625b" stroke-width=".74"/>'
  }
  const plot=el('Plot')
  plot.setAttribute('viewBox','0 0 752 '+(H+4))
  plot.innerHTML=svg
  el('Index').textContent=i+1
  el('Tile').setAttribute('aria-valuetext','Slice '+(i+1)+' of 16')
  el('Detail').textContent='For terms '+f(128*i+1)+'–'+f(128*i+128)+', warp '+a[4]+' requests '+f((a[5]+b[5])/1024)+' KiB. Both inputs are ready by tick '+f(gap)+'. Warp '+m[4]+' issues four matrix operations. Service runs from tick '+f(m[0])+' to '+f(n[1])+', starting '+f(m[0]-gap)+' ticks after the copies finish.'
}
async function start(){
  const worker=new Worker(new URL('./ring-worker.mjs?v=59',import.meta.url),{type:'module'})
  const refresh=()=>{
    run=null
    el('Status').textContent='Executing the instructions…'
    el('Error').hidden=true
    el('Result').hidden=true
    worker.postMessage(options())
  }
  worker.onerror=()=>showError('Could not start the worker. Use the CPU replay linked below.')
  worker.onmessage=async({data})=>{
    try{
      if(data.key!==current())return
      if(data.error)throw Error(data.error)
      if(!observations)observations=fetch('./ring-observations.json?v=59').then(r=>{if(!r.ok)throw Error('Missing observations');return r.json()})
      const labels=await observations
      if(data.key!==current())return
      const {id,poll}=options()
      const obs=labels[id].samples.slice().sort((a,b)=>a-b)
      const y=obs[Math.floor(obs.length/2)]
      run=data.result
      const {summary,ns,ticks,misses,tests,atoms,w}=run
      const o=data.other
      el('Status').textContent=w*32+' threads per block · 16 blocks'
      el('Estimate').textContent=f(ns)+' ns'
      el('Observed').textContent=f(y)+' ns'
      el('Diff').textContent=(100*(ns/y-1)).toFixed(2)+'%'
      el('Path').textContent=f(summary[2])+' warp instructions per block. '+f(misses.length)+' of '+f(tests)+' phase checks fail. '+(poll?'Parking':'Polling')+' would execute '+f(o.issues)+' instructions and finish '+f(Math.abs(ticks-o.ticks))+' ticks '+(o.ticks>ticks?'later.':'earlier.')
      el('Diag').textContent='First matrix operation at tick '+f(atoms[0][0])+'. Last one finishes at '+f(atoms.at(-1)[1])+'. The block needs another '+f(ticks-atoms.at(-1)[1])+' ticks for the remaining work. The GPU range was '+f(obs[0])+'–'+f(obs.at(-1))+' ns in '+obs.length+' samples.'
      draw()
      el('Result').hidden=false
    }catch(e){showError(e)}
  }
  for(const k of ['Program','Mode','Wait'])el(k).onchange=refresh
  el('Tile').oninput=draw
  for(const b of document.querySelectorAll('[data-slice]'))b.onclick=()=>{el('Tile').value=b.dataset.slice;draw()}
  refresh()
}
if('IntersectionObserver'in window){
  const io=new IntersectionObserver(es=>{if(es.some(e=>e.isIntersecting)){io.disconnect();start().catch(showError)}},{rootMargin:'870px'})
  io.observe(el('Title'))
}else start().catch(showError)
