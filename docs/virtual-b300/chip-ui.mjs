import {ticketView} from './ticket-view.mjs?v=82'
import {splitView} from './split-panel.mjs?v=76'
const $=id=>document.getElementById('chip'+id)
const fmt=n=>n.toLocaleString('en-US')
const names={at_cat:'PyTorch concatenation',v_mla_cache:'vLLM MLA cache write',v_sigroute:'vLLM sigmoid router',fi_mxmm:'FlashInfer MXFP8 GEMM',v_mla:'vLLM MLA decode',v_cutlass:'vLLM FP8 GEMM',v_blockmm:'vLLM block-scaled GEMM',fi_topk:'FlashInfer top-8',at_embedding:'PyTorch embedding',at_sum:'PyTorch sum',at_argmax:'PyTorch argmax',at_layernorm:'PyTorch LayerNorm',at_sdpa:'PyTorch SDPA',v_route:'vLLM MoE router',at_softmax:'PyTorch softmax',fi_rope:'FlashInfer RoPE',fi_rms:'FlashInfer RMSNorm',v_swiglu:'vLLM SwiGLU',at_add:'PyTorch add',at_gelu:'PyTorch GELU',v_combine:'vLLM MoE sum',at_silu:'PyTorch SiLU',fi_softmax:'FlashInfer softmax',at_mul:'PyTorch multiply',at_tanhgelu:'PyTorch GELU (tanh)',v_geglu:'vLLM GeGLU',fi_swiglu:'FlashInfer SwiGLU',v_tanhglu:'vLLM tanh GeGLU',at_logsoftmax:'PyTorch log-softmax',fi_merge:'FlashInfer merge states',v_rms:'vLLM RMSNorm',v_rope:'vLLM RoPE',v_cache:'vLLM cache write',v_block8:'vLLM group FP8',v_block_int8:'vLLM group INT8',v_dynamic8:'vLLM dynamic FP8',v_dynamic_int8:'vLLM dynamic INT8',v_fp8:'vLLM static FP8',v_int8:'vLLM static INT8',v_rms8:'vLLM RMSNorm + FP8',v_rmsdyn8:'vLLM RMSNorm + dynamic FP8',v_rmsblock8:'vLLM RMSNorm + group FP8',v_swiglu8:'vLLM SwiGLU + FP8',v_swiglublock8:'vLLM SwiGLU + group FP8'}
const failure=message=>{$('Fail').hidden=false;$('Fail').textContent=String(message);$('Status').textContent='Unavailable'}
const shape=x=>x.op==='v_mla'?'16 sequences · 48 tokens':x.op==='fi_mxmm'?'32 × 2,048 × 4,096':fmt(x.t)+' × '+fmt(x.d)
const matches=(btn,row)=>{
  const [op,t,d]=btn.dataset.choice.split(':')
  return row.op===op&&row.t===Number(t)&&(d===undefined||row.d===Number(d))
}
const rowName=x=>names[x.op]+' · '+shape(x)
const percent=n=>(n>0?'+':'')+n.toFixed(1)+'%'
const ns=n=>fmt(n)+' ns'
const summary=(text,label,value)=>text+'<dt>'+label+'</dt><dd>'+value+'</dd>'
function plot(rows,index){
  const x=t=>43+284*Math.log(t/64)/Math.log(1000)
  const y=t=>292-279*Math.log(t/64)/Math.log(1000)
  let s='<title id="chipPlotText">Predicted time against measured time. Selected '+rowName(rows[index])+'</title>'
  for(const t of [100,250,500,1000,2000,4000,8000,16000,32000]){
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
function matrixView(rows){
  const node=id=>document.getElementById('matrix'+id)
  const items=rows.slice().sort((a,b)=>a.t-b.t)
  if(items.length!==2||items[0].t!==32||items[1].t!==128)throw Error('Unexpected attention shapes')
  const buttons=Array.from(node('Cases').querySelectorAll('button'))
  const micros=x=>(x/1000).toFixed(3)+' µs'
  const pct=x=>(x/8000*100).toFixed(4)+'%'
  const render=k=>{
    for(const [i,b]of buttons.entries())b.setAttribute('aria-pressed',String(k===i))
    for(const [j,r]of items.entries()){
      const {issues,runs}=r.mat
      const work=issues*4096
      const useful=4*r.t*r.t*r.grid*128
      const point=runs[k]
      node('Work'+j).textContent=fmt(work)+' operations'
      node('Fill'+j).textContent=(useful/work*100).toFixed(j?0:1)+'% useful'
      node('Expected'+j).textContent=micros(point.ns)
      node('Actual'+j).textContent=micros(r.y)
      node('Bar'+j).style.width=pct(point.ns)
      node('Ref'+j).style.width=pct(r.y)
    }
    const p=items[0].mat.runs[k].period
    node('Status').textContent=p+' '+(p===1?'tick':'ticks')+' per instruction'
    const same=items.every(x=>x.mat.runs[k].ticks===x.mat.runs[1].ticks)
    node('Note').textContent=same?'At one, three or five ticks, both schedules finish at exactly the same time as their three-tick baseline. The other instructions and waits already space out these matrix operations.':'A longer instruction interval now delays both launches. This test varies the service rule for the same chip, with the same instructions and fixed measured times.'
  }
  buttons.forEach((b,i)=>{b.onclick=()=>render(i);b.disabled=false})
  render(Math.max(0,buttons.findIndex(b=>b.getAttribute('aria-pressed')==='true')))
  node('Figures').hidden=false
}
function exchangeView(items){
  if(items.length!==2)throw Error('Exchange schedules missing')
  const node=id=>document.getElementById('exchange'+id)
  const buttons=[...node('Cases').querySelectorAll('button')]
  const limit=Math.max(...items.flatMap(x=>[x.y,...x.sweep.map(u=>u.ns)]))
  const pct=v=>(100*v/limit)+'%'
  function show(index){
    const wait=items[0].sweep[index].delay
    buttons.forEach((b,j)=>b.setAttribute('aria-pressed',String(j===index)))
    let same=true,changed=false
    for(const [j,x]of items.entries()){
      const r=x.sweep[index]
      if(r.ticks!==x.ticks)same=false
      if(r.missed!==x.missed)changed=true
      node('Time'+j).textContent=ns(r.ns)+' · '+fmt(r.ticks)+' ticks'
      node('Actual'+j).textContent=ns(x.y)
      node('Early'+j).textContent=fmt(r.missed)+' / '+fmt(r.checked)
      node('Pred'+j).style.width=pct(r.ns)
      node('Gpu'+j).style.width=pct(x.y)
      node('Count'+j).style.width=(100*r.missed/r.checked)+'%'
    }
    node('Status').textContent=(items[0].mode==='stream'?'Stream':'Local')+' · '+fmt(wait)+(wait===1?' added tick':' added ticks')
    node('Note').textContent=!wait?'Each destination accepts one 64-byte message from every block, including itself. Try adding one tick to remote transfers.':
      same&&changed?'The number of unsuccessful first checks changed. Both finish times stayed identical. A stopwatch cannot distinguish the two schedules.':
      same?'The changed transport rule leaves both finish times unchanged.':
      'Once a transfer holds up the last active warp, its delay can change the finish time. Neither the recorded medians nor the score above changes with this control.'
  }
  buttons.forEach((b,i)=>{b.disabled=false;b.onclick=()=>show(i)})
  show(Math.max(0,buttons.findIndex(b=>b.getAttribute('aria-pressed')==='true')))
  node('Figures').hidden=false
}
async function setup(){
  const worker=new Worker(new URL('./chip-worker.mjs?v=82',import.meta.url),{type:'module'})
  const tickets=ticketView(mode=>worker.postMessage(['tickets',mode]))
  let rows=[],all=[],selected=''
  const labels=new Map()
  const buttons=[...document.querySelectorAll('[data-choice]')]
  function select(i){
    const x=rows[i]
    if(!x)return
    $('Case').value=i
    selected=rowName(x)
    buttons.forEach(b=>b.setAttribute('aria-pressed',String(matches(b,x))))
    $('Label').textContent=rowName(x)
    $('Prediction').textContent=ns(x.ns)
    $('Observed').textContent=ns(x.y)
    const span=Math.max(x.ns,x.y)
    $('EstBar').style.width=100*x.ns/span+'%'
    $('ObsBar').style.width=100*x.y/span+'%'
    $('Miss').textContent=percent(x.error)+' relative error'
    const info=[[x.claims?'Clusters × warps':x.conditions?.includes('paired')?'Pairs × warps':'Blocks × warps',fmt(x.grid)+' × '+x.w],['Warp instructions',fmt(x.issues)],['Sector requests',fmt(x.request_bytes/32)],['SM clock ticks',fmt(x.ticks)],['GPU samples',x.samples.length]]
    if(x.claims)info.splice(1,0,['Tiles assigned',fmt(x.tiles)],['Matrix operations',fmt(x.summary[9])])
    if(x.stages)info.splice(0,0,['Kernels in graph',x.stages.length])
    if(x.footprint)info.splice(3,0,['Distinct sectors',fmt(x.footprint.union)])
    $('Facts').innerHTML=info.reduce((s,[k,v])=>summary(s,k,v),'')
    const notes=[x.primary?'Original target.':'Additional operator.']
    if(x.claims)notes.push(x.ranks+' blocks per cluster. '+fmt(x.tiles)+' tiles, '+fmt(x.tiles-x.grid)+' assigned after the initial dispatch. Assumes unit scales and the first eligible cluster in tick and ID order.')
    if(x.conditions?.includes('direct-output'))notes.push('32 blocks. Each block writes 2,048 BF16 results through per-lane stores. Each cell belongs to one lane.')
    if(x.conditions?.includes('grid-edge'))notes.push('80 blocks. The final row tile uses 80 of its 128 rows. The link counts valid elements. Local delivery still occupies a full tile.')
    if(x.stages)notes.push('Two kernels in sequence. First '+ns(x.stages[0].ns)+', then '+ns(x.stages[1].ns)+'. Adds no launch gap. The total rounds once. Assumes finite normalization and contiguous intermediate buffers.')
    if(x.regular)notes.push('Assumes regular arithmetic.')
    if(x.synthetic)notes.push('Uses representative indices.')
    if(x.split)notes.push(fmt(x.split)+' split warps.')
    const guards=x.conditions||[]
    if(guards.includes('exp1..252'))notes.push('Exponent field 1–252.')
    if(guards.includes('abs<=448'))notes.push('Magnitude ≤ 448 after clipping.')
    if(guards.includes('half=8'))notes.push('Assumes packed half literal order.')
    if(guards.includes('full-direct'))notes.push('Direct branch.')
    if(guards.includes('full-collective'))notes.push('Collective branch.')
    if(guards.includes('valid-indices'))notes.push('32 distinct valid IDs. Repeating one ID reduces the footprint to 8,456 sectors.')
    if(guards.includes('reduction-fields'))notes.push('Contiguous reduction fields inferred from the compiled program and shapes.')
    if(guards.includes('non-NaN'))notes.push('No NaNs. The footprint includes local stack slots.')
    if(guards.includes('count-uniform'))notes.push('Equal Welford counts. The mean and reciprocal standard deviation use two inferred buffers.')
    if(guards.includes('ordinal-scores'))notes.push('The winning lane changes with score order. Assumes ordinary softmax sums and no exceptional division.')
    if(guards.includes('sum-positive'))notes.push('The normalization sum is positive. All divisions skip the exceptional path.')
    if(guards.includes('fp8-clamp'))notes.push('Ordinary reciprocals and finite FP8 inputs clamped to ±448.')
    if(guards.includes('cat-table'))notes.push('A contiguous output row is 5,120 elements. Some warps exit without reading a value.')
    if(guards.includes('mla-identity'))notes.push('Slot indices use the identity permutation. A slot holds 576 BF16 values.')
    if(guards.includes('sigmoid-order'))notes.push('Each row has 128 scores and eight winners. The integer ranking starts after sigmoid and sanitization. The model assumes no exceptional division.')
    if(guards.includes('cluster-exchange'))notes.push(x.peers+' blocks per cluster. '+fmt(x.remote)+' remote bytes. '+fmt(x.missed)+' of '+fmt(x.checked)+' warps miss their first check. The fallback resumes after every sender and the local arrival. There are no further retries.')
    if(guards.includes('radix'))notes.push('Fresh normal draws. The historical values are unavailable. Sector counts include per-thread stacks. The one-bit experiment below uses exact input words.')
    if(guards.includes('normal-sum'))notes.push('Each final sum must lie between 0.5 and 256. Includes an inferred log-sum-exp buffer and local stack slots.')
    if(guards.includes('bf16-peak'))notes.push('The dense BF16 peak gives a nominal 3 ticks per matrix instruction.')
    if(x.op==='fi_mxmm')notes.push('Eight pairs of blocks. Only 32 of 256 rows have data. Out-of-range copies still count toward the barrier.')
    if(x.op==='v_mla')notes.push('16 pairs of blocks. 128 heads. Each sequence has 48 live cache entries and four allocated pages. Assumes regular arithmetic. The model counts all stores, including repeated ones.')
    if(guards.includes('tensor')&&!guards.includes('paired'))notes.push('Reduction length 2,048. Unit scales and 16 blocks. A failed phase test runs the fallback path. Sector equivalents include bulk transfers and stack accesses.')
    $('Condition').textContent=notes.join(' ')
    for(const [n,tr]of [...$('Body').rows].entries())tr.classList.toggle('picked',n===i)
    plot(rows,i)
  }
  const key=()=>$('Lanes').value+'.'+$('Mode').value
  function refresh(){
    $('Status').textContent='Running the scheduler…'
    $('Fail').hidden=true
    $('Result').hidden=true
    $('Case').disabled=true
    worker.postMessage([$('Lanes').value,$('Mode').value])
  }
  worker.onerror=()=>failure('The simulation worker could not start. The CPU replay is available below.')
  worker.onmessage=async({data})=>{
    try{
      if(data.key.startsWith('tickets.')){
        if(data.error)tickets.failed(data.error)
        else tickets.receive(data.results)
        return
      }
      if(data.key!==key())return
      if(data.progress){$('Status').textContent=data.progress;return}
      if(data.error)throw Error(data.error)
      // Only the UI obtains validation data, after the worker has finished.
      const variant=data.key.split('.')[0]
      const name=['joint','full','alt'].includes(variant)?variant:'activity'
      if(!labels.has(name)){
        const r=await fetch('./chip-'+name+'.json')
        if(!r.ok)throw Error('Could not load validation data')
        const rows=await r.json()
        if(variant==='full'){
          const top=await fetch('./radix-normal.json')
          if(!top.ok)throw Error('Top-eight observation missing')
          rows.push(await top.json())
          const fp8=await fetch('./ring-observations.json?v=59')
          if(!fp8.ok)throw Error('Tensor observations missing')
          rows.push(...await fp8.json())
          const pairs=await fetch('./cluster-observations.json?v=61')
          if(!pairs.ok)throw Error('Paired launch observations missing')
          rows.push(...await pairs.json())
          const extra=await fetch('./chip-nine.json')
          if(!extra.ok)throw Error('Additional observations missing')
          rows.push(...await extra.json())
          const exchange=await fetch('./chip-exchange.json')
          if(!exchange.ok)throw Error('Exchange observations missing')
          rows.push(...await exchange.json())
          const split=await fetch('./chip-split.json')
          if(!split.ok)throw Error('Graph observations missing')
          rows.push(...await split.json())
          const matrices=await fetch('./matrix-observations.json')
          if(!matrices.ok)throw Error('Matrix observations missing')
          rows.push(...await matrices.json())
        }
        labels.set(name,rows)
      }
      const observations=labels.get(name)
      if(data.key!==key())return
      if(observations.length!==data.results.length)throw Error('Incomplete comparison')
      all=data.results.map((result,i)=>{
        const x=observations[i]
        const sample=[...x.samples].sort((a,b)=>a-b)
        const y=sample[Math.floor(sample.length/2)]
        return {...x,...result,y,error:100*(result.ns/y-1)}
      })
      present()
      if(variant==='full'){
        matrixView(all.filter(x=>x.mat))
        exchangeView(all.filter(x=>x.sweep))
        splitView(all.filter(x=>x.stages))
        tickets.receive(data.results,true)
      }
    }catch(e){failure(e)}
  }
  function present(){
      if(!all.length)return
      rows=all.filter(x=>$('Subset').value==='all'||x.primary)
      if(!rows.length)throw Error('Empty comparison')
      $('Case').replaceChildren()
      for(const [i,x]of rows.entries())$('Case').add(new Option(rowName(x),i))
      let index=rows.findIndex(r=>rowName(r)===selected)
      if(index<0)index=Math.max(0,rows.findIndex(r=>r.op==='at_add'))
      $('Case').value=index
      for(const b of buttons)b.hidden=!rows.some(r=>matches(b,r))
      $('List').textContent='See all '+rows.length+' inputs'
      $('Body').innerHTML=rows.map((r,i)=>'<tr><td><button data-i="'+i+'">'+names[r.op]+'</button></td><td>'+shape(r)+'</td><td>'+fmt(r.ns)+'</td><td>'+fmt(r.y)+'</td><td>'+percent(r.error)+'</td></tr>').join('')
      $('Error').textContent=(rows.reduce((a,x)=>a+Math.abs(x.error),0)/rows.length).toFixed(2)+'%'
      $('Within').textContent=rows.filter(x=>Math.abs(x.error)<=10).length+' / '+rows.length
      $('Low').textContent=rows.filter(x=>x.ns<x.y).length+' / '+rows.length
      $('Status').textContent=rows.length+' inputs · '+rows.reduce((n,x)=>n+(x.stages?.length||1),0)+' launches · '+new Set(rows.map(r=>r.op)).size+' operators'
      $('Case').disabled=false
      $('Result').hidden=false
      select(index)
  }
  $('Subset').onchange=()=>{if(!$('Case').disabled)present()}
  $('Case').onchange=()=>select(+$('Case').value)
  for(const el of [$('Lanes'),$('Mode')])el.onchange=refresh
  for(const el of [$('Plot'),$('Body')])el.onclick=e=>{
    const a=e.target.closest('[data-i]')
    if(a)select(Number(a.dataset.i))
  }
  for(const b of buttons)b.onclick=()=>select(rows.findIndex(x=>matches(b,x)))
  refresh()
}
const start=()=>setup().catch(failure)
if('IntersectionObserver'in window){
  const observer=new IntersectionObserver(events=>{
    if(events.some(e=>e.isIntersecting)){observer.disconnect();start()}
  },{rootMargin:'950px'})
  observer.observe($('Title'))
  observer.observe(document.getElementById('exchange'))
  observer.observe(document.getElementById('split'))
  observer.observe(document.getElementById('tickets'))
  observer.observe(document.getElementById('attention'))
}else start()
