const $=id=>document.getElementById('chip'+id)
const fmt=n=>n.toLocaleString('en-US')
const names={at_softmax:'PyTorch softmax',fi_rope:'FlashInfer RoPE',fi_rms:'FlashInfer RMSNorm',v_swiglu:'vLLM SwiGLU',at_add:'PyTorch add',at_gelu:'PyTorch GELU',v_combine:'vLLM MoE sum',at_silu:'PyTorch SiLU',fi_softmax:'FlashInfer softmax',at_mul:'PyTorch multiply',at_tanhgelu:'PyTorch GELU (tanh)',v_geglu:'vLLM GeGLU',fi_swiglu:'FlashInfer SwiGLU',v_tanhglu:'vLLM tanh GeGLU',at_logsoftmax:'PyTorch log-softmax'}
const failure=message=>{$('Fail').hidden=false;$('Fail').textContent=String(message);$('Status').textContent='Unavailable'}
const shape=x=>fmt(x.t)+' × '+fmt(x.d)
const rowName=x=>names[x.op]+' · '+shape(x)
const percent=n=>(n>0?'+':'')+n.toFixed(1)+'%'
const ns=n=>fmt(n)+' ns'
const summary=(text,label,value)=>text+'<dt>'+label+'</dt><dd>'+value+'</dd>'
function plot(rows,index){
  const x=t=>43+284*Math.log(t/64)/Math.log(200)
  const y=t=>292-279*Math.log(t/64)/Math.log(200)
  let s='<title id="chipPlotText">Predicted time against measured time. Selected '+rowName(rows[index])+'</title>'
  for(const t of [100,250,500,1000,2000,4000,8000]){
    s+='<path class="chip-grid" d="M'+x(t)+' 13V292M43 '+y(t)+'H327"/>'
    s+='<text x="'+x(t)+'" y="309" text-anchor="middle">'+t/1000+'</text>'
    s+='<text x="33" y="'+(y(t)+4)+'" text-anchor="end">'+t/1000+'</text>'
  }
  s+='<path class="chip-parity" d="M43 292L327 13"/><text class="chip-label" x="79" y="54">Too slow</text><text class="chip-label" x="245" y="260">Too fast</text>'
  for(const i of [...rows.keys()].filter(i=>i!==index).concat([index])){
    const r=rows[i],cx=x(r.y),cy=y(r.ns)
    if(i===index)s+='<path class="chip-drop" d="M43 '+cy+' H'+cx+' V292"/><circle class="chip-halo" cx="'+cx+'" cy="'+cy+'" r="10"/>'
    s+='<circle data-i="'+i+'" class="chip-dot '+(index===i?'chip-active':'')+'" cx="'+cx+'" cy="'+cy+'" r="'+(index===i?6:4.8)+'"><title>'+rowName(r)+' · '+ns(r.ns)+' predicted, '+ns(r.y)+' measured</title></circle>'
  }
  $('Plot').innerHTML=s
}
async function setup(){
  const worker=new Worker(new URL('./chip-worker.mjs',import.meta.url),{type:'module'})
  let rows=[],observations
  const buttons=[...document.querySelectorAll('[data-choice]')]
  function select(i){
    const x=rows[i]
    if(!x)return
    $('Case').value=i
    buttons.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.choice===x.op+':'+x.t)))
    $('Label').textContent=rowName(x)
    $('Prediction').textContent=ns(x.ns)
    $('Observed').textContent=ns(x.y)
    const span=Math.max(x.ns,x.y)
    $('EstBar').style.width=100*x.ns/span+'%'
    $('ObsBar').style.width=100*x.y/span+'%'
    $('Miss').textContent=percent(x.error)+' relative error'
    const info=[['Blocks × warps',fmt(x.grid)+' × '+x.w],['Warp instructions',fmt(x.issues)],['Global sectors',fmt(x.request_bytes/32)],['SM clock ticks',fmt(x.ticks)],['GPU samples',x.samples.length]]
    $('Facts').innerHTML=info.reduce((s,[k,v])=>summary(s,k,v),'')
    $('Condition').textContent=(x.primary?'Primary operator. ':'Additional operator. ')+(x.regular?'Assumes no slow division path.':'No fast-division assumption.')
    for(const [n,tr]of [...$('Body').rows].entries())tr.classList.toggle('picked',n===i)
    plot(rows,i)
  }
  const key=()=>$('Lanes').value+'.'+$('Mode').value
  function refresh(){
    $('Status').textContent='Simulating 30 launches…'
    $('Fail').hidden=true
    $('Result').hidden=true
    $('Case').disabled=true
    worker.postMessage([$('Lanes').value,$('Mode').value])
  }
  worker.onerror=()=>failure('The simulation worker could not start. The CPU replay is available below.')
  worker.onmessage=async({data})=>{
    try{
      if(data.key!==key())return
      if(data.error)throw Error(data.error)
      // Only the UI obtains validation data, after the worker has finished.
      if(!observations){
        const r=await fetch('./chip-activity.json')
        if(!r.ok)throw Error('Could not load validation data')
        observations=await r.json()
      }
      if(data.key!==key())return
      if(observations.length!==data.results.length)throw Error('Incomplete comparison')
      rows=data.results.map((result,i)=>{
        const x=observations[i]
        const sample=[...x.samples].sort((a,b)=>a-b)
        const y=sample[Math.floor(sample.length/2)]
        return {...x,...result,y,error:100*(result.ns/y-1)}
      })
      if(!$('Case').options.length){
        for(const [i,x]of rows.entries())$('Case').add(new Option(rowName(x),i))
        $('Case').value=rows.findIndex(r=>r.op==='at_add')
      }
      $('Body').innerHTML=rows.map((r,i)=>'<tr><td><button data-i="'+i+'">'+names[r.op]+'</button></td><td>'+shape(r)+'</td><td>'+fmt(r.ns)+'</td><td>'+fmt(r.y)+'</td><td>'+percent(r.error)+'</td></tr>').join('')
      $('Error').textContent=(rows.reduce((a,x)=>a+Math.abs(x.error),0)/rows.length).toFixed(2)+'%'
      $('Within').textContent=rows.filter(x=>Math.abs(x.error)<=10).length+' / '+rows.length
      $('Low').textContent=rows.filter(x=>x.ns<x.y).length+' / '+rows.length
      $('Status').textContent='30 launches · 15 operators'
      $('Case').disabled=false
      $('Result').hidden=false
      select(+$('Case').value)
    }catch(e){failure(e)}
  }
  $('Case').onchange=()=>select(+$('Case').value)
  for(const el of [$('Lanes'),$('Mode')])el.onchange=refresh
  for(const el of [$('Plot'),$('Body')])el.onclick=e=>{
    const a=e.target.closest('[data-i]')
    if(a)select(Number(a.dataset.i))
  }
  for(const b of buttons)b.onclick=()=>select(rows.findIndex(x=>x.op+':'+x.t===b.dataset.choice))
  refresh()
}
const start=()=>setup().catch(failure)
if('IntersectionObserver'in window){
  const observer=new IntersectionObserver(events=>{
    if(events.some(e=>e.isIntersecting)){observer.disconnect();start()}
  },{rootMargin:'950px'})
  observer.observe($('Title'))
}else start()
