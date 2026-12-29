import {forecast,top8,traffic,WIDTHS,resources} from './engine.mjs'

const $=id=>document.getElementById(id)
const put=(id,s)=>{$(id).textContent=s}
const html=(id,s)=>{$(id).innerHTML=s}
const on=(id,kind,fn)=>$(id).addEventListener(kind,fn)
const get=id=>Number($(id).value)
const selected=id=>$(id).value
const fmt=x=>x.toLocaleString('en-US')
const unique=a=>[...new Set(a)].sort((a,b)=>a-b)
const pct=(x,y)=>Math.abs(x-y)/y*100
const size=(n,d)=>fmt(n)+' × '+fmt(d)
const dur=x=>x.toFixed(3)+' µs'
const slots=(n,f)=>Array.from({length:n},(_,i)=>f(i))
const {max,min,abs,floor,ceil,round,log10}=Math
const teal='#006a62',blue='#5570a3',rust='#ac531b',muted='#ceddd4',paper='#fffefa'
const names={
 at_embedding:'Embedding',v_cache:'KV cache write',v_rope:'RoPE',fi_rope:'RoPE',fi_merge:'Merge attention states',
 at_silu:'SiLU',at_gelu:'GELU',at_add:'Add',v_swiglu:'SwiGLU',v_swiglublock8:'SwiGLU + block FP8',
 at_layernorm:'Layer norm',v_rms:'RMSNorm',fi_rms:'RMSNorm',v_rmsdyn8:'RMSNorm + dynamic FP8',
 v_fp8:'FP8 quantization',v_dynamic8:'Dynamic FP8',v_block8:'Block FP8',v_dynamic_int8:'Dynamic INT8',
 v_block_int8:'Block INT8',at_softmax:'Softmax',at_sum:'Sum',at_argmax:'Argmax',fi_topk:'Top-8',
 v_route:'Softmax routing',v_combine:'MoE combine',v_cutlass:'CUTLASS FP8 GEMM',v_blockmm:'Block FP8 GEMM',
 fi_mxmm:'MXFP8 GEMM',at_sdpa:'Causal attention',v_mla:'MLA decode',fi_softmax:'Softmax',
 at_cat:'Concatenation',at_logsoftmax:'LogSoftmax',at_mul:'Multiply',at_tanhgelu:'GELU (tanh)',
 fi_swiglu:'SwiGLU',fi_tanhglu:'GeGLU (tanh)',v_geglu:'GeGLU',v_int8:'INT8 quantization',
 v_mla_cache:'MLA cache write',v_rms8:'RMSNorm + FP8',v_rmsblock8:'RMSNorm + block FP8',
 v_sigroute:'Sigmoid routing',v_swiglu8:'SwiGLU + FP8',v_tanhglu:'GeGLU (tanh)'
}
const library=op=>({v:'vLLM',at:'PyTorch',fi:'FlashInfer'})[op.split('_')[0]]
const label=op=>library(op)+' · '+names[op]
function options(id,arr,key=String,initial){
  const el=$(id)
  el.replaceChildren(...arr.map(a=>new Option(key(a),a)))
  if(initial!==undefined)el.value=String(initial)
}
const list=(op,el,top=false)=>{
  const items=op.slice().sort((a,b)=>label(a).localeCompare(label(b),'en'))
  options(el,top?['all','extra',...items]:items,x=>x==='all'?'All 30 primary operators':x==='extra'?'All 31 including the control':label(x))
}
function chart(id,h,alt,content,interactive=false){
  html(id,'<svg viewBox="0 0 760 '+h+'" role="img" aria-label="'+alt+'" class="'+(interactive?'interact':'')+'">'+content+'</svg>')
  return $(id).firstElementChild
}
function text(x,y,s,anchor='start',style=''){
  return '<text x="'+x+'" y="'+y+'" text-anchor="'+anchor+'" style="'+style+'">'+s+'</text>'
}
function line(x,y,x1,y1,cls='axis'){
  return '<line x1="'+x+'" y1="'+y+'" x2="'+x1+'" y2="'+y1+'" class="'+cls+'"/>'
}
function rect(x,y,w,h,c,extra=''){
  return '<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+c+'" '+extra+'/>'
}
function circle(x,y,r,c,border=paper,sw=1.5){
  return '<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'" stroke="'+border+'" stroke-width="'+sw+'"/>'
}
function point(ev,node){
  const pt=new DOMPoint(ev.clientX,ev.clientY).matrixTransform(node.getScreenCTM().inverse())
  return [pt.x,pt.y]
}
function stat(title,value){
  return '<span>'+title+' <b>'+value+'</b></span>'
}
const warmKey=(op,t,d)=>op+'/'+t+'/'+d
let device,memory,observed,warm,main,panel,chosen
let curves=new Map()
function curve(op,d){
  const key=op+d
  if(!curves.has(key)){
    const points=slots(511,i=>[32+16*i,forecast(device,op,32+16*i,d).predicted])
    const reference=observed.warm.filter(r=>r[0]===op&&r[2]===d)
    curves.set(key,{points,reference})
  }
  return curves.get(key)
}
function trend(op,t,d,result){
  const {points,reference}=curve(op,d)
  const hi=max(...points.map(p=>p[1]),...reference.map(p=>p[3]))
  const step=10**floor(log10(hi/3))
  const upper=3*ceil(hi/(3*step))*step
  const X=v=>46+692*(v-32)/8160,Y=v=>155-v/upper*140
  const px=X(t),py=Y(result)
  let g=''
  for(let i=0;i<=3;i++){
    const a=i*upper/3,y=Y(a)
    g+=line(46,y,738,y)+text(36,y+4,fmt(+a.toFixed(1)),'end')
  }
  for(const n of [32,2048,4096,6144,8192])g+=text(X(n),177,fmt(n),'middle')
  const path=points.map(([u,y])=>X(u).toFixed(2)+' '+Y(y).toFixed(2)).join(' L')
  g+='<path d="M'+path+' L738 155 L46 155Z" fill="'+teal+'" opacity=".05"/>'
  g+='<path d="M'+path+'" fill="none" stroke="'+teal+'" stroke-width="2.3" stroke-linejoin="round"/>'
  g+=line(px,12,px,155,'guide')+circle(px,py,5.5,teal)
  for (const [,u,,y] of reference)g+=circle(X(u),Y(y),u===t?5:4,paper,rust,2.2)
  const node=chart('trend',184,'Forecast at every supported row count, with measured medians in circles',g,true)
  node.onclick=e=>{
    const [a,b]=point(e,node)
    const dot=reference.find(p=>Math.hypot(X(p[1])-a,Y(p[3])-b)<9)
    setCase(op,dot?dot[1]:32+16*max(0,min(510,round(510*(a-46)/692))),d)
  }
}
function drawStep(){
  const {g,raw,x}=main,i=get('round')-1
  const q=raw.steps[i]
  put('roundText','Round '+fmt(i+1)+' of '+fmt(g.rounds))
  $('prev').disabled=i===0
  $('next').disabled=i===g.rounds-1
  $('round').disabled=g.rounds===1
  const n=device.hw.sm
  const key=[q.active+' active',g.width-q.active+' unused this round',n-g.width+' outside model width']
  html('tiles',slots(n,j=>'<i class="'+(j<q.active?'occupied':j<g.width?'':'excluded')+'"></i>').join(''))
  $('tiles').setAttribute('aria-label',key.join(', '))
  html('tileKey',key.map((s,j)=>'<b class="swatch '+['','empty','na'][j]+'"></b>'+s).join(''))
  const X=v=>95+553*(v-q.ready)/(q.done-q.ready)
  const us=v=>(v/1e6).toFixed(3)
  let bars=''
  for(let j=0;j<5;j++){
    const y=11+30*j,cost=q.end[j]-q.start[j]
    bars+=text(0,y+12,resources[j])+rect(95,y,553,15,'#eef1ed','rx="2"')
    if(cost>0){
      bars+=rect(X(q.start[j]),y,max(.7,X(q.end[j])-X(q.start[j])),15,teal,'rx="2"')
    }
    bars+=text(757,y+12,cost?us(cost)+' µs':'—','end')
  }
  const end=max(...q.end)
  bars+=line(X(q.issued),4,X(q.issued),150,'guide')+line(X(end),4,X(end),150,'guide')
  bars+=text(95,166,us(q.ready)+' µs')+text(648,166,us(q.done)+' µs','end')
  chart('clock',171,'Simulated service in the selected round. The right column gives each charge.',bars)
  put('detail','Slot '+(q.slot+1)+' of '+g.slots+' · selected round only')
  put('service','Issue at '+us(q.issued)+' µs. The last queue finishes at '+us(end)+' µs. The slot is free at '+us(q.done)+' µs.')
  put('stepnote','Raw schedule for all rounds including '+us(raw.launch+raw.tail)+' µs of modeled overhead gives '+dur(raw.us)+'. The calibrated forecast is '+dur(main.predicted)+'. The map shows counts. SM positions are schematic.')
}
function setCase(op,t,d){
  const out=forecast(device,op,t,d,true)
  const r=warm.get(warmKey(op,t,d))
  main=out
  const {x,g,predicted:y}=out,s=x.s
  $('op').value=op
  $('rows').value=t
  $('sweepRows').value=t
  $('width').value=d
  const err=r?pct(y,r[3]):null
  put('guess',dur(y))
  put('actual',r?dur(r[3]):'No test here')
  put('delta',r?err.toFixed(3)+'%':'—')
  $('actual').className=r?'':'na'
  $('delta').className=r&&err>3?'miss':''
  const kv=op==='v_mla'
  put('rowsLabel',kv?'KV length':'Rows')
  put('trendTitle','Runtime (µs) by '+(kv?'KV length':'row count'))
  const contract=s.group==='matmul'?'M = '+fmt(t)+', N = '+fmt(s.n)+', K = '+fmt(s.k)+'. ':
    kv?'Batch '+fmt(d/128)+', '+fmt(t)+' KV positions. ':op==='at_sdpa'?'One request, '+d/128+' heads, causal. ':
    s.group==='gate'||op==='v_swiglublock8'?'Two input halves of width '+fmt(d)+'. ':''
  put('casehelp',contract+'Use '+(kv?'lengths':'rows')+' from 32 to 8,192 in steps of 16.')
  put('sampleNote',r?'Measured at '+size(t,d)+' over 31 replays. Median absolute deviation '+dur(r[8])+'.':
   'No held-out test here for '+size(t,d)+'. Choose a measured point to compare with hardware.')
  const query=new URLSearchParams({op,t,d})
  $('caseLink').href='?'+query+'#run'
  put('command','python vb300.py '+op+' --rows '+t+' --width '+d)
  put('shapeTitle',label(op)+' · '+size(t,d)+' · '+x.nodes.length+(x.nodes.length===1?' launch':' launches, showing the main one'))
  html('geometry',[stat('Blocks',fmt(g.grid)),stat('Jobs',fmt(g.jobs)),stat('Threads / block',fmt(g.threads)),
    stat('Slots / SM',g.slots),stat('Round width',g.width),stat('Waves',fmt(g.waves))].join(''))
  $('round').max=g.rounds
  $('round').value=g.rounds
  trend(op,t,d,y)
  drawStep()
}

function showPoint(r){
  const k=get('estimator')
  chosen=r
  put('picked',label(r[0])+' · '+size(r[1],r[2])+' · '+dur(r[k])+' predicted, '+dur(r[3])+' measured')
  const xy=panel.coords.get(r)
  const ring=$('activePoint')
  ring.setAttribute('cx',xy[0])
  ring.setAttribute('cy',xy[1])
  put('scatterHint','Selected error '+pct(r[k],r[3]).toFixed(3)+'%. Select another dot or use the left and right arrow keys on the plot.')
}
function scatter(){
  const filter=selected('filter'),k=get('estimator')
  const rows=observed.warm.filter(r=>filter==='all'?r[0]!=='fi_softmax':filter==='extra'||r[0]===filter)
    .sort((a,b)=>pct(b[k],b[3])-pct(a[k],a[3]))
  const errors=rows.map(r=>pct(r[k],r[3]))
  const mean=errors.reduce((p,q)=>p+q,0)/errors.length
  const all=rows.flatMap(p=>[p[k],p[3]])
  const lo=floor(log10(min(...all))*2)/2-.06,hi=ceil(log10(max(...all))*2)/2+.06
  const X=z=>62+657*(log10(z)-lo)/(hi-lo)
  const Y=z=>295-264*(log10(z)-lo)/(hi-lo)
  let marks=''
  for(let j=floor(lo);j<=ceil(hi);j++){
    for(const a of (hi-lo>3?[1,3]:[1,2,5])){
      const v=a*10**j
      if(log10(v)<=lo||log10(v)>=hi)continue
      marks+=line(X(v),31,X(v),295)+text(X(v),315,fmt(v),'middle')
      marks+=line(62,Y(v),719,Y(v))+text(52,Y(v)+4,fmt(v),'end')
    }
  }
  marks+=text(62,15,'Predicted (µs)')+text(391,340,'Measured on B300 (µs)','middle')
  marks+='<path stroke="#76968d" stroke-width="1.6" d="M62 295L719 31"/>'
  const coords=new Map()
  for(const r of rows.slice().reverse()){
    const [x,y]=[X(r[3]),Y(r[k])]
    coords.set(r,[x,y])
    marks+=pct(r[k],r[3])>3?circle(x,y,3.6,paper,rust,1.4):circle(x,y,2.5,teal,'none')
  }
  marks+='<circle id="activePoint" r="7.5" stroke="#172927" stroke-width="2" fill="none"/>'
  const node=chart('scatter',350,'Predicted versus measured time on a logarithmic scale',marks,true)
  node.setAttribute('tabindex','0')
  panel={rows,coords}
  node.onclick=e=>{
    const [x,y]=point(e,node)
    const dist=r=>Math.hypot(coords.get(r)[0]-x,coords.get(r)[1]-y)
    showPoint(rows.reduce((a,b)=>dist(a)<dist(b)?a:b))
  }
  node.onkeydown=e=>{
    if(!['ArrowLeft','ArrowRight'].includes(e.key))return
    e.preventDefault()
    showPoint(rows[(rows.indexOf(chosen)+(e.key==='ArrowLeft'?-1:1)+rows.length)%rows.length])
  }
  html('score',stat('Cases',fmt(rows.length))+stat('Mean error',mean.toFixed(3)+'%')+
       stat('Within 3%',fmt(errors.filter(z=>z<=3).length))+stat('Worst',errors[0].toFixed(2)+'%'))
  showPoint(rows[0])
}
function rankPlot(){
  const t=get('ntop'),d=get('dtop'),key=selected('pattern')
  const row=observed.rank.find(r=>r[0]===t&&r[1]===d&&r[2]===key)
  const tags=slots(t,i=>({first:i<t/2?3:1,last:i<t/2?1:3,even:i%2?3:1,p1:1,p2:2,p4:3})[key])
  const {events,us}=top8(device,tags,d)
  const colors=[paper,teal,blue,rust]
  const seq=[]
  // Group consecutive labels. Very fine alternations are represented by equal bands.
  const stride=key==='even'&&t>380?Math.ceil(t/380):1
  const blocks=key==='even'&&t>380?Math.ceil(t/stride/2)*2:t
  for(let i=0;i<blocks;){
    let j=i+1
    while(j<blocks&&tags[j]===tags[i])j++
    seq.push(rect(i*760/blocks,0,(j-i)*760/blocks,20,colors[tags[i]]))
    i=j
  }
  chart('roworder',43,'Ordered pass counts for '+t+' rows',seq.join('')+text(0,39,'Row 1')+
    text(760,39,'Row '+fmt(t),'end'))
  const ceiling=max(2,ceil(us/2)*2)
  const X=u=>49+685*u/(ceiling*1000)
  let bars=''
  for(let i=0;i<=4;i++){
    const a=ceiling*i/4
    bars+=line(X(a*1000),6,X(a*1000),165)+text(X(a*1000),185,String(a),'middle')
  }
  for(const e of events)bars+=rect(X(e.start),6+e.slot*1.07,max(.1,X(e.end)-X(e.start)-.8),1.1,colors[e.tag])
  bars+=text(38,15,'1','end')+text(38,164,'148','end')
  chart('slotorder',195,'Simulated execution across 148 slots. Finish time '+dur(us),bars)
  html('rankResult',stat('Row model',dur(us))+stat('Measured',dur(row[3]/1000))+stat('Error',pct(us,row[3]/1000).toFixed(2)+'%'))
  put('rankRange','19 measured calls, '+dur(row[4]/1000)+' to '+dur(row[5]/1000)+'.'+(stride>1?' The order strip is condensed.':''))
  put('switchRows',key==='first'?'Move slow rows last →':'Move slow rows first →')
}
function memoryPlot(){
  const op=selected('memop'),t=get('memt'),m=get('size'),offset=get('shift')
  const r=observed.history.find(z=>z[0]===op&&z[1]===t&&z[2]===m)
  const y=traffic(device,memory,op,t,[[offset,m],[0,m]])
  const i=[0,m/2,m].indexOf(offset)
  const measured=i<0?null:r[i+3]
  const X=v=>135+v/(2*m)*600
  let pic=''
  for(const [j,name,start,end,c]of [[0,'First sweep',offset,offset+m,blue],[1,'Last sweep',0,m,teal],[2,'Distinct bytes',0,m+offset,rust]]){
    const h=j*33+5
    pic+=text(4,h+16,name)+rect(135,h,600,21,'#ebefeb','rx="2"')
    pic+=rect(X(start),h,X(end)-X(start),21,c,'rx="2"')+text((X(start)+X(end))/2,h+15,(end-start)+' MiB','middle','fill:white;font-weight:600')
  }
  for(const v of [0,m/2,m,m*1.5,m*2])pic+=text(X(v),116,v+' MiB','middle')
  chart('ranges',126,'Two sweeps of '+m+' MiB cover '+y.distinct+' distinct MiB',pic)
  put('total',y.total+' MiB total traffic')
  put('offset',offset+' MiB')
  html('memResult',stat('Fitted estimate',dur(y.us))+stat('Measured',measured?dur(measured):'Unmeasured')+
       stat('Distinct',y.distinct+' MiB'))
  put('memCase','Overlap '+(m-offset)+' MiB. '+(measured?'The median is from 13 hardware calls.':'No corresponding hardware measurement in this panel.'))
  document.querySelectorAll('[data-shift]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.shift===offset/m)))
}
function choiceRows(n){
  const a=unique(observed.contest.filter(r=>r[0]===selected('family')).map(r=>r[1]))
  options('choiceT',a,fmt,a.includes(n)?n:a[0])
}
function decision(){
  const family=selected('family'),t=get('choiceT')
  const row=observed.contest.find(r=>r[0]===family&&r[1]===t)
  const cs=observed.candidates.filter(r=>r[0]===family&&r[1]===t)
  const scale=335/max(...cs.map(z=>z[4]))
  let g=''
  for(const [i,r]of cs.entries()){
    const y=4+i*55
    const sel=r[2]===row[4],best=r[2]===row[5]
    g+=text(0,y+16,label(r[2]),'start','font-weight:600;fill:#1a2829')
    g+=text(0,y+35,[sel&&'Model pick',best&&'Fastest',r[2]===row[3]&&'Baseline'].filter(Boolean).join(' · '))
    g+=rect(235,y+6,335,23,'#edf1ec','rx="2"')+rect(235,y+6,r[4]*scale,23,sel?teal:best?rust:'#8da79e','rx="2"')
    g+=text(580,y+23,dur(r[4]),'start','font-weight:600;fill:#1a2829')
  }
  chart('pickplot',cs.length*55+1,'Measured times at '+size(t,4096)+' with model choice and fastest candidate marked',g)
  put('pickResult',row[4]===row[5]?'The model picked the fastest measured median.':'The model pick took '+((row[6]/row[7]-1)*100).toFixed(4)+'% longer than the fastest median.')
}

function navigate(){
  const links=Array.from(document.querySelectorAll('.rail a[href^="#"]:not(.back)'))
  const pairs=links.map(a=>[a,document.querySelector(a.hash)])
  function active(){
    const atBottom=innerHeight+scrollY>=document.documentElement.scrollHeight-15
    const [cur]=atBottom?pairs.at(-1):pairs.filter(([,s])=>s.getBoundingClientRect().top<innerHeight*.23).at(-1)??pairs[0]
    for(const [a] of pairs){
      if(a===cur)a.setAttribute('aria-current','location')
      else a.removeAttribute('aria-current')
    }
  }
  active()
  addEventListener('scroll',active,{passive:true})
}
function run(){
  const fromUrl=new URLSearchParams(location.search)
  const op=fromUrl.get('op'),t=Number(fromUrl.get('t')),d=Number(fromUrl.get('d'))
  const ok=device.names.includes(op)&&t>=32&&t<=8192&&t%16===0&&WIDTHS.includes(d)
  setCase(...(ok?[op,t,d]:['v_cutlass',1344,4096]))
}
function boot(){
  warm=new Map(observed.warm.map(r=>[warmKey(...r),r]))
  list(device.names,'op')
  options('width',WIDTHS,fmt,4096)
  list(device.names,'filter',true)
  list(Object.keys(memory.profiles),'memop')
  $('memop').value='at_sum'
  options('memt',unique(observed.history.map(r=>r[1])),fmt,3888)
  options('ntop',unique(observed.rank.map(r=>r[0])),fmt,152)
  options('dtop',unique(observed.rank.map(r=>r[1])),fmt,3072)
  const simulate=()=>{
    if($('query').reportValidity())setCase(selected('op'),get('rows'),get('width'))
  }
  on('query','submit',e=>{e.preventDefault();simulate()})
  for(const id of ['op','width'])on(id,'change',simulate)
  on('rows','change',()=>{if($('query').checkValidity())simulate()})
  on('sweepRows','input',()=>setCase(selected('op'),get('sweepRows'),get('width')))
  document.querySelectorAll('.preset').forEach(b=>b.onclick=()=>setCase(b.dataset.op,+b.dataset.t,+b.dataset.d))
  on('nextSample','click',()=>{
    const {op,t,d}=main.x.s
    const points=unique(observed.warm.filter(r=>r[0]===op&&r[2]===d).map(r=>r[1]))
    setCase(op,points.find(u=>u>t)??points[0],d)
  })
  on('prev','click',()=>{$('round').stepDown();drawStep()})
  on('next','click',()=>{$('round').stepUp();drawStep()})
  on('round','input',drawStep)
  on('filter','change',scatter)
  on('estimator','change',scatter)
  on('inspect','click',()=>{
    setCase(...chosen.slice(0,3))
    $('run').scrollIntoView({block:'start'})
    $('op').focus({preventScroll:true})
  })
  for(const id of ['ntop','dtop','pattern'])on(id,'change',rankPlot)
  on('switchRows','click',()=>{
    $('pattern').value=selected('pattern')==='first'?'last':'first'
    rankPlot()
  })
  for(const id of ['memop','memt'])on(id,'change',memoryPlot)
  on('shift','input',memoryPlot)
  on('size','change',()=>{
    const ratio=get('shift')/Number($('shift').max)
    $('shift').max=get('size')
    $('shift').value=2*round(get('size')*ratio/2)
    memoryPlot()
  })
  document.querySelectorAll('[data-shift]').forEach(b=>b.onclick=()=>{
    $('shift').value=b.dataset.shift*get('size')
    memoryPlot()
  })
  on('family','change',()=>{choiceRows(get('choiceT'));decision()})
  on('choiceT','change',decision)
  on('mistake','click',()=>{
    const misses=observed.contest.filter(r=>r[4]!==r[5]).sort((a,b)=>a[1]-b[1])
    const index=misses.findIndex(z=>z[0]===selected('family')&&z[1]===get('choiceT'))
    const [name,n]=misses[(index+1)%misses.length]
    $('family').value=name
    choiceRows(n)
    decision()
  })
  run()
  scatter()
  rankPlot()
  memoryPlot()
  choiceRows(1968)
  decision()
  put('live','Running in your browser')
  navigate()
  if(location.hash&&document.getElementById(location.hash.slice(1))){
    requestAnimationFrame(()=>document.getElementById(location.hash.slice(1)).scrollIntoView())
  }
}
async function load(k){
  const r=await fetch(new URL(k+'.json',import.meta.url))
  if(!r.ok)throw Error('Failed to fetch '+k)
  return r.json()
}
Promise.all(['device','memory','observations'].map(load)).then(data=>{
  device=data[0]
  memory=data[1]
  observed=data[2]
  boot()
}).catch(err=>{
  console.error(err)
  put('live','Model unavailable')
  $('failure').hidden=false
  put('failure','This tab could not initialize the interactive model. Reload the page or download the Python kit to run it offline.')
})
