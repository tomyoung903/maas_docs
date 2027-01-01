import {check,cmp,clash,asBand,checkCode,names as histories,table,labelCount,settings,methods,labels,decide,lru,ids}from'./core.mjs'
const $=id=>document.getElementById(id)
const set=(id,value)=>$(id).textContent=value
const html=(id,value)=>$(id).innerHTML=value
const fmt=n=>n.toLocaleString('en-US',{maximumFractionDigits:4})
const micro=ns=>(ns/1000).toFixed(3)
const signed=(ns,suffix='')=>(ns<0?'−':ns>0?'+':'')+micro(Math.abs(ns))+suffix
const frac=([p,q],k=2)=>(100*p/q).toFixed(k)+'%'
const ratio=([p,q])=>100*p/q
const pct=v=>v.toFixed(2)+'%'
const val=(key)=>$(key).value
const int=k=>+val(k)
const fill=(element,list)=>html(element,list.map(([v,title])=>'<option value="'+v+'">'+title+'</option>').join(''))
const stat=(n,v)=>'<span>'+n+' <b>'+v+'</b></span>'
const num=(cap,text,cls='')=>'<div><b class="'+cls+'">'+cap+'</b>'+text+'</div>'
const on=(k,event,fn)=>$(k).addEventListener(event,fn)
const sname=j=>'H'+String(j).padStart(2,'0')
const region=k=>({14:'32',17:'48',20:'64'})[k]
const get=async path=>{const r=await fetch(path+'.json');check(r.ok,path+' HTTP '+r.status);return r.json()}
const names={at_argmax:'PyTorch argmax',at_cat:'PyTorch concat',at_embedding:'PyTorch embedding',at_layernorm:'PyTorch LayerNorm',at_softmax:'PyTorch softmax',at_sum:'PyTorch sum',fi_merge:'FlashInfer merge states',fi_rms:'FlashInfer RMSNorm',fi_softmax:'FlashInfer softmax',fi_swiglu:'FlashInfer SwiGLU',v_cache:'vLLM cache write',v_combine:'vLLM MoE sum',v_dynamic8:'vLLM dynamic FP8',v_dynamic_int8:'vLLM dynamic INT8',v_fp8:'vLLM static FP8',v_rms:'vLLM RMSNorm',v_rmsdyn8:'vLLM RMSNorm + dynamic FP8',v_rope:'vLLM RoPE',v_swiglu:'vLLM SwiGLU',v_swiglublock8:'vLLM SwiGLU + block FP8'}
Object.assign(names,{
  at_add:'PyTorch add',at_mul:'PyTorch multiply',at_silu:'PyTorch SiLU',at_gelu:'PyTorch GELU',
  at_tanhgelu:'PyTorch GELU · tanh',at_sdpa:'PyTorch causal SDPA',at_logsoftmax:'PyTorch log softmax',
  fi_mxmm:'FlashInfer MXFP8 GEMM',fi_rope:'FlashInfer RoPE',fi_topk:'FlashInfer top 8',
  v_block8:'vLLM block FP8',v_block_int8:'vLLM block INT8',v_blockmm:'vLLM block FP8 GEMM',
  v_cutlass:'vLLM scaled FP8 GEMM',v_geglu:'vLLM GeGLU',v_int8:'vLLM static INT8',
  v_mla:'vLLM MLA decode',v_mla_cache:'vLLM MLA cache write',v_rms8:'vLLM RMSNorm + FP8',
  v_rmsblock8:'vLLM RMSNorm + block FP8',v_route:'vLLM softmax routing',
  v_sigroute:'vLLM sigmoid routing',v_swiglu8:'vLLM SwiGLU + FP8',v_tanhglu:'vLLM tanh GeGLU'
})
const caption=r=>'#'+r.id+' · '+names[r.op]+' · '+fmt(r.t)
const anchor=(r,rule=val('policy'),s=int('sweep'))=>{
  const a=new URL(location.href)
  a.search=new URLSearchParams({id:r.id,sweep:s,rule,range:val('pairBand')})
  a.hash='pair'
  return a
}
const rail=[...document.querySelectorAll('.rail > a[href^="#"]')]
function mark(){
  const active=rail.filter(el=>document.querySelector(el.hash).getBoundingClientRect().top<=100).at(-1)||rail[0]
  for(const a of rail)if(a===active)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current')
}
addEventListener('scroll',mark,{passive:true})
let rows,sc,cuts,scores,samples,focus,active=null,stepData=null,generation=0
const selected=()=>rows[focus]
const sampleId=()=>[int('sweep'),int('sweep')+2,int('sweep')+1]
const desc=['Same region','Half overlap','Disjoint regions']
function pairView(){
  const r=selected(),group=sampleId(),m=int('sweep'),mode=val('pairBand')
  const max=Math.max(...group.map(j=>r.actual[j][2]))*1.035
  const tag=desc
  const duration=y=>(100*y/max).toFixed(4)+'%'
  const [first,last]=[r.actual[m],r.actual[m+1]]
  html('pairHead',stat('Record','#'+r.id)+stat('Width parameter',fmt(r.d))+stat('Traffic',region(m)*2+' MiB')+stat('Disjoint / same',(last[1]/first[1]).toFixed(2)+'×'))
  html('traces',group.map((j,k)=>{
    const [a,b,c]=r.actual[j]
    return '<div class="experiment"><div><b>'+tag[k]+'</b><small>'+sc[j].union/4096+' MiB distinct</small></div>'+
      '<div class="scratch" aria-label="Relative scratch addresses"><i style="margin-left:'+(k*25)+'%"></i><i></i></div>'+
      '<div class="duration"><i style="width:'+duration(b)+'"></i><u style="left:'+duration(a)+';width:'+duration(c-a)+'"></u><b style="left:'+duration(b)+'"></b></div>'+
      '<div class="value"><b>'+micro(b)+' µs</b><small>'+micro(a)+' – '+micro(c)+'</small></div></div>'
  }).join(''))
  const {u,v,err}=clash(asBand(first,mode),asBand(last,mode))
  const claim=u<v?'Closest endpoints <b>'+fmt(u)+' ns</b> and <b>'+fmt(v)+' ns</b>. A common prediction needs at least <strong>'+frac(err,4)+'</strong> relative error.':'The two timing intervals overlap. This pair alone permits a common prediction with zero error.'
  html('needed','<strong>Same versus disjoint.</strong> '+claim+' '+(cmp(err,[3,100])>0?'These two histories must stay distinct at 3%.':'These two histories can share a label at 3%.'))
  $('share').href=anchor(r)
  if(samples)trials()
}
function trials(){
  const x=selected()
  html('trials','<table><thead><tr><th>Region</th>'+ids.slice(0,13).map(i=>'<th>'+(i+1)+'</th>').join('')+'</tr></thead><tbody>'+
    sampleId().map((j,k)=>'<tr><td>'+desc[k]+'</td>'+samples[x.id][j].map(n=>'<td>'+fmt(n)+'</td>').join('')+'</tr>').join('')+'</tbody></table>')
}
async function getTrials(){
  if(!$('trials').parentElement.open||samples)return
  set('trials','Loading the recorded rounds…')
  try{
    const data=await get('samples')
    for(const x of rows)for(const j of ids){
      const a=data[x.id][j].slice().sort((s,t)=>s-t)
      check(a.length===13&&[0,6,12].every((n,k)=>a[n]===x.actual[j][k]),'sample mismatch')
    }
    samples=data;trials()
  }catch(e){set('trials',e.message)}
}
function choose(id,jump=false){
  const r=rows[id]
  check(r&&r.id===id,'program')
  focus=id
  $('op').value=r.op
  fill('size',rows.filter(x=>x.op===r.op).map(x=>[x.id,fmt(x.t)]))
  $('size').value=id
  $('target').value=id
  pairView();preview()
  if(jump)$('pair').scrollIntoView()
}
function go(id,hint){
  if(hint>=14&&hint<=22)$('sweep').value=14+Math.floor((hint-14)/3)*3
  $('pairBand').value=val('band')
  choose(id,true)
}
const er=()=>[int('budget'),10000]
const modeInfo=()=>cuts[val('band')]
const restricted={
  ignore:'Target only',last:'Final scratch operation',volume:'Total scratch bytes',sizes:'Both sweep sizes in order',
  pairsOnly:'Same / disjoint pairs only',distinct:'Distinct scratch bytes',sizesUnion:'Sizes and distinct bytes',
  tag:'One residency bit',tagCopies:'One bit with replicas',delays:'No sweep and both delays'
}
function token(j){
  return '<span title="'+histories[j]+'">'+sname(j)+'</span>'
}
function drawCurve(info,e,x,y){
  const X=p=>44+6.55*p,Y=n=>220-n*8.3
  const series=(rows,color)=>{
    let path='M '+X(0)+' '+Y(rows[0].n)
    for(const p of rows.slice(1))path+=' H '+X(ratio(p.at))+' V '+Y(p.n)
    return '<path d="'+path+' H '+X(50)+'" fill="none" stroke="'+color+'" stroke-width="2.5" stroke-linejoin="round"/>'
  }
  const grid=[1,5,10,15,20,23].map(n=>'<path d="M44 '+Y(n)+'H'+X(50)+'"/><text x="33" y="'+(Y(n)+4)+'" text-anchor="end">'+n+'</text>').join('')
  const ticks=[0,10,20,30,40,50].map(n=>'<text x="'+X(n)+'" y="236" text-anchor="middle">'+n+'%</text>').join('')
  const focus=X(ratio(e))
  const cursor='<path stroke="#c4ccd7" stroke-dasharray="4 4" d="M'+focus+' 19V220"/>'+[x,y].map((v,j)=>'<circle fill="var(--'+(j?'purple':'teal')+')" cx="'+focus+'" cy="'+Y(v.n)+'" r="'+(j?3.75:5.5)+'" stroke="var(--bg)"/>').join('')
  html('curve','<svg role="img" aria-label="Minimum label counts against the allowed worst relative error" viewBox="0 0 398 245"><g class="grid">'+grid+'</g>'+ticks+series(info.shared,'var(--teal)')+series(info.local,'var(--purple)')+cursor+'</svg>')
}
function budget(){
  const i=modeInfo(),e=er()
  const one=labelCount(i.shared,e),two=labelCount(i.local,e)
  const {tested,edges}=checkCode(i,one,e)
  $('percent').value=frac(e)
  function tile(x,a,c){
    return num(x.n+' label'+(x.n===1?'':'s'),a+'<small>'+Math.ceil(Math.log2(x.n))+' fixed-width bit'+(x.n===2?'':'s')+' · feasible from '+frac(x.at,4)+'</small>',c)
  }
  html('labelCounts',tile(one,'Same labeling for all targets','teal')+tile(two,'Label depends on the target','purple'))
  drawCurve(i,e,one,two)
  html('omissions',Object.entries(restricted).map(([k,title])=>{
    const {worst,witness:[r,a,b],values}=i.restricted[k],bad=values.filter(v=>cmp(v,e)>0).length
    return '<tr><td>'+title+'</td><td class="'+(bad?'orange':'teal')+'">'+bad+' / 528</td><td>'+frac(worst,3)+'</td><td>'+(worst[0]?'<button data-focus="'+r+'" data-first="'+a+'" data-other="'+b+'">#'+r+' · '+sname(a)+' / '+sname(b)+'</button>':'—')+'</td></tr>'
  }).join(''))
  html('proofTop',stat('Error',frac(e))+stat('Lower bound',one.n+(one.n===1?' label':' labels'))+stat('Upper bound',one.groups.length+(one.groups.length===1?' label':' labels')))
  html('clique',one.clique.map(token).join(''))
  set('obstruction',edges.length?edges.length+' pairs require different labels. The failing target can differ from pair to pair.':'One label can handle the whole panel at this tolerance.')
  html('colors',one.groups.map((g,j)=>'<div class="tokens"><b>'+String.fromCharCode(65+j)+'</b>'+g.map(token).join('')+'</div>').join(''))
  set('checked','All '+fmt(tested)+' label and target combinations have a common prediction. Rechecked in this browser.')
  $('edgeLabel').hidden=!edges.length
  $('edgeDetail').hidden=!edges.length
  if(edges.length){
    const old=val('edge')
    fill('edge',edges.map(w=>[w.a+'-'+w.b,sname(w.a)+' / '+sname(w.b)+' · #'+w.r]))
    if(edges.some(z=>z.a+'-'+z.b===old))$('edge').value=old
    const show=()=>{
      const {r,a,b,hi,lo}=edges[$('edge').selectedIndex]
      html('edgeDetail','<p><strong>'+caption(rows[r])+'</strong></p><p>'+histories[a]+' allows a prediction up to '+fmt(hi*(10000+e[0])/10000)+' ns. '+histories[b]+' requires at least '+fmt(lo*(10000-e[0])/10000)+' ns.</p><button data-focus="'+r+'" data-first="'+a+'" data-other="'+b+'">Inspect both timings</button>')
    }
    $('edge').onchange=show;show()
  }
}

function evaluate(){
  const op=val('subset'),which=val('metric'),f=val('policy')
  const study=op==='all'?scores.all:scores.operators[op]
  const sample=study[f],n=sample.comparisons
  const metric=v=>which==='mape'?v.mape:which==='change'?v.absolute/v.comparisons/1000:100*v.within/v.n
  const format=v=>which==='change'?v.toFixed(3):pct(v)
  const allowed=Object.values(study).map(metric),max=Math.max(...allowed,.001)
  const under=which!=='within'
  const best=(under?Math.min:Math.max)(...allowed)
  html('evalHead',stat('Medians',fmt(sample.n))+stat('Changes',fmt(n))+stat('No change MAE',micro(sample.null/n)+' µs')+stat('Chart',under?'Lower is better':'Higher is better'))
  set('barTitle',which==='change'?'Change · µs':which==='mape'?'MAPE':'In tolerance')
  html('evalRows',methods.map(k=>{
    const r=study[k],v=metric(r)
    return '<tr class="'+(k===f?'focus':'')+'"><td><button data-policy="'+k+'" aria-pressed="'+(f===k)+'">'+settings[k][0]+'</button></td>'+
      '<td><div class="score"><span><i class="'+(v===best?'teal':k===f?'purple':'blue')+'" style="width:'+(100*v/max)+'%"></i></span><b>'+format(v)+'</b></div></td>'+
      '<td>'+micro(r.absolute/n)+' µs</td><td>'+pct(r.mape)+'</td><td>'+fmt(r.within)+'</td><td>'+fmt(r.short)+'</td></tr>'
  }).join(''))
  html('ruleNotes','<strong>'+settings[f][0]+'.</strong> '+settings[f][1]+' The rule predicts a nonzero change for '+fmt(sample.changed)+' of '+fmt(n)+' comparisons.')
  const delta=(key,t)=>num(signed(sample[key]/n,' µs'),t,sample[key]<0?'orange':sample[key]>0?'teal':'')
  html('gain',delta('lower','Minimum gain')+delta('gain','Gain using medians')+delta('upper','Maximum gain'))
  const why=sample.lower>0?'This rule improves on zero change across the recorded ranges.':
    sample.upper<0?'This rule increases the error across the recorded ranges.':
    sample.lower===0&&sample.upper===0?'The selected rule gives the same change score as predicting no change.':
    'The sign of the improvement can depend on which value you use from each recorded range.'
  set('gainNote',why+' It gives smaller change errors than the baseline in '+fmt(sample.ahead)+' comparisons at the median and larger errors in '+fmt(sample.worse)+'.')
}
let highlight=[]
function stops(){
  generation++
  if(active)active.terminate()
  active=null
  $('stop').hidden=true
  $('play').disabled=!selected()?.ns
}
function say(t,bad=false){
  $('runNote').className=bad?'warning':'muted'
  set('runNote',t)
}
function header(row,cells){
  return '<table><thead><tr>'+row.map(s=>'<th>'+s+'</th>').join('')+'</tr></thead><tbody>'+cells+'</tbody></table>'
}
function scenarioTable(v,ds){
  const r=selected()
  const body=ids.map(j=>{
    const [lo,med,hi]=r.actual[j],run=ds?.[j]
    const t=v?.[j]
    const rate=t?100*(t-med)/med:null
    return '<tr data-index="'+j+'" class="'+(highlight.includes(j)?'focus':'')+'"><td>'+sname(j)+' · '+histories[j]+'</td>'+
      '<td>'+fmt(lo)+' – '+fmt(hi)+'</td><td>'+fmt(med)+'</td><td>'+signed(med-r.actual[0][1])+'</td>'+
      '<td>'+(run?.tags==null?'—':fmt(run.tags))+'</td><td>'+(run?labels[run.mode]:'—')+'</td><td>'+(t?fmt(t):'—')+'</td>'+
      '<td>'+(t?signed(t-v[0]):'—')+'</td><td class="'+(t&&Math.abs(rate)<=10?'teal':'')+'">'+(t?(rate>0?'+':'')+pct(rate):'—')+'</td></tr>'
  }).join('')
  html('histories',header(['History','Range · ns','Median · ns','Δ µs','Slots','Rule','Forecast · ns','Pred. Δ µs','Error'],body))
}
function preview(){
  stops()
  const r=selected(),method=val('policy'),link=anchor(r)
  link.hash='step';$('deep').href=link
  if(!r.ns){
    say('This operator has device recordings but no complete transferred path. It contributes to the history bounds only.')
    html('machine','')
    scenarioTable(null,null)
    return
  }
  const ds=decide(r.r,r.w,sc.map(t=>[t.prior,t.current]),method)
  say('Showing the sealed forecasts. Run replay to recompute them locally.')
  html('machine','<div class="stats">'+stat('Record','#'+r.id)+stat('Logical read tags',fmt(r.r))+stat('Write tags',fmt(r.w))+stat('Modeled capacity','1,036,288 slots')+'</div>')
  scenarioTable(r.ns[method],ds)
}
async function replay(){
  const r=selected(),method=val('policy')
  if(!r.ns)return
  preview()
  const token=generation
  $('play').disabled=true
  $('stop').hidden=false
  say('Loading the numeric instruction paths…')
  function fail(e){
    if(token!==generation)return
    stops();say('Replay stopped. '+e.message,true)
  }
  try{
    stepData??=Promise.all([get('launch'),get('endpoints')]).then(([jobs,refs])=>({jobs,refs:new Map(refs.map(x=>[x.key,x.sim]))})).catch(e=>{stepData=null;throw e})
    const {jobs,refs}=await stepData
    if(token!==generation)return
    const x=jobs.table[r.id],p=jobs.program[x.program]
    const data={program:p,launch:{blocks:x.blocks,waves:x.waves,cap:x.cap},r:r.r,w:r.w,rule:method,steps:sc.map(t=>[t.prior,t.current])}
    active=new Worker(new URL('replay.mjs',import.meta.url),{type:'module'})
    active.onerror=fail
    active.onmessage=e=>{
      if(token!==generation)return
      try{
        if(e.data.error)throw Error(e.data.error)
        if(e.data.progress){
          const {mode,index,total}=e.data.progress
          say('Running '+labels[mode]+' · endpoint '+index+' of '+total+'…')
          return
        }
        const {out,decisions}=e.data.result,stored=refs.get(r.key)
        let verified=0
        const body=Object.entries(out).map(([m,v])=>{
          for(const [k,value]of Object.entries(stored[m])){
            check(v[k]===value,'disagreement on '+k)
            verified++
          }
          return '<tr><td>'+labels[m]+'</td><td>'+fmt(v.waves)+'</td><td>'+fmt(v.issues)+'</td><td>'+fmt(v.request_bytes)+'</td><td>'+fmt(v.hbm)+'</td><td>'+fmt(v.ticks)+'</td><td>'+fmt(v.ns)+'</td></tr>'
        }).join('')
        const amounts=decisions.map(t=>out[t.mode].ns)
        check(amounts.length===23&&amounts.every((t,j)=>t===r.ns[method][j]),'forecast mismatch')
        stops()
        say('Replay verified. All '+verified+' endpoint fields matched compiled Lean. All 23 times matched the sealed forecasts.')
        html('machine','<div class="scroll">'+header(['Endpoint','Waves','Warp instructions','Requests · B','HBM · B','Ticks','Time · ns'],body)+'</div>')
        scenarioTable(amounts,decisions)
      }catch(err){fail(err)}
    }
    active.postMessage(data)
  }catch(e){fail(e)}
}
function setRule(name){
  $('policy').value=name
  $('share').href=anchor(selected())
  evaluate()
  preview()
}
function inspect(id,i,j){
  highlight=[i,j];go(id,i)
  const r=selected(),mode=val('band')
  const y=h=>r.actual[h],text=h=>histories[h]+' · '+fmt(y(h)[1])+' ns (range '+fmt(y(h)[0])+' – '+fmt(y(h)[2])+')'
  const g=clash(asBand(y(i),mode),asBand(y(j),mode))
  html('review','<strong>'+caption(r)+'</strong><br>'+text(i)+'<br>'+text(j)+'<br>Minimum error for one answer using '+({median:'medians',range:'full ranges',pad32:'ranges extended by 32 ns'})[mode]+' <b>'+frac(g.err,4)+'</b>.')
  $('review').hidden=false
  $('step').scrollIntoView()
  const row=$('histories').querySelector('tr.focus')
  if(row)$('histories').scrollTop=Math.max(0,row.offsetTop-65)
}
let tick=0
function example(i=0){
  const c=int('slots'),model=val('start'),e=int('error')
  const states=lru(c,model,e)
  tick=i==='last'?states.length-1:i
  const x=states[tick]
  html('stack',x.stacks.map(({s,t},n)=>'<div><span>'+(n?'Second':'First')+'</span><div class="items">'+ids.slice(0,c).map(j=>'<b class="'+(s[j]?'present':'')+'">'+(s[j]||'·')+'</b>').join('')+'</div><strong>'+fmt(t)+' ticks</strong></div>').join(''))
  const diff=Math.abs(x.stacks[0].t-x.stacks[1].t)
  const possible=x.lo<=x.hi
  const outcome=possible?(x.lo===x.hi?'Both allow exactly '+fmt(x.lo)+' ticks.':'A single prediction from '+fmt(x.lo)+' through '+fmt(x.hi)+' ticks fits both states.'):'No single prediction fits both states at this tolerance.'
  html('noise','<b>'+(tick?'After '+x.probe:'Before any access')+'.</b> The durations differ by '+diff+' ticks. '+outcome)
  html('trace',states.map(({probe,stacks,lo,hi},t)=>{
    const tag=z=>z.hit==null?'—':z.hit?'<span class="teal">Hit</span>':'<span class="orange">Miss</span>'
    const [a,b]=stacks
    return '<tr class="'+(t===tick?'focus':'')+'"><td><button data-tick="'+t+'">'+(t?t+' · ':'')+probe+'</button></td><td>'+tag(a)+'</td><td>'+tag(b)+'</td><td>'+fmt(a.t)+'</td><td>'+fmt(b.t)+'</td><td>'+(lo<=hi?'Yes':'No')+'</td></tr>'
  }).join(''))
  $('next').disabled=tick===states.length-1
}
function clearFocus(){
  highlight=[]
  $('review').hidden=true
}
async function init(){
  const data=await Promise.all(['rows','bounds','score','scenarios'].map(get))
  const [programs,bounds,summary,scenarios]=data
  rows=programs;scores=summary;sc=scenarios
  check(rows.length===528&&rows.every((x,i)=>x.id===i&&names[x.op])&&sc.length===23,'input panel')
  cuts=Object.fromEntries(Object.entries(bounds).map(([k,z])=>[k,table(rows,z,k)]))
  const ops=[...new Set(rows.map(r=>r.op))].sort((a,b)=>names[a].localeCompare(names[b]))
  fill('op',ops.map(op=>[op,names[op]]))
  fill('target',rows.map(r=>[r.id,caption(r)+(r.ns?'':' · measured only')]))
  fill('policy',methods.map(k=>[k,settings[k][0]]))
  for(const k of ops)if(k in scores.operators)$('subset').add(new Option(names[k],k))
  html('key',histories.map((s,j)=>'<div><b>'+sname(j)+'</b> '+s+'</div>').join(''))
  on('op','change',()=>{clearFocus();choose(rows.find(r=>r.op===val('op')&&r.t===selected().t)?.id??rows.find(r=>r.op===val('op')).id)})
  for(const k of ['size','target'])on(k,'change',()=>{clearFocus();choose(int(k))})
  on('sweep','change',()=>{clearFocus();pairView();preview()})
  on('pairBand','change',()=>{clearFocus();pairView();preview()})
  $('trials').parentElement.addEventListener('toggle',getTrials)
  on('band','change',budget)
  on('budget','input',budget)
  for(const k of ['subset','metric'])on(k,'change',evaluate)
  on('policy','change',()=>setRule(val('policy')))
  on('play','click',replay)
  on('stop','click',()=>{preview();say('Stopped. Showing the original sealed forecasts.')})
  on('next','click',()=>example(tick+1))
  on('reset','click',()=>example())
  for(const k of ['slots','start'])on(k,'change',()=>example('last'))
  on('error','change',()=>example(tick))
  on('layer','click',()=>{clearFocus();choose(71);setRule('union');inspect(71,0,11);replay()})
  on('replica','click',()=>{clearFocus();choose(137);setRule('copies');inspect(137,14,15);replay()})
  document.addEventListener('click',event=>{
    const btn=event.target.closest('button')
    if(!btn)return
    const d=btn.dataset
    if(d.budget!=null){$('budget').value=d.budget;budget()}
    if(d.case!=null){clearFocus();choose(+d.case)}
    if(d.focus!=null)inspect(+d.focus,+d.first,+d.other)
    if(d.policy!=null)setRule(d.policy)
    if(d.tick!=null)example(+d.tick)
  })
  const q=new URLSearchParams(location.search)
  if(['14','17','20'].includes(q.get('sweep')))$('sweep').value=q.get('sweep')
  if(['range','median','pad32'].includes(q.get('range')))$('pairBand').value=q.get('range')
  if(methods.includes(q.get('rule')))$('policy').value=q.get('rule')
  const pick=q.has('id')&&Number.isInteger(+q.get('id'))&&rows[+q.get('id')]?+q.get('id'):137
  choose(pick);budget();evaluate();example('last')
  $('loading').hidden=true
  if(location.hash)document.getElementById(location.hash.slice(1))?.scrollIntoView()
  mark()
  if(location.hash==='#step'&&selected().ns)replay()
}
init().catch(e=>{set('loading','The study could not start. '+e.message);$('loading').className='warning';$('loading').hidden=false})
