const el=k=>document.getElementById('pair'+k)
const fmt=x=>x.toLocaleString('en-US')
const options=()=>({id:+el('Program').value,mode:el('Mode').value,poll:el('Wait').value==='test'})
const current=()=>Object.values(options()).join('/')
const showError=e=>{
  el('Result').hidden=true
  el('Status').textContent='Unavailable'
  el('Alert').textContent=String(e)
  el('Alert').hidden=false
}
let run=null,labels
function draw(){
  if(!run)return
  const id=options().id
  const {transfers,atoms,ticks,w,activity,misses,writes}=run
  const j=+el('Tile').value-1,per=w/2
  const inputs=transfers.filter(t=>t[11]===j),products=atoms.filter(t=>t[11]===j)
  const ready=Math.max(...inputs.map(t=>t[3]))
  const begin=products[0][0],end=products.at(-1)[1]
  const stage=id?(j<9?'Scores · depth '+(64*j+1)+'–'+(64*j+64):'Values · keys '+(32*Math.floor((j-9)/2)+1)+'–'+(32*Math.floor((j-9)/2)+32)+' · columns '+(1+(j-9)%2*256)+'–'+(256+(j-9)%2*256)):'Terms '+fmt(j*128+1)+'–'+fmt(j*128+128)
  el('Index').textContent=(j+1)+' of '+(id?17:32)+' · '+stage
  const L=96,R=745,K=(R-L)/ticks,X=t=>+(L+t*K).toFixed(2)
  const yrow=j=>j<per?160+j*12:181+j*12
  const H=yrow(w-1)+15
  let s='<title id="pairCaption">'+stage+'. Last input at tick '+ready+'. Matrix service from '+begin+' to '+end+'.</title>'
  for(let i=0;i<5;i++){
    const t=Math.round(ticks*i/4)
    s+='<text x="'+X(t)+'" y="13" text-anchor="'+(i===4?'end':i?'middle':'start')+'">'+fmt(t)+(i===4?' ticks':'')+'</text><path d="M'+X(t)+' 21V'+H+'" stroke="#dce2de"/>'
  }
  function label(y,text){s+='<text x="0" y="'+y+'">'+text+'</text>'}
  label(38,'SM 0 input');label(57,'SM 1 input');label(85,'Matrix pair');label(105,'Stores');label(124,'Failed polls')
  const layer=(items,y,color,focus=true)=>{
    for(const row of items){
      const [start,finish,issue,done,warp]=row
      const h=focus&&row[11]===j
      const top=typeof y==='function'?y(warp):y
      const hint='Warp '+warp+' · issue '+fmt(issue)+' · service '+fmt(start)+'–'+fmt(finish)+' · ready '+fmt(done)
      s+='<rect x="'+X(start)+'" y="'+top+'" width="'+Math.max(h?1.2:.73,(finish-start)*K-.2)+'" height="12" fill="'+color+'" fill-opacity="'+(h||!focus?1:.28)+'"><title>'+hint+'</title></rect>'
    }
  }
  const inputsOnly=transfers.filter(row=>row[6]!=='Tstore')
  layer(inputsOnly,w=>28+19*Math.floor(w/per),'#006a62')
  layer(atoms,75,'#ae521b')
  const stores=id?writes.map(([t,d,w])=>[t,d,t,d,w]):transfers.filter(row=>row[6]==='Tstore')
  layer(stores,95,'#64578d',false)
  s+='<path fill="none" stroke="#253036" stroke-width="1.35" d="M'+X(ready)+' 60V67H'+X(begin)+'V74"/>'
  s+='<path d="'+misses.map(([t])=>'M'+X(t)+' 115v10').join('')+'" stroke="#a43724" stroke-width="1.5"/>'
  for(const [warp,events]of activity.entries()){
    const y=yrow(warp)
    if(warp%per===0)label(y-9,'SM '+Math.floor(warp/per))
    const role=warp%per
    label(y+8,'W'+role+' · '+(id?(role<4?'math':role===4?'MMA':role===7?'pages':'copy'):(role<4?'result':role===4?'MMA':'copy')))
    // A pixel represents many cycles. Keep only one mark per display bin.
    const bins=[...new Set(events.map(t=>Math.round(X(t))))]
    s+='<path stroke="#e5e8e4" d="M'+L+' '+(y+5)+'H'+R+'"/><path stroke="#436764" d="'+bins.map(t=>'M'+t+' '+(y+1)+'v8').join('')+'"/>'
  }
  const svg=el('Plot')
  svg.setAttribute('viewBox','0 0 752 '+H)
  svg.innerHTML=s
  const total=inputs.reduce((a,r)=>a+r[5],0)
  el('Detail').textContent=inputs.length+' copy instructions request '+fmt(total)+' global bytes in this slice. The last copy is ready at tick '+fmt(ready)+'. The pair begins '+products.length+' matrix operations '+fmt(begin-ready)+' ticks later and finishes them at '+fmt(end)+'.'
}
function start(){
  const worker=new Worker(new URL('./cluster-worker.mjs?v=61',import.meta.url),{type:'module'})
  const jump=(n)=>{el('Tile').value=n;draw()}
  function refresh(){
    run=null
    const mla=+el('Program').value===1
    el('Pad').disabled=mla
    if(mla&&el('Mode').value==='padded')el('Mode').value='stream'
    el('Tile').max=mla?17:32
    el('Middle').textContent=mla?'First values':'First reuse'
    el('Status').textContent='Running both blocks…'
    el('Result').hidden=true;el('Alert').hidden=true
    worker.postMessage(options())
  }
  worker.onerror=()=>showError('Could not start the worker. Use the CPU replay below.')
  worker.onmessage=async({data})=>{
    try{
      if(data.key!==current())return
      if(data.error)throw Error(data.error)
      if(!labels)labels=fetch('./cluster-observations.json?v=61').then(r=>{if(!r.ok)throw Error('Missing observations');return r.json()})
      const actual=await labels
      if(data.key!==current())return
      const {id,poll}=options()
      const observed=actual[id].samples.slice().sort((a,b)=>a-b)
      const median=observed[Math.floor(observed.length/2)]
      run=data.result
      const {summary,ticks,ns,misses,atoms,w,grid,request_bytes}=run,o=data.other
      el('Status').textContent=grid+' pairs · '+w/2+' warps per block'
      el('Estimate').textContent=fmt(ns)+' ns'
      el('Observed').textContent=fmt(median)+' ns'
      el('Diff').textContent=(100*(ns/median-1)).toFixed(2)+'%'
      el('Path').textContent='One pair issues '+fmt(summary[2])+' warp instructions, including '+fmt(atoms.length)+' matrix operations. '+fmt(misses.length)+' polls fail. '+(poll?'Parking':'Polling')+' would execute '+fmt(o.issues)+' instructions and finish '+(o.ticks===ticks?'at the same tick.':fmt(Math.abs(o.ticks-ticks))+' ticks '+(o.ticks<ticks?'earlier.':'later.'))
      el('Diag').textContent='All '+grid+' pairs request '+fmt(request_bytes)+' bytes. The modeled time includes '+fmt(atoms[0][0])+' ticks before the first matrix operation and '+fmt(ticks-atoms.at(-1)[1])+' ticks after the last. The '+observed.length+' measured durations ranged from '+fmt(observed[0])+' to '+fmt(observed.at(-1))+' ns.'
      draw();el('Result').hidden=false
    }catch(e){showError(e)}
  }
  el('Program').onchange=()=>{el('Tile').value=+el('Program').value?10:7;refresh()}
  for(const k of ['Mode','Wait'])el(k).onchange=refresh
  el('Tile').oninput=draw
  el('Start').onclick=()=>jump(1)
  el('Middle').onclick=()=>jump(options().id?10:7)
  el('End').onclick=()=>jump(+el('Tile').max)
  refresh()
}
if('IntersectionObserver'in window){
  const io=new IntersectionObserver(es=>{if(es.some(e=>e.isIntersecting)){io.disconnect();start()}},{rootMargin:'850px'})
  io.observe(el('Title'))
}else start()
