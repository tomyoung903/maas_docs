const el=k=>document.getElementById('ref'+k)
const put=(k,s)=>el(k).textContent=s
const fmt=n=>n.toLocaleString('en-US')
const names={at_mul:'PyTorch · multiply',at_tanhgelu:'PyTorch · tanh GELU',
  v_geglu:'vLLM · GeGLU',v_tanhglu:'vLLM · tanh GeGLU',v_int8:'vLLM · INT8 quantization',
  at_logsoftmax:'PyTorch · log softmax',v_swiglu8:'vLLM · quantized SwiGLU'}
const cache=new Map()
let worker,ref,active
function failed(e){
  if(worker)worker.terminate()
  worker=null;active=null
  put('Status','Replay unavailable')
  put('Alert',String(e));el('Alert').hidden=false
  el('Chart').hidden=true;el('Run').disabled=false;put('Run','Retry')
}
function paint(){
  if(!active)return
  const sm=Number(el('Sm').value),s=active.timeline[sm],L=65,R=740,H=31+s.length*19
  const X=t=>L+(R-L)*t/active.ticks
  put('Id',sm)
  let html=''
  for(let j=0;j<=4;j++){
    const t=Math.round(j*active.ticks/4),x=X(t)
    html+='<text x="'+x+'" y="14" text-anchor="'+(j===0?'start':j<4?'middle':'end')+'">'+fmt(t)+(j===4?' ticks':'')+'</text><line x1="'+x+'" x2="'+x+'" y1="22" y2="'+H+'" stroke="var(--line)"/>'
  }
  s.forEach((slots,b)=>{
    const y=25+b*19
    html+='<text x="0" y="'+(y+12)+'">Slot '+(b+1)+'</text>'
    slots.forEach(({begin,grant,end},j)=>{
      const h='Admitted at '+fmt(begin)+', first issue at '+fmt(grant)+', retired at '+fmt(end)
      const color=j?'var(--ochre)':'var(--teal)'
      html+='<rect x="'+X(begin)+'" y="'+y+'" width="'+Math.max(.3,X(end)-X(begin)-1)+'" height="14" fill="'+color+'"><title>'+h+'</title></rect>'
    })
  })
  const pos=X(active.initial_end)
  html+='<line x1="'+pos+'" y1="20" x2="'+pos+'" y2="'+H+'" stroke="var(--ink)" stroke-width="2" stroke-dasharray="4 3"/>'
  el('Plot').setAttribute('viewBox','0 0 752 '+H)
  el('Plot').innerHTML=html
  const replacements=s.flatMap(seq=>seq.slice(1)).map(x=>x.grant)
  put('Caption','SM '+sm+' processed '+active.loads[sm]+' blocks in '+s.length+' slots. '+(replacements.length?
    'Its first replacement issued at tick '+fmt(Math.min(...replacements))+'.':'It took no replacements.')+' Each bar runs from slot assignment to release.')
  put('Note','Across all 148 SMs, a replacement first issued at tick '+fmt(active.next_issue)+'. The last initial block left at tick '+fmt(active.initial_end)+', '+fmt(active.initial_end-active.next_issue)+' ticks later. SM numbers refer to this simulation.')
}
function update(){
  const index=Number(el('Program').value),point=ref[index],s=point.observed
  const values=s.ns.slice().sort((a,b)=>a-b)
  if(values.length%2!==1)throw Error('Expected an odd trial count')
  const actual=values[values.length>>1]
  put('Desc',fmt(s.t)+' rows × '+fmt(s.d)+' columns · '+fmt(point.ctas)+' blocks · '+fmt(point.issues)+' warp instructions')
  for(const [label,x]of [['Actual',actual],['Serial',point.serial_ns],['Flow',point.ns]])put(label,fmt(x)+' ns')
  put('Compare','Immediate reuse shortens the forecast by '+fmt(point.serial_ns-point.ns)+' ns. It falls '+fmt(actual-point.ns)+' ns below the median of '+values.length+' measurements.')
  if(worker)worker.terminate()
  worker=null;active=null;el('Chart').hidden=true;el('Alert').hidden=true
  function complete(info){
    for(const k of ['issues','bytes','barriers','ctas','reuses','first_end','initial_end','next_issue','last_open','ticks','ns','serial','serial_ns','loads']){
      if(String(point[k])!==String(info[k]))throw Error('Mismatch with Lean in '+k)
    }
    active=info;cache.set(index,info);el('Sm').value=String(info.firstSM)
    paint();el('Chart').hidden=false;put('Status','Matches Lean')
    el('Run').disabled=false;put('Run','Run again')
  }
  if(cache.has(index)){complete(cache.get(index));return}
  put('Status','Running in this tab…')
  put('Run','Running…');el('Run').disabled=true
  worker=new Worker(new URL('./flow-worker.mjs',import.meta.url),{type:'module'})
  const self=worker
  self.onmessage=({data})=>{
    if(worker!==self)return
    self.terminate();worker=null
    try{
      if(data.error)throw Error(data.error)
      if(data.i!==index)throw Error('Wrong program')
      complete(data.info)
    }catch(e){failed(e)}
  }
  self.onerror=e=>{if(worker===self)failed(e.message||'Browser worker failed')}
  self.onmessageerror=()=>{if(worker===self)failed('Invalid replay result')}
  self.postMessage(index)
}
async function init(){
  try{
    const r=await fetch('flow-results.json')
    if(!r.ok)throw Error('Results unavailable')
    ref=(await r.json()).filter(x=>x.waves>1)
    if(ref.length!==7)throw Error('Wrong number of programs')
    ref.forEach((x,i)=>el('Program').add(new Option(names[x.observed.op],i)))
    el('Ready').hidden=false
    el('Sm').oninput=paint
    el('First').onclick=()=>{if(active){el('Sm').value=String(active.firstSM);paint()}}
    el('Program').onchange=()=>{try{update()}catch(e){failed(e)}}
    el('Run').onclick=()=>{cache.delete(Number(el('Program').value));el('Program').onchange()}
    update()
  }catch(e){failed(e)}
}
if('IntersectionObserver'in window){
  const observer=new IntersectionObserver(es=>{if(es.some(e=>e.isIntersecting)){observer.disconnect();init()}},{rootMargin:'440px'})
  observer.observe(el('Title'))
}else init()
